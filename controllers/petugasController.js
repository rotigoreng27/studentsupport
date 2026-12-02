const pool = require('../config/db');
const { catat } = require('../helpers/audit');
const STATUS = ['belum_ditinjau', 'perlu_komunikasi', 'dirujuk_bk', 'dalam_pendampingan', 'selesai'];

const ExcelJS = require('exceljs');

const LABEL_STATUS = {
  belum_ditinjau: 'Belum Ditinjau',
  perlu_komunikasi: 'Perlu Komunikasi',
  dirujuk_bk: 'Dirujuk BK',
  dalam_pendampingan: 'Dalam Pendampingan',
  selesai: 'Selesai',
};

async function getRekapStatus() {
  const [rows] = await pool.execute(
    `SELECT status, COUNT(*) AS jumlah
     FROM pengajuan
     GROUP BY status`
  );

  const mapJumlah = new Map(rows.map((r) => [r.status, Number(r.jumlah)]));

  return STATUS.map((kode) => ({
    status: kode,
    label: LABEL_STATUS[kode] || kode,
    jumlah: mapJumlah.get(kode) || 0,
  }));
}

exports.daftar = async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT p.id, u.nama, u.kelas, p.status, p.updated_at
     FROM pengajuan p
     JOIN users u ON u.id = p.user_id
     ORDER BY p.updated_at DESC`
  );

  const rekapList = await getRekapStatus();
  const rekapStatus = Object.fromEntries(
    rekapList.map((item) => [item.status, item.jumlah])
  );

  res.render('petugas/daftar', { daftar: rows, rekapStatus });
};

exports.detail = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).send('Pengajuan tidak ditemukan.');
  }

  const [rows] = await pool.execute(
    `SELECT p.id, u.nama, u.kelas, p.alamat, p.status_tinggal, p.kondisi_hunian,
            p.kondisi_keluarga, p.kendala, p.foto, p.status, p.pesan_siswa,
            p.catatan_internal, p.updated_at
     FROM pengajuan p
     JOIN users u ON u.id = p.user_id
     WHERE p.id = ?`,
    [id]
  );
  await catat(req.session.user.id, 'lihat', id);
  if (!rows[0]) {
    return res.status(404).send('Pengajuan tidak ditemukan.');
  }

  res.render('petugas/detail', {
    p: rows[0],
    statusList: STATUS,
    error: null,
    tersimpan: req.query.tersimpan === '1',
  });
};

exports.ubah = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(404).send('Pengajuan tidak ditemukan.');
  }
  await catat(req.session.user.id, 'ubah', id);
  const [cek] = await pool.execute('SELECT id FROM pengajuan WHERE id = ?', [id]);
  if (!cek[0]) {
    return res.status(404).send('Pengajuan tidak ditemukan.');
  }

  const status = req.body.status;
  const pesanSiswa = (req.body.pesan_siswa || '').trim();
  const catatanInternal = (req.body.catatan_internal || '').trim();

  let error = null;
  if (!STATUS.includes(status)) {
    error = 'Status tidak valid, silakan pilih dari daftar.';
  } else if (pesanSiswa.length > 2000 || catatanInternal.length > 2000) {
    error = 'Pesan atau catatan terlalu panjang (maksimal 2000 karakter).';
  }

  if (error) {
    const [rows] = await pool.execute(
      `SELECT p.id, u.nama, u.kelas, p.alamat, p.status_tinggal, p.kondisi_hunian,
              p.kondisi_keluarga, p.kendala, p.status, p.pesan_siswa,
              p.catatan_internal, p.updated_at
       FROM pengajuan p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
      [id]
    );
    return res.status(400).render('petugas/detail', {
      p: { ...rows[0], status, pesan_siswa: pesanSiswa, catatan_internal: catatanInternal },
      statusList: STATUS,
      error,
      tersimpan: false,
    });
  }

  await pool.execute(
    'UPDATE pengajuan SET status = ?, pesan_siswa = ?, catatan_internal = ? WHERE id = ?',
    [status, pesanSiswa || null, catatanInternal || null, id]
  );

  res.redirect(`/petugas/pengajuan`);
};

exports.auditLog = async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT a.id, u.nama, u.role, a.aksi, a.pengajuan_id, a.waktu
     FROM audit_log a
     JOIN users u ON u.id = a.user_id
     ORDER BY a.waktu DESC, a.id DESC
     LIMIT 200`
  );
  res.render('petugas/audit', { log: rows });
};

exports.dashboard = async (req, res) => {
  const rekap = await getRekapStatus();
  const totalPengajuan = rekap.reduce((acc, item) => acc + item.jumlah, 0);

  res.render('petugas/dashboard', {
    rekap,
    totalPengajuan,
  });
};

exports.exportExcel = async (req, res) => {
  const rekap = await getRekapStatus();
  const totalPengajuan = rekap.reduce((acc, item) => acc + item.jumlah, 0);

  await catat(req.session.user.id, 'ekspor', null);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Rekap Status Pengajuan');

  sheet.columns = [
    { header: 'Kode Status', key: 'status', width: 24 },
    { header: 'Status Pengajuan', key: 'label', width: 26 },
    { header: 'Jumlah Pengajuan', key: 'jumlah', width: 20 },
  ];

  rekap.forEach((item) => {
    sheet.addRow({
      status: item.status,
      label: item.label,
      jumlah: item.jumlah,
    });
  });

  sheet.addRow({
    status: '',
    label: 'Total',
    jumlah: totalPengajuan,
  });

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };

  const totalRow = sheet.getRow(rekap.length + 2);
  totalRow.font = { bold: true };

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="rekap-pengajuan-per-status.xlsx"'
  );

  await workbook.xlsx.write(res);
  res.end();
};