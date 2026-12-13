const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
  findByEmailOrUsername,
  findByUsernameForOtherUser,
  findByEmail,
  findByIdSafe,
  createUser,
  updateUsername,
  deleteUser,
} = require('../models/User');
const verifyToken = require('../middleware/auth');

const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const existingUser = await findByEmailOrUsername(email, username);
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Username or Email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await createUser({ username, email, passwordHash });
    const token = signToken(user);

    res.status(201).json({
      success: true,
      token,
      user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const row = await findByEmail(email);
    if (!row) {
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, row.password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials.' });
    }

    const user = {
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

    const token = signToken(user);

    res.json({
      success: true,
      token,
      user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await findByIdSafe(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/me', verifyToken, async (req, res) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    if (username.length < 2 || username.length > 24) {
      return res.status(400).json({ success: false, message: 'Username must be 2-24 characters.' });
    }

    const existingUser = await findByUsernameForOtherUser(username, req.user.id);
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'That username is already taken.' });
    }

    const user = await updateUsername(req.user.id, username);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'That username is already taken.' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/me', verifyToken, async (req, res) => {
  try {
    const deleted = await deleteUser(req.user.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;