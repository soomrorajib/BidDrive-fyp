const multer = require('multer');
const path = require('path');
const fs = require('fs');

const PHOTO_DIR = path.join(__dirname, '..', 'uploads', 'vehicles');
const DOC_DIR = path.join(__dirname, '..', 'uploads', 'documents');
fs.mkdirSync(PHOTO_DIR, { recursive: true });
fs.mkdirSync(DOC_DIR, { recursive: true });

const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, PHOTO_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${req.params.id}-${unique}${ext}`);
  },
});

const docStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DOC_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${req.params.id}-${file.fieldname}-${unique}${ext}`);
  },
});

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOC_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function photoFilter(req, file, cb) {
  if (!PHOTO_TYPES.includes(file.mimetype)) {
    return cb(new Error('Only JPEG, PNG, and WEBP images are allowed.'));
  }
  cb(null, true);
}

function docFilter(req, file, cb) {
  if (!DOC_TYPES.includes(file.mimetype)) {
    return cb(new Error('Only JPEG, PNG, WEBP, or PDF files are allowed.'));
  }
  cb(null, true);
}

const uploadVehiclePhotos = multer({
  storage: photoStorage,
  fileFilter: photoFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 6 }, // 5MB per file, max 6 photos
});

const uploadVehicleDocuments = multer({
  storage: docStorage,
  fileFilter: docFilter,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB per file (PDFs can be larger)
});

module.exports = { uploadVehiclePhotos, uploadVehicleDocuments, PHOTO_DIR, DOC_DIR };
