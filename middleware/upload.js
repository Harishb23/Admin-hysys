const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Ensure base upload directories exist
const uploadBaseDir = path.join(__dirname, '..', 'uploads');
const resumesDir = path.join(uploadBaseDir, 'resumes');
const imagesDir = path.join(uploadBaseDir, 'images');

[uploadBaseDir, resumesDir, imagesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Resume storage configuration
const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resumesDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const randomHex = crypto.randomBytes(16).toString('hex');
    const safeName = `resume-${Date.now()}-${randomHex}${ext}`;
    cb(null, safeName);
  }
});

// Image storage configuration
const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, imagesDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const randomHex = crypto.randomBytes(12).toString('hex');
    const safeName = `img-${Date.now()}-${randomHex}${ext}`;
    cb(null, safeName);
  }
});

// Resume Filter
const resumeFileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.doc', '.docx'];
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream' // Some browsers send octet-stream for docx
  ];

  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext) || allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file format. Please upload your resume in PDF, DOC, or DOCX format.'));
  }
};

// Image Filter
const imageFileFilter = (req, file, cb) => {
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'];
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif'];

  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext) || allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid image format. Allowed formats: JPG, PNG, WEBP, SVG, GIF.'));
  }
};

const maxSizeBytes = (parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10)) * 1024 * 1024;

const uploadResume = multer({
  storage: resumeStorage,
  limits: { fileSize: maxSizeBytes },
  fileFilter: resumeFileFilter
});

const uploadImage = multer({
  storage: imageStorage,
  limits: { fileSize: maxSizeBytes },
  fileFilter: imageFileFilter
});

module.exports = {
  uploadResume,
  uploadImage,
  resumesDir,
  imagesDir
};
