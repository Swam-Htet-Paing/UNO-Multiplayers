const express = require('express');
const router = express.Router();
const { getLeaderboard } = require('../models/User');
const { getHistoryByUserId } = require('../models/GameHistory');

router.get('/leaderboard', async (req, res) => {
  try {
    const topPlayers = await getLeaderboard(10);
    res.json({ success: true, leaderboard: topPlayers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/history/:userId', async (req, res) => {
  try {
    const numericId = Number(req.params.userId);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return res.json({ success: true, history: [] });
    }
    const history = await getHistoryByUserId(numericId, 20);
    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;