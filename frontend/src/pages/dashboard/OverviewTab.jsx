import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Calculator,
  ClipboardList,
  Clock,
  Landmark,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatRupiah } from '../../utils/format';

export default function OverviewTab({ summary, onNavigateTab }) {
  if (!summary) return null;

  const {
    executive,
    cashAccounts,
    poStats,
    lowStockItems,
    expenseBreakdown,
    recentTransactions,
  } = summary;

  return (
    <div className="space-y-6">
      {/* Finora-inspired Hero Balance Card + Quick Metric Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Primary Deep Indigo Balance Card (#1C30A3) */}
        <div className="card-hero-dark relative flex flex-col justify-between overflow-hidden p-6 lg:col-span-5">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-xl" />
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/80">
                Total Saldo Kas Tunai &amp; Bank
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                <TrendingUp className="h-3 w-3" />
                AKTIF
              </span>
            </div>

            <div className="font-mono-num mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {formatRupiah(executive.totalCashBalance)}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {cashAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs"
                >
                  <span className="text-white/75">{acc.name}: </span>
                  <strong className="font-mono-num text-white">{formatRupiah(acc.balance)}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Action Pills */}
          <div className="relative z-10 mt-6 grid grid-cols-4 gap-2 border-t border-white/15 pt-4">
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[11px] font-medium text-white transition hover:bg-white/20"
            >
              <ClipboardList className="h-4 w-4" />
              <span>Order PO</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('hpp')}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[11px] font-medium text-white transition hover:bg-white/20"
            >
              <Calculator className="h-4 w-4" />
              <span>Hitung HPP</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('expenses')}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[11px] font-medium text-white transition hover:bg-white/20"
            >
              <Receipt className="h-4 w-4" />
              <span>Catat Biaya</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[11px] font-medium text-white transition hover:bg-white/20"
            >
              <Boxes className="h-4 w-4" />
              <span>Gudang</span>
            </button>
          </div>
        </div>

        {/* 2x2 Clean Summary Tiles */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          <div className="card-modern flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                <Clock className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-semibold text-[#1C30A3] hover:underline"
              >
                Tagih PO →
              </button>
            </div>
            <div className="mt-4">
              <div className="text-xs font-medium text-[#64748B]">Piutang Belum Tertagih</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-[#B45309]">
                {formatRupiah(executive.totalReceivables)}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">
                {poStats.belumDp + poStats.dpMasuk} PO menunggu pelunasan
              </div>
            </div>
          </div>

          <div className="card-modern flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1C30A3]">
                <Boxes className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('inventory')}
                className="text-xs font-semibold text-[#1C30A3] hover:underline"
              >
                Cek Rak →
              </button>
            </div>
            <div className="mt-4">
              <div className="text-xs font-medium text-[#64748B]">Rupiah Mengendap di Gudang</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-[#1C30A3]">
                {formatRupiah(executive.totalInventoryValue)}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">
                Total {executive.totalInventoryItems} jenis item stok bahan
              </div>
            </div>
          </div>

          <div className="card-modern flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#B91C1C]">
                <Receipt className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('expenses')}
                className="text-xs font-semibold text-[#1C30A3] hover:underline"
              >
                Detail →
              </button>
            </div>
            <div className="mt-4">
              <div className="text-xs font-medium text-[#64748B]">Pengeluaran Bulan Ini</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-[#B91C1C]">
                {formatRupiah(executive.monthlyExpenseTotal)}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">3 pos biaya operasional</div>
            </div>
          </div>

          <div className="card-modern flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E]">
                <Landmark className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('incomes')}
                className="text-xs font-semibold text-[#0F766E] hover:underline"
              >
                + Catat Masuk →
              </button>
            </div>
            <div className="mt-4">
              <div className="text-xs font-medium text-[#64748B]">Uang Masuk (PO &amp; Manual)</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-[#0F766E]">
                {formatRupiah(executive.monthlyIncomeTotal)}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">{poStats.lunas} PO sudah lunas</div>
            </div>
          </div>
        </div>
      </div>

      {/* Expense Chart + Low Stock & PO Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card-modern p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#0E1A5C]">
                Proporsi Pengeluaran Bulan Berjalan
              </h3>
              <p className="text-xs text-[#64748B]">
                Perbandingan 3 pos biaya utama agar kas workshop tidak bocor
              </p>
            </div>
            <span className="rounded-full bg-[#EEF2FF] px-3 py-1 font-mono text-[11px] font-semibold text-[#1C30A3]">
              3 KATEGORI
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseBreakdown} margin={{ top: 10, right: 16, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fill: '#0E1A5C', fontSize: 12, fontWeight: 500 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${Math.round(v / 1000000)}jt`}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [formatRupiah(value), 'Total']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" fill="#1C30A3" radius={[8, 8, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="card-modern p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0E1A5C]">Ringkasan Status PO</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-semibold text-[#1C30A3] hover:underline"
              >
                Kelola PO →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-[#FEF2F2] p-3">
                <div className="font-mono-num text-xl font-bold text-[#B91C1C]">{poStats.belumDp}</div>
                <div className="mt-0.5 font-mono text-[10px] font-bold text-[#B91C1C]">BELUM DP</div>
              </div>
              <div className="rounded-2xl bg-[#FEF3C7] p-3">
                <div className="font-mono-num text-xl font-bold text-[#B45309]">{poStats.dpMasuk}</div>
                <div className="mt-0.5 font-mono text-[10px] font-bold text-[#B45309]">DP MASUK</div>
              </div>
              <div className="rounded-2xl bg-[#CCFBF1] p-3">
                <div className="font-mono-num text-xl font-bold text-[#0F766E]">{poStats.lunas}</div>
                <div className="mt-0.5 font-mono text-[10px] font-bold text-[#0F766E]">LUNAS</div>
              </div>
            </div>
          </div>

          <div className="card-modern p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#B91C1C]" />
                <h3 className="font-display text-base font-bold text-[#0E1A5C]">
                  Alert Stok Menipis ({lowStockItems.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('inventory')}
                className="text-xs font-semibold text-[#1C30A3] hover:underline"
              >
                Gudang →
              </button>
            </div>
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-[#0F766E]">Semua stok bahan aman di atas batas minimum.</p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {lowStockItems.slice(0, 4).map((item) => (
                  <li key={item.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div className="pr-2">
                      <div className="font-semibold text-[#0E1A5C]">{item.name}</div>
                      <div className="font-mono text-[11px] text-[#64748B]">
                        Min: {item.min_stock} {item.unit}
                      </div>
                    </div>
                    <span className="font-mono-num shrink-0 rounded-full bg-[#FEF2F2] px-2.5 py-1 font-bold text-[#B91C1C]">
                      Sisa {item.stock} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions (Finora-style clean list) */}
      <div className="card-modern p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#0E1A5C]">
            Mutasi Kas Terbaru (Masuk &amp; Keluar)
          </h3>
          <span className="rounded-full bg-[#F3F6FC] px-3 py-1 font-mono text-[11px] text-[#64748B]">
            8 TRANSAKSI TERAKHIR
          </span>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {recentTransactions.map((tx, idx) => (
            <div
              key={`${tx.direction}-${tx.id}-${idx}`}
              className="flex items-center justify-between gap-4 py-3"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    tx.direction === 'IN'
                      ? 'bg-[#CCFBF1] text-[#0F766E]'
                      : 'bg-[#FEF2F2] text-[#B91C1C]'
                  }`}
                >
                  {tx.direction === 'IN' ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#0E1A5C]">{tx.title}</div>
                  <div className="text-xs text-[#64748B]">
                    {tx.category} • {formatDate(tx.date)}
                  </div>
                </div>
              </div>

              <div
                className={`font-mono-num whitespace-nowrap text-sm font-bold ${
                  tx.direction === 'IN' ? 'text-[#0F766E]' : 'text-[#B91C1C]'
                }`}
              >
                {tx.direction === 'IN' ? '+' : '-'}
                {formatRupiah(tx.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
