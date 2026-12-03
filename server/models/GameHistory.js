const { pool } = require('../config/db');

async function createGameHistory({ roomId, winnerId, totalTurns = 0, durationSeconds = 0, players = [] }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO game_history (room_id, winner_id, total_turns, duration_seconds)
       VALUES ($1, $2, $3, $4)
       RETURNING id, room_id, winner_id, total_turns, duration_seconds, created_at`,
      [roomId, winnerId, totalTurns, durationSeconds]
    );
    const game = rows[0];

    for (const p of players) {
      await client.query(
        `INSERT INTO game_players (game_id, user_id, username, rank, cards_remaining)
         VALUES ($1, $2, $3, $4, $5)`,
        [game.id, p.userId || null, p.username, p.rank, p.cardsRemaining ?? 0]
      );
    }

    await client.query('COMMIT');
    return game;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getHistoryByUserId(userId, limit = 20) {
  const { rows } = await pool.query(
    `SELECT gh.id, gh.room_id, gh.total_turns, gh.duration_seconds, gh.created_at,
            gh.winner_id, u.username AS winner_username, u.avatar_url AS winner_avatar_url,
            gp.rank, gp.cards_remaining
     FROM game_history gh
     JOIN game_players gp ON gp.game_id = gh.id
     LEFT JOIN users u ON u.id = gh.winner_id
     WHERE gp.user_id = $1
     ORDER BY gh.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );

  return rows.map((r) => ({
    _id: r.id,
    roomId: r.room_id,
    winner: r.winner_id
      ? { _id: r.winner_id, username: r.winner_username, avatarUrl: r.winner_avatar_url }
      : null,
    rank: r.rank,
    cardsRemaining: r.cards_remaining,
    totalTurns: r.total_turns,
    durationSeconds: r.duration_seconds,
    createdAt: r.created_at,
  }));
}

module.exports = {
  createGameHistory,
  getHistoryByUserId,
};