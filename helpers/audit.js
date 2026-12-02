const pool = require('../config/db');

exports.catat = async (userId, aksi, pengajuanId = null) => {
  await pool.execute(
    'INSERT INTO audit_log (user_id, aksi, pengajuan_id) VALUES (?, ?, ?)',
    [userId, aksi, pengajuanId]
  );
};