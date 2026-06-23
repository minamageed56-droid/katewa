// src/config/multer.js
// Configures Multer with Cloudinary storage for file uploads.
// Supports: images, PDFs, and (future) videos.

const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
} = require('./env');

// Initialize Cloudinary
cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

// ── Avatar / Photo uploads ────────────────────────────────────────────────────
const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'khatwa-plus/avatars',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
  },
});

// ── PDF / document uploads ────────────────────────────────────────────────────
const pdfStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'khatwa-plus/files',
    allowed_formats: ['pdf'],
    resource_type: 'raw',
  },
});

// ── Hero photos ───────────────────────────────────────────────────────────────
const heroStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'khatwa-plus/heroes',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 600, height: 600, crop: 'fill' }],
  },
});

// ── Future: Video uploads ─────────────────────────────────────────────────────
// const videoStorage = new CloudinaryStorage({
//   cloudinary,
//   params: {
//     folder: 'khatwa-plus/videos',
//     resource_type: 'video',
//     allowed_formats: ['mp4', 'mov', 'avi'],
//   },
// });

// ── Model Answer uploads (Images / PDFs) ──────────────────────────────────────
const modelAnswerStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'khatwa-plus/model-answers',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
    resource_type: 'auto',
  },
});

// File size limits
const limits = {
  avatar:      { fileSize: 5 * 1024 * 1024 },   // 5 MB
  pdf:         { fileSize: 50 * 1024 * 1024 },  // 50 MB
  hero:        { fileSize: 5 * 1024 * 1024 },   // 5 MB
  modelAnswer: { fileSize: 10 * 1024 * 1024 },  // 10 MB
};

const uploadAvatar      = multer({ storage: avatarStorage,      limits: limits.avatar });
const uploadPDF         = multer({ storage: pdfStorage,         limits: limits.pdf    });
const uploadHero        = multer({ storage: heroStorage,        limits: limits.hero   });
const uploadModelAnswer = multer({ storage: modelAnswerStorage, limits: limits.modelAnswer });

module.exports = { cloudinary, uploadAvatar, uploadPDF, uploadHero, uploadModelAnswer };