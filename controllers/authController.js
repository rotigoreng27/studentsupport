const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { catat } = require('../helpers/audit');

exports.tampilLogin = (req, res) => {
  const pesanSukses =
    req.query.terdaftar === '1'
      ? 'Pendaftaran berhasil! Silakan masuk menggunakan username dan password Anda.'
      : null;
  res.render('login', { error: null, sukses: pesanSukses });
};

exports.prosesLogin = async (req, res) => {
  const { username, password } = req.body;

  // (a) isian kosong
  if (!username || !password) {
    return res
      .status(400)
      .render('login', { error: 'Username dan password perlu diisi ya.', sukses: null });
  }

  const [rows] = await pool.execute(
    'SELECT id, nama, password, role FROM users WHERE username = ?',
    [username]
  );
  const user = rows[0];

  // (b) username tidak ditemukan
  if (!user) {
    return res
      .status(401)
      .render('login', { error: 'Username atau password salah.', sukses: null });
  }

  // (c) password tidak cocok
  const cocok = await bcrypt.compare(password, user.password);
  if (!cocok) {
    return res
      .status(401)
      .render('login', { error: 'Username atau password salah.', sukses: null });
  }

  // (d) berhasil: simpan identitas di session
  req.session.user = { id: user.id, nama: user.nama, role: user.role };
  await catat(user.id, 'login');
  res.redirect(user.role === 'siswa' ? '/siswa/formulir' : '/petugas/pengajuan');
};

exports.tampilRegister = (req, res) => {
  res.render('register', { error: null, nilai: {} });
};

exports.prosesRegister = async (req, res) => {
  const nama = (req.body.nama || '').trim();
  const kelas = (req.body.kelas || '').trim();
  const username = (req.body.username || '').trim();
  const password = req.body.password || '';
  const konfirmasiPassword = req.body.konfirmasi_password || '';

  const nilai = { nama, kelas, username };

  if (!nama || !username || !password) {
    return res.status(400).render('register', {
      error: 'Nama, username, dan password wajib diisi.',
      nilai,
    });
  }

  if (username.length < 3 || username.length > 50) {
    return res.status(400).render('register', {
      error: 'Username harus antara 3 sampai 50 karakter.',
      nilai,
    });
  }

  if (password.length < 6) {
    return res.status(400).render('register', {
      error: 'Password minimal 6 karakter.',
      nilai,
    });
  }

  if (password !== konfirmasiPassword) {
    return res.status(400).render('register', {
      error: 'Konfirmasi password tidak cocok.',
      nilai,
    });
  }

  const [cekUser] = await pool.execute(
    'SELECT id FROM users WHERE username = ?',
    [username]
  );

  if (cekUser[0]) {
    return res.status(409).render('register', {
      error: 'Username sudah digunakan, silakan pilih username lain.',
      nilai,
    });
  }

  const hashPassword = await bcrypt.hash(password, 10);

  const [hasil] = await pool.execute(
    'INSERT INTO users (nama, username, password, role, kelas) VALUES (?, ?, ?, ?, ?)',
    [nama, username, hashPassword, 'siswa', kelas || null]
  );

  req.session.user = {
    id: hasil.insertId,
    nama,
    role: 'siswa',
  };
  await catat(hasil.insertId, 'login');

  return res.redirect('/siswa/formulir');
};

// (e) logout
exports.logout = (req, res) => {
  req.session.destroy((err) => {
    res.redirect('/login');
  });
};