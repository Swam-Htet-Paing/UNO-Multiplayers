const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const User = require('../models/User');

// POST /api/upload/avatar
// Run multer by hand so Cloudinary/multer failures (bad credentials, file too big,
// unsupported format) come back as a readable JSON message instead of Express's
// generic "Internal Server Error".
const handleUpload = (req, res, next) => {
  upload.single('avatar')(req, res, (err) => {
    if (!err) return next();
    console.error('Avatar upload error:', err);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'Image must be smaller than 5 MB.' });
    }
    return res.status(500).json({ success: false, message: err.message || 'Upload failed.' });
  });
};

router.post('/avatar', handleUpload, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    }

    const avatarUrl = req.file.path; // Cloudinary secure URL

    if (userId && !String(userId).startsWith('guest_')) {
      await User.findByIdAndUpdate(userId, { avatarUrl });
    }

    res.json({
      success: true,
      avatarUrl,
      message: 'Avatar uploaded to object storage successfully.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;