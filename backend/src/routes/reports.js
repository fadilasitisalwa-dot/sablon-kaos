import { Router } from 'express';
import { query } from '../db/index.js';

const router = Router();

function getMonthRange(monthsCount, endMonthStr) {
  const count = Math.min(12, Math.max(1, Number(monthsCount) || 1));
  const now = new Date();
  let endYear = now.getFullYear();
  let endMon = now.getMonth() + 1;

  if (endMonthStr && /^\d{4}-\d{2}$/.test(endMonthStr)) {
    const [y, m] = endMonthStr.split('-').map(Number);
    if (y >= 2000 && m >= 1 && m <= 12) {
      endYear = y;
      endMon = m;
    }
  }

  const endDateObj = new Date(endYear, endMon, 0);
  const startDateObj = new Date(endYear, endMon - count, 1);

  const pad = (n) => String(n).padStart(2, '0');
  const startDate = `${startDateObj.getFullYear()}-${pad(startDateObj.getMonth() + 1)}-01`;
  const endDate = `${endDateObj.getFullYear()}-${pad(endDateObj.getMonth() + 1)}-${pad(endDateObj.getDate())}`;

  const monthKeys = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(startDateObj.getFullYear(), startDateObj.getMonth() + i, 1);
    monthKeys.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  }

  return { count, startDate, endDate, monthKeys };
}

router.get('/financial', async (req, res, next) => {
  try {
    const { months = '1', endMonth } = req.query;
    const { count, startDate, endDate, monthKeys } = getMonthRange(months, endMonth);

    const { rows: poPayments } = await query(
      `SELECT p.id, p.nominal AS amount, p.jenis_pembayaran AS payment_type,
              p.tanggal_bayar AS payment_date, p.catatan AS notes,
              po.kode_po AS po_code, po.nama_klien AS client_name, c.nama AS account_name,
              'PO' AS source
       FROM pembayaran_po p
       JOIN orderan_po po ON po.id = p.po_id
       JOIN akun_kas c ON c.id = p.akun_kas_id
       WHERE p.tanggal_bayar >= $1 AND p.tanggal_bayar <= $2
       ORDER BY p.tanggal_bayar DESC, p.id DESC`,
      [startDate, endDate]
    );

    const { rows: manualIncomes } = await query(
      `SELECT m.id, m.nominal AS amount, m.kategori AS payment_type,
              m.tanggal_pemasukan AS payment_date, m.catatan AS notes,
              'MANUAL' AS po_code, m.keterangan AS client_name, c.nama AS account_name,
              'MANUAL' AS source
       FROM pemasukan_manual m
       JOIN akun_kas c ON c.id = m.akun_kas_id
       WHERE m.tanggal_pemasukan >= $1 AND m.tanggal_pemasukan <= $2
       ORDER BY m.tanggal_pemasukan DESC, m.id DESC`,
      [startDate, endDate]
    );

    const payments = [...poPayments, ...manualIncomes].sort((a, b) =>
      a.payment_date < b.payment_date ? 1 : a.payment_date > b.payment_date ? -1 : b.id - a.id
    );

    const { rows: expenses } = await query(
      `SELECT e.id, e.keterangan AS title, e.kategori AS category, e.nominal AS amount,
              e.tanggal_pengeluaran AS expense_date, e.catatan AS notes,
              c.nama AS account_name
       FROM pengeluaran e
       JOIN akun_kas c ON c.id = e.akun_kas_id
       WHERE e.tanggal_pengeluaran >= $1 AND e.tanggal_pengeluaran <= $2
       ORDER BY e.tanggal_pengeluaran DESC, e.id DESC`,
      [startDate, endDate]
    );

    const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netCashflow = totalIncome - totalExpense;

    const catMap = {};
    for (const exp of expenses) {
      catMap[exp.category] = (catMap[exp.category] || 0) + exp.amount;
    }
    const expenseByCategory = Object.entries(catMap)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);

    const monthlyBreakdown = monthKeys.map((mk) => {
      const inc = payments
        .filter((p) => p.payment_date.startsWith(mk))
        .reduce((s, p) => s + p.amount, 0);
      const exp = expenses
        .filter((e) => e.expense_date.startsWith(mk))
        .reduce((s, e) => s + e.amount, 0);
      return {
        month: mk,
        income: inc,
        expense: exp,
        net: inc - exp,
      };
    });

    const { rows: cashAccounts } = await query('SELECT saldo AS balance FROM akun_kas ORDER BY id ASC');
    const totalCashBalance = cashAccounts.reduce((s, a) => s + a.balance, 0);
    const { rows: poRows } = await query('SELECT total_tagihan AS total_amount, dp_dibayar AS dp_paid FROM orderan_po');
    const totalReceivables = poRows.reduce(
      (s, po) => s + Math.max(0, po.total_amount - po.dp_paid),
      0
    );
    const { rows: invRows } = await query(
      'SELECT COALESCE(SUM(stok * harga_satuan), 0) AS total_value FROM stok_gudang'
    );

    res.json({
      period: {
        months: count,
        startDate,
        endDate,
        monthKeys,
      },
      summary: {
        totalIncome,
        totalExpense,
        netCashflow,
        totalCashBalance,
        totalReceivables,
        totalInventoryValue: invRows[0].total_value,
      },
      monthlyBreakdown,
      expenseByCategory,
      payments,
      expenses,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
