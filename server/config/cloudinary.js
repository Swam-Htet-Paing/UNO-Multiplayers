const cloudinary = require('cloudinary').v2;
require('dotenv').config();

// Configure Cloudinary Object Storage with API credentials
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const missing = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
  .filter((key) => !process.env[key]);
if (missing.length) {
  console.warn(`⚠️  Cloudinary is not configured - avatar uploads will fail. Missing in server/.env: ${missing.join(', ')}`);
}

module.exports = cloudinary;