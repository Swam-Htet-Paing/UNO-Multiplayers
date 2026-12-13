const express = require('express');
const router = express.Router();
const path = require('path');
const upload = require('../middleware/upload');
const { supabase, supabaseBucket } = require('../config/supabase');
const { updateAvatar } = require('../models/User');
const verifyToken = require('../middleware/auth');

const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return verifyToken(req, res, next);
};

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

router.post('/avatar', optionalAuth, handleUpload, async (req, res) => {
  try {
    const submittedUserId = req.body.userId;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    }

    if (!supabase) {
      return res.status(500).json({ success: false, message: 'Supabase Storage is not configured.' });
    }

    let storageUserId;
    let numericUserId = null;
    if (req.user) {
      numericUserId = Number(req.user.id);
      if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
        return res.status(403).json({ success: false, message: 'Invalid account identity.' });
      }
      storageUserId = String(numericUserId);
    } else {
      if (typeof submittedUserId !== 'string' || !submittedUserId.startsWith('guest_')) {
        return res.status(401).json({ success: false, message: 'A guest session is required to upload an avatar.' });
      }
      storageUserId = submittedUserId;
    }

    const ext = path.extname(req.file.originalname || '').toLowerCase() || '.png';
    const safeUserPrefix = storageUserId.replace(/[^a-zA-Z0-9_-]/g, '');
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

    if (numericUserId !== null) {
      const updatedUser = await updateAvatar(numericUserId, avatarUrl);
      if (!updatedUser) {
        return res.status(404).json({ success: false, message: 'Account not found.' });
      }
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