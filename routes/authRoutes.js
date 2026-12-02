const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireLogin, requireRole } = require('../middleware/auth');

router.get('/', (req, res) => res.redirect('/login'));
router.get('/login', authController.tampilLogin);
router.post('/login', authController.prosesLogin);
router.get('/register', authController.tampilRegister);
router.post('/register', authController.prosesRegister);
router.post('/logout', authController.logout);

// SEMENTARA: halaman uji, nanti diganti halaman siswa dan petugas
router.get('/beranda', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.send(`Halo ${req.session.user.nama} (${req.session.user.role})
    <form method="POST" action="/logout"><button>Keluar</button></form>`);
});

// SEMENTARA: halaman uji middleware
router.get('/halaman-siswa', requireRole('siswa'), (req, res) => {
  res.send('Ini halaman khusus siswa.');
});

router.get('/halaman-petugas', requireRole('petugas'), (req, res) => {
  res.send('Ini halaman khusus petugas.');
});

module.exports = router;