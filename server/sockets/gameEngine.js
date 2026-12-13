const { createDeck, shuffle } = require('../utils/deck');
const { createGameHistory } = require('../models/GameHistory');
const { recordWin, getDefaultAvatarUrl } = require('../models/User');

const rooms = new Map();

module.exports = (io) => {
  const registerChatHandler = require('./chatHandler');

  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);
    registerChatHandler(io, socket, rooms);

    emitRoomsList(socket);
    socket.on('get_public_rooms', () => emitRoomsList(socket));

    socket.on('create_room', ({ roomId, isPrivate, password, maxPlayers = 4, user } = {}) => {
      if (!roomId || !String(roomId).trim()) {
        return socket.emit('error_message', 'Room code is required.');
      }

      const formattedRoomId = String(roomId).toUpperCase().trim();

      if (rooms.has(formattedRoomId)) {
        return socket.emit('error_message', `Room code "${formattedRoomId}" is already taken.`);
      }

      const room = {
        id: formattedRoomId,
        isPrivate: !!isPrivate,
        password: password || null,
        maxPlayers: maxPlayers ? Number(maxPlayers) : Infinity,
        host: socket.id,
        hostName: user?.username || 'Player 1',
        players: [],
        deck: [],
        discardPile: [],
        currentTurn: 0,
        direction: 1,
        currentColor: null,
        gameState: 'LOBBY',
        messages: [],
      };

      rooms.set(formattedRoomId, room);
      socket.join(formattedRoomId);

      room.players.push({
        socketId: socket.id,
        userId: user?._id || `guest_${socket.id}`,
        username: user?.username || 'Host',
        avatarUrl: user?.avatarUrl || getDefaultAvatarUrl(),
        hand: [],
        saidUno: false,
      });

      io.to(formattedRoomId).emit('room_updated', sanitizeRoom(room));
      emitRoomsList(io);
    });

    socket.on('join_room', ({ roomId, password, user }) => {
      const formattedRoomId = String(roomId || '').toUpperCase().trim();
      const room = rooms.get(formattedRoomId);

      if (!room) return socket.emit('error_message', 'Room not found.');
      if (room.isPrivate && room.password !== password) {
        return socket.emit('error_message', 'Incorrect room password.');
      }
      if (room.maxPlayers !== Infinity && room.players.length >= room.maxPlayers) {
        return socket.emit('error_message', 'Room is full.');
      }
      if (room.gameState !== 'LOBBY') {
        return socket.emit('error_message', 'Game is already in progress.');
      }

      socket.join(formattedRoomId);

      const existingPlayer = room.players.find((p) => p.socketId === socket.id);
      if (!existingPlayer) {
        room.players.push({
          socketId: socket.id,
          userId: user?._id || `guest_${socket.id}`,
          username: user?.username || `Player ${room.players.length + 1}`,
          avatarUrl: user?.avatarUrl || getDefaultAvatarUrl(),
          hand: [],
          saidUno: false,
        });
      }

      io.to(formattedRoomId).emit('room_updated', sanitizeRoom(room));
      emitRoomsList(io);
    });

    socket.on('start_game', ({ roomId }) => {
      const room = rooms.get(roomId);
      if (!room || room.host !== socket.id) return;

      room.deck = createDeck(room.players.length);
      room.discardPile = [];
      room.gameState = 'PLAYING';
      room.direction = 1;
      room.currentTurn = 0;

      room.players.forEach((player) => {
        player.hand = room.deck.splice(0, 7);
        player.saidUno = false;
      });

      let firstCard = room.deck.pop();
      while (firstCard.value === 'wild_draw4') {
        room.deck.unshift(firstCard);
        firstCard = room.deck.pop();
      }

      room.discardPile.push(firstCard);
      room.currentColor = firstCard.color === 'wild' ? 'red' : firstCard.color;
      io.to(roomId).emit('game_started', sanitizeRoom(room));
      emitRoomsList(io);
    });

    socket.on('play_card', ({ roomId, card, chosenColor }) => {
      const room = rooms.get(roomId);
      if (!room || room.gameState !== 'PLAYING') return;
      const playerIndex = room.players.findIndex((p) => p.socketId === socket.id);
      if (playerIndex !== room.currentTurn) {
        return socket.emit('error_message', "It's not your turn!");
      }

      const player = room.players[playerIndex];
      const topCard = room.discardPile[room.discardPile.length - 1];

      const isValid =
        card.color === 'wild' ||
        card.color === room.currentColor ||
        card.value === topCard.value;
      if (!isValid) return socket.emit('error_message', 'Illegal move!');

      player.hand = player.hand.filter((c) => c.id !== card.id);
      room.discardPile.push(card);
      room.currentColor = card.color === 'wild' ? chosenColor : card.color;

      if (player.hand.length !== 1) player.saidUno = false;

      if (player.hand.length === 0) {
        room.gameState = 'FINISHED';
        io.to(roomId).emit('game_over', { winner: player });

        const numericWinnerId = Number(player.userId);
        const winnerId =
          player.userId &&
          !String(player.userId).startsWith('guest_') &&
          Number.isInteger(numericWinnerId) &&
          numericWinnerId > 0
            ? numericWinnerId
            : null;

        if (winnerId !== null) {
          recordWin(winnerId).catch((err) => {
            console.error(`Failed to update winner stats for room ${roomId}:`, err);
          });
        }

        createGameHistory({
          roomId,
          winnerId,
          players: room.players.map((p, idx) => {
            const numId = Number(p.userId);
            return {
              userId:
                p.userId &&
                !String(p.userId).startsWith('guest_') &&
                Number.isInteger(numId) &&
                numId > 0
                  ? numId
                  : null,
              username: p.username,
              rank: p.socketId === socket.id ? 1 : idx + 2,
              cardsRemaining: p.hand.length,
            };
          }),
        }).catch((err) => {
          console.error(`Failed to save game history for room ${roomId}:`, err);
        });
        return;
      }

      let step = 1;
      if (card.value === 'skip') step = 2;
      if (card.value === 'reverse') {
        room.direction *= -1;
        if (room.players.length === 2) step = 2;
      }
      if (card.value === 'draw2') {
        const nextIdx = getNextIndex(room, 1);
        drawCardsForPlayer(room, room.players[nextIdx], 2);
        step = 2;
      }
      if (card.value === 'wild_draw4') {
        const nextIdx = getNextIndex(room, 1);
        drawCardsForPlayer(room, room.players[nextIdx], 4);
        step = 2;
      }

      room.currentTurn = getNextIndex(room, step);
      io.to(roomId).emit('game_state_update', sanitizeRoom(room));
    });

    socket.on('draw_card', ({ roomId }) => {
      const room = rooms.get(roomId);
      if (!room || room.gameState !== 'PLAYING') return;

      const player = room.players[room.currentTurn];
      if (player.socketId !== socket.id) return;
      drawCardsForPlayer(room, player, 1);
      room.currentTurn = getNextIndex(room, 1);
      io.to(roomId).emit('game_state_update', sanitizeRoom(room));
    });

    socket.on('call_uno', ({ roomId }) => {
      const room = rooms.get(roomId);
      if (!room) return;

      const player = room.players.find((p) => p.socketId === socket.id);
      if (player && player.hand.length === 1) {
        player.saidUno = true;
        io.to(roomId).emit('game_state_update', sanitizeRoom(room));
      }
    });

    socket.on('disconnect', () => {
      rooms.forEach((room, roomId) => {
        const idx = room.players.findIndex((p) => p.socketId === socket.id);
        if (idx !== -1) {
          room.players.splice(idx, 1);
          if (room.players.length === 0) {
            rooms.delete(roomId);
          } else {
            if (room.host === socket.id) room.host = room.players[0].socketId;
            if (room.currentTurn >= room.players.length) room.currentTurn = 0;
            io.to(roomId).emit('room_updated', sanitizeRoom(room));
          }
          emitRoomsList(io);
        }
      });
    });
  });
};

