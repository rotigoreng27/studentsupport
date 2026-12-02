require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('./config/db');

const akunDummy = [
  { nama: 'Andi Dummy', username: 'siswa1', password: 'siswa123', role: 'siswa', kelas: 'XI RPL 1' },
  { nama: 'Budi Contoh', username: 'siswa2', password: 'siswa123', role: 'siswa', kelas: 'XI RPL 1' },
  { nama: 'Citra Sample', username: 'siswa3', password: 'siswa123', role: 'siswa', kelas: 'XI RPL 2' },
  { nama: 'Petugas BK Dummy', username: 'petugas1', password: 'petugas123', role: 'petugas', kelas: null },
];

async function seed() {
  for (const akun of akunDummy) {
    const hash = await bcrypt.hash(akun.password, 10);

    await pool.execute(
        'INSERT INTO users (nama, username, password, role, kelas) VALUES (?, ?, ?, ?, ?)',
        [akun.nama, akun.username, hash, akun.role, akun.kelas]
    );
  }

  console.log('Seed selesai');
  await pool.end();
}

seed();