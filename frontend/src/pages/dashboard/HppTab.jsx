import { useEffect, useMemo, useState } from 'react';
import { Calculator, Save, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { formatRupiah } from '../../utils/format';

const STATUS_STYLE = {
  UNTUNG: 'bg-[#CCFBF1] text-[#0F766E]',
  TIPIS: 'bg-[#FEF3C7] text-[#B45309]',
  BONCOS: 'bg-[#FEF2F2] text-[#B91C1C]',
};

export default function HppTab() {
  const [batches, setBatches] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    batch_name: 'Orderan Komunitas Baru',
    po_code: 'RS-2012-001',
    qty: 100,
    blank_cost_per_pcs: 36000,
    ink_screen_cost_per_pcs: 8000,
    labor_cost_per_pcs: 11000,
    packaging_cost_per_pcs: 2500,
    selling_price_per_pcs: 82000,
  });

  function computeNextPoCode(batchList, poList = []) {
    const combined = [...batchList, ...poList];
    let maxSeq = combined.length;
    for (const item of combined) {
      const match = String(item.po_code || '').match(/RS-2012-(\d+)/i);
      if (match) {
        const n = Number(match[1]);
        if (n > maxSeq) maxSeq = n;
      }
    }
    return `RS-2012-${String(maxSeq + 1).padStart(3, '0')}`;
  }

  async function fetchBatches() {
    try {
      const [hppRes, poRes] = await Promise.all([api.get('/hpp'), api.get('/pos')]);
      setBatches(hppRes.data);
      const nextCode = computeNextPoCode(hppRes.data, poRes.data);
      setForm((prev) => ({ ...prev, po_code: nextCode }));
    } catch {
      setError('Gagal memuat riwayat batch HPP');
    }
  }

  useEffect(() => {
    fetchBatches();
  }, []);

  const calc = useMemo(() => {
    const qty = Math.max(1, Number(form.qty) || 0);
    const blank = Number(form.blank_cost_per_pcs) || 0;
    const ink = Number(form.ink_screen_cost_per_pcs) || 0;
    const labor = Number(form.labor_cost_per_pcs) || 0;
    const pack = Number(form.packaging_cost_per_pcs) || 0;
    const sell = Number(form.selling_price_per_pcs) || 0;

    const hppPerPcs = blank + ink + labor + pack;
    const totalCost = hppPerPcs * qty;
    const totalRevenue = sell * qty;
    const netProfit = totalRevenue - totalCost;
    const marginPercent =
      totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(2)) : 0;

    let statusLabel = 'UNTUNG';
    if (netProfit < 0) statusLabel = 'BONCOS';
    else if (marginPercent < 15) statusLabel = 'TIPIS';

    return {
      hppPerPcs,
      totalCost,
      totalRevenue,
      netProfit,
      marginPercent,
      statusLabel,
    };
  }, [form]);

  async function handleSaveBatch(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/hpp', {
        ...form,
        qty: Number(form.qty),
        blank_cost_per_pcs: Number(form.blank_cost_per_pcs),
        ink_screen_cost_per_pcs: Number(form.ink_screen_cost_per_pcs),
        labor_cost_per_pcs: Number(form.labor_cost_per_pcs),
        packaging_cost_per_pcs: Number(form.packaging_cost_per_pcs),
        selling_price_per_pcs: Number(form.selling_price_per_pcs),
      });
      await fetchBatches();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menyimpan kalkulasi batch');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/hpp/${id}`);
      await fetchBatches();
    } catch {
      setError('Gagal menghapus riwayat batch');
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleSaveBatch} className="card-modern p-6 lg:col-span-7">
          <div className="mb-5 flex items-center gap-3 border-b border-[#E2E8F0] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1C30A3]">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0E1A5C]">
                Kalkulator HPP &amp; Margin Batch Kaos
              </h2>
              <p className="text-xs text-[#64748B]">
                Hitung modal per pcs sebelum deal harga dengan klien
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                  Nama Batch / Orderan
                </label>
                <input
                  required
                  value={form.batch_name}
                  onChange={(e) => setForm({ ...form, batch_name: e.target.value })}
                  className="input-modern"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                  Kode PO <span className="font-normal text-[#64748B]">(Otomatis)</span>
                </label>
                <input
                  readOnly
                  value={form.po_code}
                  className="input-modern cursor-not-allowed bg-[#F1F5F9] font-mono font-bold text-[#1C30A3]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                  Jumlah Kaos (pcs)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.qty}
                  onChange={(e) => setForm({ ...form, qty: e.target.value })}
                  className="input-modern font-mono-num"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                  Kaos Polos / pcs (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.blank_cost_per_pcs}
                  onChange={(e) => setForm({ ...form, blank_cost_per_pcs: e.target.value })}
                  className="input-modern font-mono-num"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                  Tinta &amp; Screen / pcs (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.ink_screen_cost_per_pcs}
                  onChange={(e) => setForm({ ...form, ink_screen_cost_per_pcs: e.target.value })}
                  className="input-modern font-mono-num"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                  Upah Borongan / pcs (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.labor_cost_per_pcs}
                  onChange={(e) => setForm({ ...form, labor_cost_per_pcs: e.target.value })}
                  className="input-modern font-mono-num"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                  Plastik &amp; Packing / pcs (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.packaging_cost_per_pcs}
                  onChange={(e) => setForm({ ...form, packaging_cost_per_pcs: e.target.value })}
                  className="input-modern font-mono-num"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1C30A3]">
                  Harga Jual / pcs (Rp)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.selling_price_per_pcs}
                  onChange={(e) => setForm({ ...form, selling_price_per_pcs: e.target.value })}
                  className="input-modern font-mono-num border-[#1C30A3] font-bold"
                />
              </div>
            </div>

            <div className="pt-2">
              <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
                <Save className="h-4 w-4" />
                {saving ? 'Menyimpan...' : 'Simpan ke Riwayat Batch'}
              </button>
            </div>
          </div>
        </form>

        {/* Live Result Panel */}
        <div className="card-modern flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E1A5C]">
                ANALISIS PROFIT BATCH
              </span>
              <span
                className={`rounded-full px-3.5 py-1 font-mono text-xs font-bold ${
                  STATUS_STYLE[calc.statusLabel]
                }`}
              >
                {calc.statusLabel}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F3F6FC] p-4">
                <div className="text-[11px] font-medium text-[#64748B]">Total HPP / Kaos</div>
                <div className="font-mono-num mt-1 text-lg font-bold text-[#0E1A5C]">
                  {formatRupiah(calc.hppPerPcs)}
                </div>
              </div>
              <div className="rounded-2xl bg-[#F3F6FC] p-4">
                <div className="text-[11px] font-medium text-[#64748B]">Margin Bersih</div>
                <div
                  className={`font-mono-num mt-1 text-lg font-bold ${
                    calc.netProfit < 0
                      ? 'text-[#B91C1C]'
                      : calc.marginPercent < 15
                      ? 'text-[#B45309]'
                      : 'text-[#0F766E]'
                  }`}
                >
                  {calc.marginPercent}%
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-dashed border-[#E2E8F0] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Total Modal Batch ({form.qty} pcs)</span>
                <span className="font-mono-num font-semibold text-[#0E1A5C]">
                  {formatRupiah(calc.totalCost)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Total Omzet Penjualan</span>
                <span className="font-mono-num font-semibold text-[#0E1A5C]">
                  {formatRupiah(calc.totalRevenue)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2.5 text-base font-bold">
                <span className="text-[#0E1A5C]">Laba / Rugi Bersih</span>
                <span
                  className={`font-mono-num ${
                    calc.netProfit < 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                  }`}
                >
                  {calc.netProfit >= 0 ? '+' : ''}
                  {formatRupiah(calc.netProfit)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-[#EEF2FF] p-3.5 text-xs text-[#475569]">
            Patokan workshop: Margin &lt; 15% ditandai <strong className="text-[#B45309]">TIPIS</strong>,
            rugi ditandai <strong className="text-[#B91C1C]">BONCOS</strong>, dan ≥ 15%{' '}
            <strong className="text-[#0F766E]">UNTUNG</strong>.
          </div>
        </div>
      </div>

      <div className="card-modern overflow-hidden">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
          <h3 className="font-display text-base font-bold text-[#0E1A5C]">
            Riwayat Perbandingan Batch Produksi
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3.5">Batch / Kode PO</th>
                <th className="px-4 py-3.5 text-right">Qty</th>
                <th className="px-4 py-3.5 text-right">HPP / pcs</th>
                <th className="px-4 py-3.5 text-right">Jual / pcs</th>
                <th className="px-4 py-3.5 text-right">Laba Bersih</th>
                <th className="px-4 py-3.5 text-right">Margin</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-[#F3F6FC]/60">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-[#0E1A5C]">{b.batch_name}</div>
                    {b.po_code && (
                      <div className="font-mono text-[11px] text-[#1C30A3]">{b.po_code}</div>
                    )}
                  </td>
                  <td className="font-mono-num px-4 py-3.5 text-right">{b.qty}</td>
                  <td className="font-mono-num px-4 py-3.5 text-right">
                    {formatRupiah(b.hpp_per_pcs)}
                  </td>
                  <td className="font-mono-num px-4 py-3.5 text-right">
                    {formatRupiah(b.selling_price_per_pcs)}
                  </td>
                  <td
                    className={`font-mono-num px-4 py-3.5 text-right font-bold ${
                      b.net_profit < 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'
                    }`}
                  >
                    {formatRupiah(b.net_profit)}
                  </td>
                  <td className="font-mono-num px-4 py-3.5 text-right font-semibold">
                    {b.margin_percent}%
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
                        STATUS_STYLE[b.status_label] || ''
                      }`}
                    >
                      {b.status_label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#B91C1C] hover:border-[#B91C1C]"
                      title="Hapus riwayat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
