require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.locals.label = {
  status_tinggal: {
    bersama_orang_tua: 'Bersama orang tua',
    wali_keluarga: 'Bersama wali / keluarga',
    kos: 'Kos / kontrakan',
    lainnya: 'Lainnya',
    tidak_ingin_menjawab: 'Saya tidak ingin menjawab',
  },
  kondisi_hunian: {
    layak: 'Layak',
    cukup: 'Cukup',
    perlu_perbaikan: 'Perlu perbaikan',
    tidak_ingin_menjawab: 'Saya tidak ingin menjawab',
  },
  kondisi_keluarga: {
    tinggal_dengan_orang_tua: 'Tinggal dengan kedua orang tua',
    salah_satu_orang_tua: 'Tinggal dengan salah satu orang tua',
    wali_keluarga: 'Tinggal dengan wali / keluarga',
    lainnya: 'Lainnya',
    tidak_ingin_menjawab: 'Saya tidak ingin menjawab',
  },
  status: {
    belum_ditinjau: 'Belum ditinjau',
    perlu_komunikasi: 'Perlu komunikasi',
    dirujuk_bk: 'Dirujuk ke BK',
    dalam_pendampingan: 'Dalam pendampingan',
    selesai: 'Selesai',
  },
  aksi: { login: 'Masuk', lihat: 'Melihat', ubah: 'Mengubah', ekspor: 'Ekspor' },
};

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 },
}));

// Harus setelah session dan SEBELUM semua route
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.halaman = req.path;
  next();
});
app.use(express.static('public'));

app.use('/', require('./routes/authRoutes'));
app.use('/siswa', require('./routes/siswaRoutes'));
app.use('/petugas', require('./routes/petugasRoutes'));

app.listen(process.env.PORT, () => {
  console.log(`Berjalan di http://localhost:${process.env.PORT}`);
});