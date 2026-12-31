-- ============================================================================
-- SKEMA DATABASE POSTGRESQL — rumahsablon.2012
-- Seluruh nama tabel dan kolom menggunakan Bahasa Indonesia dan disesuaikan
-- dengan seluruh modul aplikasi frontend.
-- ============================================================================

-- 1. TABEL PENGGUNA ADMIN
-- Digunakan untuk menyimpan akun admin/pemilik yang berhak login ke dashboard.
CREATE TABLE IF NOT EXISTS pengguna_admin (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  kata_sandi VARCHAR(255) NOT NULL,
  peran VARCHAR(80) NOT NULL DEFAULT 'Pemilik / Admin Workshop',
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. TABEL AKUN KAS
-- Digunakan untuk menyimpan saldo kas tunai workshop dan rekening bank operasional.
CREATE TABLE IF NOT EXISTS akun_kas (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  jenis_akun VARCHAR(20) NOT NULL DEFAULT 'BANK',
  saldo BIGINT NOT NULL DEFAULT 0,
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. TABEL ORDERAN (PO)
-- Digunakan untuk mencatat pesanan sablon kaos (Purchase Order), nilai order,
-- DP yang sudah masuk, jatuh tempo, dan status pelunasan (BELUM DP / DP MASUK / LUNAS).
CREATE TABLE IF NOT EXISTS orderan_po (
  id SERIAL PRIMARY KEY,
  kode_po VARCHAR(40) NOT NULL UNIQUE,
  nama_klien VARCHAR(150) NOT NULL,
  telepon_klien VARCHAR(40) DEFAULT '',
  ringkasan_pesanan TEXT NOT NULL,
  jumlah_pcs INTEGER NOT NULL DEFAULT 1,
  total_tagihan BIGINT NOT NULL,
  dp_dibayar BIGINT NOT NULL DEFAULT 0,
  jatuh_tempo VARCHAR(10) NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('BELUM DP', 'DP MASUK', 'LUNAS')) DEFAULT 'BELUM DP',
  catatan TEXT DEFAULT '',
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. TABEL PEMBAYARAN PO
-- Digunakan untuk mencatat riwayat uang masuk (DP, cicilan, atau pelunasan)
-- dari setiap orderan PO yang otomatis menambah saldo di tabel akun_kas.
CREATE TABLE IF NOT EXISTS pembayaran_po (
  id SERIAL PRIMARY KEY,
  po_id INTEGER NOT NULL REFERENCES orderan_po(id) ON DELETE CASCADE,
  nominal BIGINT NOT NULL,
  jenis_pembayaran VARCHAR(20) NOT NULL CHECK (jenis_pembayaran IN ('DP', 'CICILAN', 'PELUNASAN')),
  akun_kas_id INTEGER NOT NULL REFERENCES akun_kas(id),
  tanggal_bayar VARCHAR(10) NOT NULL,
  catatan TEXT DEFAULT '',
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. TABEL RIWAYAT HPP BATCH
-- Digunakan untuk menyimpan hasil kalkulator HPP (biaya kaos, tinta, upah, packing),
-- total modal, omzet, laba/rugi bersih, dan status untung/tipis/boncos per batch.
CREATE TABLE IF NOT EXISTS riwayat_hpp (
  id SERIAL PRIMARY KEY,
  nama_batch VARCHAR(150) NOT NULL,
  kode_po VARCHAR(40) DEFAULT '',
  jumlah_pcs INTEGER NOT NULL,
  biaya_kaos_pcs INTEGER NOT NULL,
  biaya_tinta_screen_pcs INTEGER NOT NULL,
  biaya_upah_pcs INTEGER NOT NULL,
  biaya_packing_pcs INTEGER NOT NULL,
  harga_jual_pcs INTEGER NOT NULL,
  hpp_per_pcs INTEGER NOT NULL,
  total_modal BIGINT NOT NULL,
  total_omzet BIGINT NOT NULL,
  laba_bersih BIGINT NOT NULL,
  persen_margin NUMERIC(6, 2) NOT NULL,
  label_status VARCHAR(20) NOT NULL CHECK (label_status IN ('UNTUNG', 'TIPIS', 'BONCOS')),
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. TABEL PENGELUARAN (ARUS KELUAR)
-- Digunakan untuk mencatat seluruh uang keluar workshop (belanja bahan, gaji borongan,
-- biaya bulanan, maupun kategori kustom) yang otomatis memotong saldo akun_kas.
CREATE TABLE IF NOT EXISTS pengeluaran (
  id SERIAL PRIMARY KEY,
  keterangan VARCHAR(200) NOT NULL,
  kategori VARCHAR(100) NOT NULL,
  nominal BIGINT NOT NULL,
  akun_kas_id INTEGER NOT NULL REFERENCES akun_kas(id),
  tanggal_pengeluaran VARCHAR(10) NOT NULL,
  catatan TEXT DEFAULT '',
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. TABEL STOK GUDANG
-- Digunakan untuk mengelola stok bahan sablon (kaos polos, tinta, plastik, dll),
-- kode SKU otomatis, batas minimum alert (MENIPIS/AMAN), dan nilai rupiah mengendap.
CREATE TABLE IF NOT EXISTS stok_gudang (
  id SERIAL PRIMARY KEY,
  kode_sku VARCHAR(40) NOT NULL UNIQUE,
  nama_barang VARCHAR(180) NOT NULL,
  kategori VARCHAR(100) NOT NULL,
  stok INTEGER NOT NULL DEFAULT 0,
  satuan VARCHAR(30) NOT NULL,
  stok_minimum INTEGER NOT NULL DEFAULT 10,
  harga_satuan INTEGER NOT NULL DEFAULT 0,
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. TABEL PEMASUKAN MANUAL (ARUS MASUK NON-PO / MANUAL)
-- Digunakan untuk mencatat pemasukan manual oleh admin (penjualan langsung,
-- jasa desain, suntikan modal, atau pemasukan lain di luar pembayaran PO)
-- yang otomatis menambah saldo akun_kas.
CREATE TABLE IF NOT EXISTS pemasukan_manual (
  id SERIAL PRIMARY KEY,
  keterangan VARCHAR(200) NOT NULL,
  kategori VARCHAR(100) NOT NULL,
  nominal BIGINT NOT NULL,
  akun_kas_id INTEGER NOT NULL REFERENCES akun_kas(id),
  tanggal_pemasukan VARCHAR(10) NOT NULL,
  catatan TEXT DEFAULT '',
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indeks untuk mempercepat pencarian laporan keuangan dan filter stok
CREATE INDEX IF NOT EXISTS idx_pembayaran_po_tanggal ON pembayaran_po(tanggal_bayar);
CREATE INDEX IF NOT EXISTS idx_pengeluaran_tanggal ON pengeluaran(tanggal_pengeluaran);
CREATE INDEX IF NOT EXISTS idx_pengeluaran_kategori ON pengeluaran(kategori);
CREATE INDEX IF NOT EXISTS idx_pemasukan_manual_tanggal ON pemasukan_manual(tanggal_pemasukan);
CREATE INDEX IF NOT EXISTS idx_pemasukan_manual_kategori ON pemasukan_manual(kategori);
CREATE INDEX IF NOT EXISTS idx_stok_gudang_kategori ON stok_gudang(kategori);
