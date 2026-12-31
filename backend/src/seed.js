import { initSchema, withTransaction } from './db/index.js';
import { computeHppMetrics, computePoStatus } from './utils/calculations.js';

function getMonthDate(day) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${month}-${d}`;
}

function getRelativeDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase() {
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

    const bcaRes = await client.query(
      `INSERT INTO akun_kas (nama, jenis_akun, saldo)
       VALUES ($1, $2, $3) RETURNING id`,
      ['Bank BCA Operasional', 'BANK', 18450000]
    );
    const cashRes = await client.query(
      `INSERT INTO akun_kas (nama, jenis_akun, saldo)
       VALUES ($1, $2, $3) RETURNING id`,
      ['Kas Tunai Workshop', 'TUNAI', 4250000]
    );
    const bcaId = bcaRes.rows[0].id;
    const cashId = cashRes.rows[0].id;

    const pos = [
      {
        po_code: 'RS-2012-001',
        client_name: 'Viking Distrik Dago',
        client_phone: '0812-2100-1933',
        item_summary: 'Combed 24s Biru Persib - Plastisol 4 Warna (150 pcs)',
        qty: 150,
        total_amount: 12750000,
        dp_paid: 12750000,
        due_date: getRelativeDate(-5),
        notes: 'Packing satuan OPP + stiker komunitas',
        payments: [
          { amount: 6500000, type: 'DP', account_id: bcaId, date: getRelativeDate(-18), notes: 'Transfer DP 50%' },
          { amount: 6250000, type: 'PELUNASAN', account_id: bcaId, date: getRelativeDate(-5), notes: 'Pelunasan ambil barang di workshop' },
        ],
      },
      {
        po_code: 'RS-2012-002',
        client_name: 'Braga Coffee Roasters',
        client_phone: '0813-9400-8812',
        item_summary: 'Combed 30s Hitam Jetblack - Discharge 2 Warna (80 pcs)',
        qty: 80,
        total_amount: 6400000,
        dp_paid: 3200000,
        due_date: getRelativeDate(4),
        notes: 'Seragam barista + woven label kerah',
        payments: [
          { amount: 3200000, type: 'DP', account_id: bcaId, date: getRelativeDate(-7), notes: 'DP 50% masuk BCA' },
        ],
      },
      {
        po_code: 'RS-2012-003',
        client_name: 'Himpunan Sipil ITB',
        client_phone: '0857-2211-4409',
        item_summary: 'Combed 24s Putih Netral - Plastisol Raster A3 (200 pcs)',
        qty: 200,
        total_amount: 16400000,
        dp_paid: 8000000,
        due_date: getRelativeDate(7),
        notes: 'Size chart S-XXL, deadline acara himpunan',
        payments: [
          { amount: 8000000, type: 'DP', account_id: bcaId, date: getRelativeDate(-4), notes: 'DP tahap 1 bendahara' },
        ],
      },
      {
        po_code: 'RS-2012-004',
        client_name: 'Cihampelas Skate Collective',
        client_phone: '0821-1556-7780',
        item_summary: 'Heavyweight 20s Putih Tulang - Puff Print + Backprint (60 pcs)',
        qty: 60,
        total_amount: 5700000,
        dp_paid: 0,
        due_date: getRelativeDate(10),
        notes: 'Menunggu konfirmasi DP untuk mulai potong bahan',
        payments: [],
      },
      {
        po_code: 'RS-2012-005',
        client_name: 'Komunitas Vespa Rancaekek',
        client_phone: '0819-3112-9044',
        item_summary: 'Combed 30s Navy - Rubber Matsui 3 Warna (100 pcs)',
        qty: 100,
        total_amount: 7200000,
        dp_paid: 3500000,
        due_date: getRelativeDate(2),
        notes: 'Lengan panjang 25 pcs, pendek 75 pcs',
        payments: [
          { amount: 3500000, type: 'DP', account_id: cashId, date: getRelativeDate(-9), notes: 'DP tunai di workshop' },
        ],
      },
      {
        po_code: 'RS-2012-006',
        client_name: 'Pasar Baru Apparel',
        client_phone: '0811-2244-5566',
        item_summary: 'Combed 24s Hitam - Plastisol High Density (120 pcs)',
        qty: 120,
        total_amount: 10560000,
        dp_paid: 10560000,
        due_date: getRelativeDate(-2),
        notes: 'Repeat order bulanan',
        payments: [
          { amount: 5000000, type: 'DP', account_id: bcaId, date: getRelativeDate(-14), notes: 'DP awal' },
          { amount: 5560000, type: 'PELUNASAN', account_id: bcaId, date: getRelativeDate(-2), notes: 'Lunas transfer' },
        ],
      },
    ];

    for (const po of pos) {
      const status = computePoStatus(po.total_amount, po.dp_paid);
      const poInsert = await client.query(
        `INSERT INTO orderan_po
          (kode_po, nama_klien, telepon_klien, ringkasan_pesanan, jumlah_pcs, total_tagihan, dp_dibayar, jatuh_tempo, status, catatan)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
        [
          po.po_code,
          po.client_name,
          po.client_phone,
          po.item_summary,
          po.qty,
          po.total_amount,
          po.dp_paid,
          po.due_date,
          status,
          po.notes,
        ]
      );
      const poId = poInsert.rows[0].id;

      for (const pay of po.payments) {
        await client.query(
          `INSERT INTO pembayaran_po (po_id, nominal, jenis_pembayaran, akun_kas_id, tanggal_bayar, catatan)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [poId, pay.amount, pay.type, pay.account_id, pay.date, pay.notes]
        );
      }
    }

    const hppSamples = [
      {
        batch_name: 'Viking Distrik Dago (150 pcs)',
        po_code: 'RS-2012-001',
        qty: 150,
        blank_cost_per_pcs: 36000,
        ink_screen_cost_per_pcs: 8500,
        labor_cost_per_pcs: 11000,
        packaging_cost_per_pcs: 2500,
        selling_price_per_pcs: 85000,
      },
      {
        batch_name: 'Braga Coffee Roasters (80 pcs)',
        po_code: 'RS-2012-002',
        qty: 80,
        blank_cost_per_pcs: 34000,
        ink_screen_cost_per_pcs: 7000,
        labor_cost_per_pcs: 10000,
        packaging_cost_per_pcs: 3000,
        selling_price_per_pcs: 80000,
      },
      {
        batch_name: 'Promo Event Musik Indie (50 pcs)',
        po_code: 'RS-2012-000',
        qty: 50,
        blank_cost_per_pcs: 37000,
        ink_screen_cost_per_pcs: 14500,
        labor_cost_per_pcs: 13000,
        packaging_cost_per_pcs: 3000,
        selling_price_per_pcs: 72000,
      },
      {
        batch_name: 'Pesanan Sampel Rush 1 Hari (24 pcs)',
        po_code: 'RS-2012-RUSH',
        qty: 24,
        blank_cost_per_pcs: 38000,
        ink_screen_cost_per_pcs: 18000,
        labor_cost_per_pcs: 16000,
        packaging_cost_per_pcs: 3000,
        selling_price_per_pcs: 70000,
      },
    ];

    for (const h of hppSamples) {
      const m = computeHppMetrics(h);
      await client.query(
        `INSERT INTO riwayat_hpp (
          nama_batch, kode_po, jumlah_pcs, biaya_kaos_pcs, biaya_tinta_screen_pcs,
          biaya_upah_pcs, biaya_packing_pcs, harga_jual_pcs,
          hpp_per_pcs, total_modal, total_omzet, laba_bersih, persen_margin, label_status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          h.batch_name,
          h.po_code,
          h.qty,
          h.blank_cost_per_pcs,
          h.ink_screen_cost_per_pcs,
          h.labor_cost_per_pcs,
          h.packaging_cost_per_pcs,
          h.selling_price_per_pcs,
          m.hpp_per_pcs,
          m.total_cost,
          m.total_revenue,
          m.net_profit,
          m.margin_percent,
          m.status_label,
        ]
      );
    }

    const expenses = [
      {
        title: 'Belanja Kaos Polos Combed 24s & 30s (Cigondewah)',
        category: 'Belanja Bahan',
        amount: 5400000,
        account_id: bcaId,
        expense_date: getMonthDate(3),
        notes: '150 pcs hitam, biru persib, putih',
      },
      {
        title: 'Tinta Plastisol Wilflex Putih & Biru + Obat Afdruk',
        category: 'Belanja Bahan',
        amount: 1850000,
        account_id: bcaId,
        expense_date: getMonthDate(6),
        notes: 'Toko Sablon Suci Bandung',
      },
      {
        title: 'Upah Borongan Cetak 3 Meja (Minggu 1 & 2)',
        category: 'Gaji Borongan',
        amount: 2750000,
        account_id: cashId,
        expense_date: getMonthDate(8),
        notes: 'Tim Kang Asep & Kang Deden',
      },
      {
        title: 'Upah Borongan Finishing, Steam & Packing',
        category: 'Gaji Borongan',
        amount: 1200000,
        account_id: cashId,
        expense_date: getMonthDate(12),
        notes: 'QC dan lipat OPP',
      },
      {
        title: 'Sewa Workshop Bulanan (Jl. Cipta Karya 2)',
        category: 'Biaya Bulanan',
        amount: 3500000,
        account_id: bcaId,
        expense_date: getMonthDate(1),
        notes: 'Pembayaran sewa rutin awal bulan',
      },
      {
        title: 'Token Listrik 3 Phase (Curing & Flash Cure)',
        category: 'Biaya Bulanan',
        amount: 950000,
        account_id: bcaId,
        expense_date: getMonthDate(10),
        notes: 'Mesin press & conveyor curing',
      },
      {
        title: 'Internet Biznet & Air PDAM Workshop',
        category: 'Biaya Bulanan',
        amount: 475000,
        account_id: cashId,
        expense_date: getMonthDate(11),
        notes: 'Tagihan bulanan operasional',
      },
    ];

    for (const exp of expenses) {
      await client.query(
        `INSERT INTO pengeluaran (keterangan, kategori, nominal, akun_kas_id, tanggal_pengeluaran, catatan)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [exp.title, exp.category, exp.amount, exp.account_id, exp.expense_date, exp.notes]
      );
    }

    const inventory = [
      { sku: 'KP-24S-HT', name: 'Kaos Polos Combed 24s Hitam (M/L/XL)', category: 'Kaos Polos', stock: 185, unit: 'pcs', min_stock: 80, unit_price: 36000 },
      { sku: 'KP-24S-BP', name: 'Kaos Polos Combed 24s Biru Persib (L/XL)', category: 'Kaos Polos', stock: 42, unit: 'pcs', min_stock: 60, unit_price: 37000 },
      { sku: 'KP-30S-PT', name: 'Kaos Polos Combed 30s Putih Netral (S/M/L)', category: 'Kaos Polos', stock: 140, unit: 'pcs', min_stock: 75, unit_price: 33000 },
      { sku: 'KP-20S-OW', name: 'Kaos Heavyweight 20s Off-White', category: 'Kaos Polos', stock: 28, unit: 'pcs', min_stock: 40, unit_price: 44000 },
      { sku: 'TN-PLS-PT', name: 'Tinta Plastisol Super White (Galon)', category: 'Tinta & Obat', stock: 6, unit: 'kg', min_stock: 5, unit_price: 165000 },
      { sku: 'TN-PLS-BR', name: 'Tinta Plastisol Royal Blue', category: 'Tinta & Obat', stock: 2, unit: 'kg', min_stock: 3, unit_price: 180000 },
      { sku: 'OB-AFD-UL', name: 'Obat Afdruk Ulano TZ + Sensitizer', category: 'Tinta & Obat', stock: 4, unit: 'botol', min_stock: 3, unit_price: 135000 },
      { sku: 'PK-OPP-30', name: 'Plastik OPP Seal Tebal 30x40cm', category: 'Plastik & Packing', stock: 8, unit: 'pack', min_stock: 10, unit_price: 28000 },
      { sku: 'PK-HTG-RS', name: 'Hangtag & Label Woven rumahsablon.2012', category: 'Plastik & Packing', stock: 450, unit: 'pcs', min_stock: 200, unit_price: 1200 },
    ];

    for (const item of inventory) {
      await client.query(
        `INSERT INTO stok_gudang (kode_sku, nama_barang, kategori, stok, satuan, stok_minimum, harga_satuan)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [item.sku, item.name, item.category, item.stock, item.unit, item.min_stock, item.unit_price]
      );
    }
  });

  console.log('Seed data rumahsablon.2012 berhasil dimuat ke PostgreSQL (tabel & kolom Bahasa Indonesia).');
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Gagal seed PostgreSQL:', err);
      process.exit(1);
    });
}
