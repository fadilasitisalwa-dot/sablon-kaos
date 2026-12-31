import { useEffect, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../../api/client';
import { formatDate, formatRupiah } from '../../utils/format';

const PERIOD_OPTIONS = [
  { value: 1, label: 'Per 1 Bulan' },
  { value: 2, label: 'Per 2 Bulan' },
  { value: 3, label: 'Per 3 Bulan (Triwulan)' },
  { value: 4, label: 'Per 4 Bulan' },
  { value: 5, label: 'Per 5 Bulan' },
  { value: 6, label: 'Per 6 Bulan (Semester)' },
  { value: 7, label: 'Per 7 Bulan' },
  { value: 8, label: 'Per 8 Bulan' },
  { value: 9, label: 'Per 9 Bulan' },
  { value: 10, label: 'Per 10 Bulan' },
  { value: 11, label: 'Per 11 Bulan' },
  { value: 12, label: 'Per 12 Bulan (1 Tahun)' },
];

function formatMonthLabel(ym) {
  if (!ym) return '-';
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

export default function ReportsTab() {
  const [months, setMonths] = useState(1);
  const [endMonth, setEndMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchReport() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/financial', {
        params: { months, endMonth },
      });
      setReport(res.data);
    } catch {
      setError('Gagal memuat laporan keuangan');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReport();
  }, [months, endMonth]);

  function handlePrint() {
    window.print();
  }

  function handleDownloadPdf() {
    if (!report) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const periodLabel =
      PERIOD_OPTIONS.find((p) => p.value === Number(months))?.label || `${months} Bulan`;

    // Header
    doc.setFillColor(28, 48, 163);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('rumahsablon.2012 — LAPORAN KEUANGAN', 14, 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      'Sablon Manual Bandung • Jl. Cipta Karya 2 No. 11 RT 01 RW 04, Mekar Jaya, Rancasari, Bandung',
      14,
      19
    );
    doc.text(
      `Periode: ${periodLabel} (${formatDate(report.period.startDate)} s/d ${formatDate(
        report.period.endDate
      )})`,
      14,
      24
    );

    let y = 36;
    doc.setTextColor(14, 26, 92);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('1. Ringkasan Keuangan Periode', 14, y);

    autoTable(doc, {
      startY: y + 3,
      head: [['Keterangan', 'Nominal']],
      body: [
        ['Total Pemasukan (DP & Pelunasan PO)', formatRupiah(report.summary.totalIncome)],
        ['Total Pengeluaran Operasional', formatRupiah(report.summary.totalExpense)],
        ['Surplus / Defisit Arus Kas Periode', formatRupiah(report.summary.netCashflow)],
        ['Saldo Kas Tunai & Bank Saat Ini', formatRupiah(report.summary.totalCashBalance)],
        ['Total Piutang Belum Tertagih', formatRupiah(report.summary.totalReceivables)],
        ['Nilai Aset Stok Gudang Mengendap', formatRupiah(report.summary.totalInventoryValue)],
      ],
      theme: 'grid',
      headStyles: { fillColor: [28, 48, 163] },
      styles: { fontSize: 9 },
      columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    });

    y = doc.lastAutoTable.finalY + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Rekapitulasi Per Bulan', 14, y);

    autoTable(doc, {
      startY: y + 3,
      head: [['Bulan', 'Pemasukan', 'Pengeluaran', 'Selisih Bersih']],
      body: report.monthlyBreakdown.map((m) => [
        formatMonthLabel(m.month),
        formatRupiah(m.income),
        formatRupiah(m.expense),
        formatRupiah(m.net),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [14, 26, 92] },
      styles: { fontSize: 9 },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right', fontStyle: 'bold' },
      },
    });

    y = doc.lastAutoTable.finalY + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. Rincian Pengeluaran Per Kategori', 14, y);

    autoTable(doc, {
      startY: y + 3,
      head: [['Kategori Pengeluaran', 'Total Nominal']],
      body:
        report.expenseByCategory.length > 0
          ? report.expenseByCategory.map((c) => [c.category, formatRupiah(c.total)])
          : [['Tidak ada pengeluaran pada periode ini', 'Rp 0']],
      theme: 'grid',
      headStyles: { fillColor: [28, 48, 163] },
      styles: { fontSize: 9 },
      columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    });

    if (report.payments.length > 0) {
      y = doc.lastAutoTable.finalY + 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('4. Daftar Pemasukan (Pembayaran PO)', 14, y);

      autoTable(doc, {
        startY: y + 3,
        head: [['Tanggal', 'Kode PO', 'Klien', 'Jenis', 'Nominal']],
        body: report.payments.map((p) => [
          formatDate(p.payment_date),
          p.po_code,
          p.client_name,
          p.payment_type,
          formatRupiah(p.amount),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [15, 118, 110] },
        styles: { fontSize: 8 },
        columnStyles: { 4: { halign: 'right', fontStyle: 'bold' } },
      });
    }

    if (report.expenses.length > 0) {
      y = doc.lastAutoTable.finalY + 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('5. Daftar Pengeluaran Operasional', 14, y);

      autoTable(doc, {
        startY: y + 3,
        head: [['Tanggal', 'Keterangan', 'Kategori', 'Sumber Kas', 'Nominal']],
        body: report.expenses.map((e) => [
          formatDate(e.expense_date),
          e.title,
          e.category,
          e.account_name,
          formatRupiah(e.amount),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [185, 28, 28] },
        styles: { fontSize: 8 },
        columnStyles: { 4: { halign: 'right', fontStyle: 'bold' } },
      });
    }

    const fileName = `Laporan-Keuangan-rumahsablon2012-${months}Bulan-${endMonth}.pdf`;
    doc.save(fileName);
  }

  return (
    <div className="space-y-6">
      {/* Control Bar (Hidden when printing) */}
      <div className="card-modern no-print flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1C30A3]">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0E1A5C]">
              Laporan Keuangan Periodik (1–12 Bulan)
            </h2>
            <p className="text-xs text-[#64748B]">
              Pilih rentang per bulan hingga 1 tahun, lalu cetak atau unduh sebagai file PDF
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="input-modern w-auto font-semibold text-[#0E1A5C]"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="month"
            value={endMonth}
            onChange={(e) => setEndMonth(e.target.value)}
            className="input-modern w-auto font-mono"
            title="Sampai dengan bulan"
          />

          <button
            type="button"
            onClick={handlePrint}
            disabled={!report}
            className="btn-secondary"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!report}
            className="btn-primary"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="no-print rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading || !report ? (
        <div className="card-modern p-12 text-center font-mono text-sm text-[#64748B]">
          Menyusun laporan keuangan...
        </div>
      ) : (
        /* Printable Report Sheet */
        <div id="printable-report" className="card-modern space-y-8 p-6 sm:p-8">
          {/* Official Letterhead */}
          <div className="flex flex-col justify-between gap-4 border-b-2 border-[#1C30A3] pb-5 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo-rumahsablon.jpg"
                  alt="Logo rumahsablon.2012"
                  className="h-9 w-9 rounded-xl object-contain bg-[#1a1818]"
                />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0E1A5C]">
                    rumahsablon.2012 — Sablon Manual Bandung
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Jl. Cipta Karya 2 No. 11, RT 01 RW 04, Mekar Jaya, Rancasari, Bandung
                  </p>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#1C30A3]">
                LAPORAN KEUANGAN •{' '}
                {PERIOD_OPTIONS.find((p) => p.value === report.period.months)?.label}
              </div>
              <div className="font-mono-num mt-0.5 text-xs text-[#475569]">
                Periode: {formatDate(report.period.startDate)} s/d{' '}
                {formatDate(report.period.endDate)}
              </div>
            </div>
          </div>

          {/* 4 Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#64748B]">Total Pemasukan</div>
              <div className="font-mono-num mt-1 text-xl font-bold text-[#0F766E]">
                {formatRupiah(report.summary.totalIncome)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#64748B]">Total Pengeluaran</div>
              <div className="font-mono-num mt-1 text-xl font-bold text-[#B91C1C]">
                {formatRupiah(report.summary.totalExpense)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#64748B]">Surplus / Defisit Bersih</div>
              <div
                className={`font-mono-num mt-1 text-xl font-bold ${
                  report.summary.netCashflow >= 0 ? 'text-[#1C30A3]' : 'text-[#B91C1C]'
                }`}
              >
                {report.summary.netCashflow >= 0 ? '+' : ''}
                {formatRupiah(report.summary.netCashflow)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-xs font-medium text-[#64748B]">Saldo Kas Saat Ini</div>
              <div className="font-mono-num mt-1 text-xl font-bold text-[#0E1A5C]">
                {formatRupiah(report.summary.totalCashBalance)}
              </div>
            </div>
          </div>

          {/* Monthly Breakdown & Expense by Category */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h4 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-[#0E1A5C]">
                Rekapitulasi Per Bulan
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase text-[#64748B]">
                      <th className="px-3.5 py-2.5">Bulan</th>
                      <th className="px-3.5 py-2.5 text-right">Pemasukan</th>
                      <th className="px-3.5 py-2.5 text-right">Pengeluaran</th>
                      <th className="px-3.5 py-2.5 text-right">Selisih Bersih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {report.monthlyBreakdown.map((m) => (
                      <tr key={m.month}>
                        <td className="px-3.5 py-2.5 font-medium text-[#0E1A5C]">
                          {formatMonthLabel(m.month)}
                        </td>
                        <td className="font-mono-num px-3.5 py-2.5 text-right text-[#0F766E]">
                          {formatRupiah(m.income)}
                        </td>
                        <td className="font-mono-num px-3.5 py-2.5 text-right text-[#B91C1C]">
                          {formatRupiah(m.expense)}
                        </td>
                        <td
                          className={`font-mono-num px-3.5 py-2.5 text-right font-bold ${
                            m.net >= 0 ? 'text-[#1C30A3]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatRupiah(m.net)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5">
              <h4 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-[#0E1A5C]">
                Pengeluaran Per Kategori
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase text-[#64748B]">
                      <th className="px-3.5 py-2.5">Kategori</th>
                      <th className="px-3.5 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {report.expenseByCategory.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="px-3.5 py-4 text-center text-xs text-[#64748B]">
                          Tidak ada pengeluaran pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      report.expenseByCategory.map((c) => (
                        <tr key={c.category}>
                          <td className="px-3.5 py-2.5 font-medium text-[#0E1A5C]">
                            {c.category}
                          </td>
                          <td className="font-mono-num px-3.5 py-2.5 text-right font-bold text-[#B91C1C]">
                            {formatRupiah(c.total)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Detailed Payments & Expenses */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h4 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-[#0F766E]">
                Rincian Pemasukan ({report.payments.length})
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-semibold uppercase text-[#64748B]">
                      <th className="px-3 py-2">Tanggal</th>
                      <th className="px-3 py-2">PO / Klien</th>
                      <th className="px-3 py-2 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {report.payments.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-3 py-4 text-center text-[#64748B]">
                          Belum ada pemasukan pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      report.payments.map((p) => (
                        <tr key={`${p.source || 'PO'}-${p.id}`}>
                          <td className="font-mono-num whitespace-nowrap px-3 py-2 text-[#64748B]">
                            {formatDate(p.payment_date)}
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-mono font-bold text-[#1C30A3]">{p.po_code}</span>{' '}
                            — {p.client_name}
                          </td>
                          <td className="font-mono-num whitespace-nowrap px-3 py-2 text-right font-bold text-[#0F766E]">
                            +{formatRupiah(p.amount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-[#B91C1C]">
                Rincian Pengeluaran ({report.expenses.length})
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-semibold uppercase text-[#64748B]">
                      <th className="px-3 py-2">Tanggal</th>
                      <th className="px-3 py-2">Keterangan &amp; Kategori</th>
                      <th className="px-3 py-2 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {report.expenses.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-3 py-4 text-center text-[#64748B]">
                          Belum ada pengeluaran pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      report.expenses.map((e) => (
                        <tr key={e.id}>
                          <td className="font-mono-num whitespace-nowrap px-3 py-2 text-[#64748B]">
                            {formatDate(e.expense_date)}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium text-[#0E1A5C]">{e.title}</div>
                            <div className="text-[10px] text-[#64748B]">{e.category}</div>
                          </td>
                          <td className="font-mono-num whitespace-nowrap px-3 py-2 text-right font-bold text-[#B91C1C]">
                            -{formatRupiah(e.amount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
