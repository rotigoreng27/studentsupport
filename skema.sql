DROP DATABASE IF EXISTS asesmen;
CREATE DATABASE asesmen;
USE asesmen;
create table users (
    id int auto_increment primary key,
    nama varchar(100) not null,
    username varchar(50) not null unique,
    password varchar(255) not null,
    role enum('siswa','petugas') not null,
    kelas varchar(20)
);
create table pengajuan (
    id int auto_increment primary key,
    user_id int not null unique,
    alamat varchar(255) not null,
    status_tinggal enum('bersama_orang_tua','wali_keluarga','kos','lainnya','tidak_ingin_menjawab') not null,
    kondisi_hunian enum('layak','cukup','perlu_perbaikan','tidak_ingin_menjawab') not null,
    kondisi_keluarga enum('tinggal_dengan_orang_tua','salah_satu_orang_tua','wali_keluarga','lainnya','tidak_ingin_menjawab') not null,
    kendala text,
    foto varchar(255),
    status enum('belum_ditinjau','perlu_komunikasi','dirujuk_bk','dalam_pendampingan','selesai') not null default 'belum_ditinjau',
    pesan_siswa text,
    catatan_internal text,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id)
);
create table audit_log (
    id int auto_increment primary key,
    user_id int not null,
    aksi enum('login','lihat','ubah','ekspor') not null,
    pengajuan_id int,
    waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id)
);