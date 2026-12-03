const express = require('express');
const router = express.Router();
const path = require('path');
const upload = require('../middleware/upload');
const { supabase, supabaseBucket } = require('../config/supabase');
const { updateAvatar } = require('../models/User');

const handleUpload = (req, res, next) => {
  upload.single('avatar')(req, res, (err) => {
    if (!err) return next();
    console.error('Avatar upload error:', err);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'Image must be smaller than 5 MB.' });
    }
    return res.status(400).json({ success: false, message: err.message || 'Upload failed.' });
  });
};

router.post('/avatar', handleUpload, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    }

    if (!supabase) {
      return res.status(500).json({ success: false, message: 'Supabase Storage is not configured.' });
    }

    const ext = path.extname(req.file.originalname || '').toLowerCase() || '.png';
    const safeUserPrefix = userId ? String(userId).replace(/[^a-zA-Z0-9_-]/g, '') : 'anon';
    const objectPath = `avatars/${safeUserPrefix}_${Date.now()}${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(supabaseBucket)
      .upload(objectPath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true,
      });

    if (uploadError) {
      return res.status(500).json({ success: false, message: uploadError.message });
    }

    const { data: publicData } = supabase.storage
      .from(supabaseBucket)
      .getPublicUrl(objectPath);

    const avatarUrl = publicData.publicUrl;

    const numericUserId = Number(userId);
    if (userId && !String(userId).startsWith('guest_') && Number.isInteger(numericUserId) && numericUserId > 0) {
      await updateAvatar(numericUserId, avatarUrl);
    }

    res.json({
      success: true,
      avatarUrl,
      message: 'Avatar uploaded to Supabase Storage successfully.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;