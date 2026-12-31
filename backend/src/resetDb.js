import { initSchema, withTransaction } from './db/index.js';

export async function resetDatabaseToZero() {
  await initSchema();

  await withTransaction(async (client) => {
    await client.query(`
      TRUNCATE TABLE
        pembayaran_po,
        orderan_po,
        riwayat_hpp,
        pengeluaran,
        stok_gudang,
        akun_kas,
        pengguna_admin
      RESTART IDENTITY CASCADE
    `);

    await client.query(
      `INSERT INTO pengguna_admin (nama, email, kata_sandi, peran)
       VALUES ($1, $2, $3, $4)`,
      [
        'Admin rumahsablon.2012',
        process.env.ADMIN_EMAIL || 'admin@rumahsablon2012.id',
        process.env.ADMIN_PASSWORD || 'sablon2012',
        'Pemilik / Admin Workshop',
      ]
    );

    await client.query(`
      INSERT INTO akun_kas (nama, jenis_akun, saldo)
      VALUES
        ('Bank BCA Operasional', 'BANK', 0),
        ('Kas Tunai Workshop', 'TUNAI', 0)
    `);
  });

  console.log('Database berhasil dikosongkan ke 0 (hanya akun admin & kas saldo Rp 0).');
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith('resetDb.js');
if (isDirectRun) {
  resetDatabaseToZero()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Gagal mengosongkan database:', err);
      process.exit(1);
    });
}
