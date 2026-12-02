const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const router = express.Router();
const siswaController = require('../controllers/siswaController');
const { requireRole } = require('../middleware/auth');

router.use(requireRole('siswa'));

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unik = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unik);
  },
});

const fileFilter = (req, file, cb) => {
  const boleh = ['image/jpeg', 'image/png', 'image/webp'];
  if (boleh.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format foto harus JPG, PNG, atau WEBP.'));
  }
};

const uploadFoto = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get('/formulir', siswaController.tampilFormulir);
router.post('/formulir', uploadFoto.single('foto'), siswaController.simpanFormulir);
router.get('/status', siswaController.tampilStatus);

module.exports = router;