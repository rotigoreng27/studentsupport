const pool = require('../config/db');
const { catat } = require('../helpers/audit');
const PILIHAN = {
  status_tinggal: ['bersama_orang_tua', 'wali_keluarga', 'kos', 'lainnya', 'tidak_ingin_menjawab'],
  kondisi_hunian: ['layak', 'cukup', 'perlu_perbaikan', 'tidak_ingin_menjawab'],
  kondisi_keluarga: ['tinggal_dengan_orang_tua', 'salah_satu_orang_tua', 'wali_keluarga', 'lainnya', 'tidak_ingin_menjawab'],
};

exports.tampilFormulir = async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, foto FROM pengajuan WHERE user_id = ?',
    [req.session.user.id]
  );
  res.render('siswa/formulir', {
    data: rows[0] || {},
    error: null,
    pilihan: PILIHAN,
    tersimpan: req.query.tersimpan === '1',
  });
};

exports.simpanFormulir = async (req, res) => {
  const alamat = (req.body.alamat || '').trim();
  const kendala = (req.body.kendala || '').trim();
  const fotoPath = req.file ? `/uploads/${req.file.filename}` : null;
  let error = null;

  if (!alamat) {
    error = 'Alamat perlu diisi ya, supaya kami tahu bagaimana bisa membantumu.';
  } else if (alamat.length > 255) {
    error = 'Alamat terlalu panjang, coba dipersingkat sedikit ya (maksimal 255 karakter).';
  }

  for (const kolom of Object.keys(PILIHAN)) {
    if (!PILIHAN[kolom].includes(req.body[kolom])) {
      error = 'Ada pilihan yang belum terisi. Kalau tidak ingin menjawab, pilih "Saya tidak ingin menjawab" ya.';
    }
  }

  // TUGASMU: validasi kendala (opsional, maksimal 1000 karakter).
  // Pola sama seperti alamat, tapi kendala boleh kosong, jadi hanya cek panjangnya.

  if (error) {
    return res.status(400).render('siswa/formulir', {
      data: { ...req.body, alamat, kendala },
      error,
      pilihan: PILIHAN,
      tersimpan: false,
    });
  }

  await pool.execute(
    `INSERT INTO pengajuan (user_id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, foto)
     VALUES (?, ?, ?, ?, ?, ?, ?) AS baru
     ON DUPLICATE KEY UPDATE
       alamat = baru.alamat,
       status_tinggal = baru.status_tinggal,
       kondisi_hunian = baru.kondisi_hunian,
       kondisi_keluarga = baru.kondisi_keluarga,
       kendala = baru.kendala,
       foto = COALESCE(baru.foto, pengajuan.foto)`,
    [
      req.session.user.id,
      alamat,
      req.body.status_tinggal,
      req.body.kondisi_hunian,
      req.body.kondisi_keluarga,
      kendala || null,
      fotoPath,
    ]
  );

  const [baris] = await pool.execute(
    'SELECT id FROM pengajuan WHERE user_id = ?',
    [req.session.user.id]
  );
  await catat(req.session.user.id, 'ubah', baris[0].id);

  res.redirect('/siswa/status');
};

exports.tampilStatus = async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT status, pesan_siswa, updated_at FROM pengajuan WHERE user_id = ?',
    [req.session.user.id]
  );
  res.render('siswa/status', { pengajuan: rows[0] || null });
};