function getNextIndex(room, step = 1) {
  const total = room.players.length;
  return (room.currentTurn + step * room.direction + total * 100) % total;
}

function drawCardsForPlayer(room, player, amount) {
  for (let i = 0; i < amount; i++) {
    if (room.deck.length === 0) {
      const top = room.discardPile.pop();
      room.deck = shuffle(room.discardPile);
      room.discardPile = [top];
    }
    if (room.deck.length > 0) {
      player.hand.push(room.deck.pop());
    }
  }
}

function sanitizeRoom(room) {
  return {
    id: room.id,
    isPrivate: room.isPrivate,
    maxPlayers: room.maxPlayers,
    host: room.host,
    hostName: room.hostName,
    players: room.players,
    discardPile: room.discardPile,
    currentTurn: room.currentTurn,
    direction: room.direction,
    currentColor: room.currentColor,
    gameState: room.gameState,
    messages: room.messages,
  };
}

function emitRoomsList(target) {
  const availableRooms = [];
  rooms.forEach((room) => {
    availableRooms.push({
      id: room.id,
      hostName: room.hostName,
      isPrivate: room.isPrivate,
      playerCount: room.players.length,
      maxPlayers: room.maxPlayers,
      gameState: room.gameState,
    });
  });
  target.emit('public_rooms_list', availableRooms);
}