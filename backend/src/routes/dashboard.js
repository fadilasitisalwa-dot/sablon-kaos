import { Router } from 'express';
import { query } from '../db/index.js';

const router = Router();

router.get('/summary', async (req, res, next) => {
  try {
    const { rows: cashAccounts } = await query(
      'SELECT id, nama AS name, jenis_akun AS account_type, saldo AS balance, diperbarui_pada AS updated_at FROM akun_kas ORDER BY id ASC'
    );
    const totalCashBalance = cashAccounts.reduce((acc, item) => acc + item.balance, 0);

    const { rows: invSummaryRows } = await query(
      'SELECT COALESCE(SUM(stok * harga_satuan), 0) AS total_value, COUNT(*)::int AS total_items FROM stok_gudang'
    );
    const inventorySummary = invSummaryRows[0];

    const { rows: lowStockItems } = await query(
      `SELECT id, kode_sku AS sku, nama_barang AS name, kategori AS category,
              stok AS stock, satuan AS unit, stok_minimum AS min_stock,
              harga_satuan AS unit_price, diperbarui_pada AS updated_at
       FROM stok_gudang
       WHERE stok <= stok_minimum
       ORDER BY (stok - stok_minimum) ASC`
    );

    const { rows: poRows } = await query(
      'SELECT id, kode_po AS po_code, total_tagihan AS total_amount, dp_dibayar AS dp_paid, status FROM orderan_po'
    );
    const totalReceivables = poRows.reduce(
      (sum, po) => sum + Math.max(0, po.total_amount - po.dp_paid),
      0
    );
    const totalOrderValue = poRows.reduce((sum, po) => sum + po.total_amount, 0);
    const totalCollected = poRows.reduce((sum, po) => sum + po.dp_paid, 0);

    const poCounts = {
      total: poRows.length,
      belumDp: poRows.filter((p) => p.status === 'BELUM DP').length,
      dpMasuk: poRows.filter((p) => p.status === 'DP MASUK').length,
      lunas: poRows.filter((p) => p.status === 'LUNAS').length,
    };

    const currentMonthPrefix = new Date().toISOString().slice(0, 7);
    const defaultCategories = ['Belanja Bahan', 'Gaji Borongan', 'Biaya Bulanan'];
    const { rows: expenseRows } = await query(
      'SELECT kategori AS category, COALESCE(SUM(nominal), 0) AS total FROM pengeluaran WHERE tanggal_pengeluaran LIKE $1 GROUP BY kategori',
      [`${currentMonthPrefix}%`]
    );

    const allCategories = Array.from(
      new Set([...defaultCategories, ...expenseRows.map((r) => r.category)])
    );
    const expenseMap = Object.fromEntries(expenseRows.map((r) => [r.category, r.total]));
    const expenseBreakdown = allCategories.map((cat) => ({
      category: cat,
      total: expenseMap[cat] || 0,
    }));
    const monthlyExpenseTotal = expenseBreakdown.reduce((sum, e) => sum + e.total, 0);

    const { rows: monthlyPayRows } = await query(
      'SELECT COALESCE(SUM(nominal), 0) AS total FROM pembayaran_po WHERE tanggal_bayar LIKE $1',
      [`${currentMonthPrefix}%`]
    );
    const { rows: monthlyManualIncRows } = await query(
      'SELECT COALESCE(SUM(nominal), 0) AS total FROM pemasukan_manual WHERE tanggal_pemasukan LIKE $1',
      [`${currentMonthPrefix}%`]
    );

    const { rows: recentPayments } = await query(
      `SELECT p.id, p.nominal AS amount, p.jenis_pembayaran AS category, p.tanggal_bayar AS date,
              (po.kode_po || ' - ' || po.nama_klien) AS title, 'IN' AS direction
       FROM pembayaran_po p
       JOIN orderan_po po ON po.id = p.po_id
       ORDER BY p.tanggal_bayar DESC, p.id DESC LIMIT 5`
    );

    const { rows: recentManualIncomes } = await query(
      `SELECT id, nominal AS amount, kategori AS category, tanggal_pemasukan AS date,
              keterangan AS title, 'IN' AS direction
       FROM pemasukan_manual
       ORDER BY tanggal_pemasukan DESC, id DESC LIMIT 5`
    );

    const { rows: recentExpenses } = await query(
      `SELECT id, nominal AS amount, kategori AS category, tanggal_pengeluaran AS date,
              keterangan AS title, 'OUT' AS direction
       FROM pengeluaran
       ORDER BY tanggal_pengeluaran DESC, id DESC LIMIT 5`
    );

    const recentTransactions = [...recentPayments, ...recentManualIncomes, ...recentExpenses]
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id))
      .slice(0, 8);

    const { rows: hppBatches } = await query(
      `SELECT id, nama_batch AS batch_name, kode_po AS po_code, jumlah_pcs AS qty,
              hpp_per_pcs, total_modal AS total_cost, total_omzet AS total_revenue,
              laba_bersih AS net_profit, persen_margin AS margin_percent,
              label_status AS status_label, dibuat_pada AS created_at
       FROM riwayat_hpp ORDER BY id DESC LIMIT 6`
    );

    res.json({
      executive: {
        totalInventoryValue: inventorySummary.total_value,
        totalInventoryItems: inventorySummary.total_items,
        totalCashBalance,
        totalReceivables,
        monthlyExpenseTotal,
        monthlyIncomeTotal: monthlyPayRows[0].total + monthlyManualIncRows[0].total,
      },
      cashAccounts,
      poStats: {
        ...poCounts,
        totalOrderValue,
        totalCollected,
      },
      lowStockCount: lowStockItems.length,
      lowStockItems,
      expenseBreakdown,
      recentTransactions,
      hppBatches,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
