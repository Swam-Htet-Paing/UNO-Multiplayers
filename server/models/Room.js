const { pool } = require('../config/db');

async function logRoomEvent({ roomId, hostUserId = null, isPrivate = false, maxPlayers = 4, gameState = 'LOBBY' }) {
  await pool.query(
    `INSERT INTO game_history (room_id, winner_id, total_turns, duration_seconds)
     VALUES ($1, NULL, 0, 0)`,
    [roomId]
  );
  return { roomId, hostUserId, isPrivate, maxPlayers, gameState };
}

module.exports = {
  pool,
  logRoomEvent,
};