const { pool } = require('../config/db');

const getDefaultAvatarUrl = () => {
  if (process.env.DEFAULT_AVATAR_URL) return process.env.DEFAULT_AVATAR_URL;
  const bucket = process.env.SUPABASE_BUCKET || 'uno-avatars';
  return `${process.env.SUPABASE_URL}/storage/v1/object/public/${bucket}/default_avatar.png`;
};

const formatUser = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    username: row.username,
    email: row.email,
    avatarUrl: row.avatar_url,
    stats: {
      gamesPlayed: row.games_played ?? 0,
      wins: row.wins ?? 0,
      unoCalls: row.uno_calls ?? 0,
    },
  };
};

async function findByEmailOrUsername(email, username) {
  const { rows } = await pool.query(
    'SELECT id FROM users WHERE email = $1 OR username = $2 LIMIT 1',
    [email.toLowerCase().trim(), username.trim()]
  );
  return rows[0] || null;
}

async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, username, email, password_hash, avatar_url, games_played, wins, uno_calls
     FROM users WHERE email = $1 LIMIT 1`,
    [email.toLowerCase().trim()]
  );
  return rows[0] || null;
}

async function findByIdSafe(id) {
  const { rows } = await pool.query(
    `SELECT id, username, email, avatar_url, games_played, wins, uno_calls
     FROM users WHERE id = $1 LIMIT 1`,
    [id]
  );
  return formatUser(rows[0]);
}

async function createUser({ username, email, passwordHash }) {
  const { rows } = await pool.query(
    `INSERT INTO users (username, email, password_hash, avatar_url)
     VALUES ($1, $2, $3, $4)
     RETURNING id, username, email, avatar_url, games_played, wins, uno_calls`,
    [username.trim(), email.toLowerCase().trim(), passwordHash, getDefaultAvatarUrl()]
  );
  return formatUser(rows[0]);
}

async function updateAvatar(userId, avatarUrl) {
  const { rows } = await pool.query(
    `UPDATE users SET avatar_url = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, username, email, avatar_url, games_played, wins, uno_calls`,
    [avatarUrl, userId]
  );
  return formatUser(rows[0]);
}

async function recordWin(userId) {
  await pool.query(
    `UPDATE users
     SET games_played = games_played + 1, wins = wins + 1, updated_at = NOW()
     WHERE id = $1`,
    [userId]
  );
}

async function getLeaderboard(limit = 10) {
  const { rows } = await pool.query(
    `SELECT id, username, avatar_url, games_played, wins, uno_calls
     FROM users
     ORDER BY wins DESC, games_played ASC
     LIMIT $1`,
    [limit]
  );
  return rows.map((row) => ({
    _id: row.id,
    id: row.id,
    username: row.username,
    avatarUrl: row.avatar_url,
    stats: {
      gamesPlayed: row.games_played ?? 0,
      wins: row.wins ?? 0,
      unoCalls: row.uno_calls ?? 0,
    },
  }));
}

module.exports = {
  getDefaultAvatarUrl,
  findByEmailOrUsername,
  findByEmail,
  findByIdSafe,
  createUser,
  updateAvatar,
  recordWin,
  getLeaderboard,
};