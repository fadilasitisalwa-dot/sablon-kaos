import { useEffect, useState } from 'react';
import { CreditCard, History, Plus, Search, Trash2 } from 'lucide-react';
import api from '../../api/client';
import Modal from '../../components/Modal';
import { formatDate, formatRupiah, todayISO } from '../../utils/format';

const STATUS_BADGE = {
  'BELUM DP': 'bg-[#FEF2F2] text-[#B91C1C]',
  'DP MASUK': 'bg-[#FEF3C7] text-[#B45309]',
  LUNAS: 'bg-[#CCFBF1] text-[#0F766E]',
};

export default function OrdersTab({ cashAccounts, onDataChanged }) {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [poForm, setPoForm] = useState({
    po_code: '',
    client_name: '',
    client_phone: '',
    item_summary: '',
    qty: 50,
    total_amount: 4000000,
    dp_paid: 0,
    account_id: '',
    due_date: todayISO(),
    notes: '',
  });

  const [payPo, setPayPo] = useState(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    payment_type: 'PELUNASAN',
    account_id: '',
    payment_date: todayISO(),
    notes: '',
  });

  const [historyPo, setHistoryPo] = useState(null);
  const [payments, setPayments] = useState([]);

  async function fetchOrders() {
    setLoading(true);
    try {
      const res = await api.get('/pos', {
        params: { status: statusFilter, search },
      });
      setOrders(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal memuat daftar PO');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, search]);

  useEffect(() => {
    if (cashAccounts?.length && !poForm.account_id) {
      setPoForm((prev) => ({ ...prev, account_id: String(cashAccounts[0].id) }));
      setPayForm((prev) => ({ ...prev, account_id: String(cashAccounts[0].id) }));
    }
  }, [cashAccounts]);

  function generateNextPoCode() {
    let maxSeq = orders.length;
    for (const o of orders) {
      const match = String(o.po_code).match(/RS-2012-(\d+)/i);
      if (match) {
        const n = Number(match[1]);
        if (n > maxSeq) maxSeq = n;
      }
    }
    return `RS-2012-${String(maxSeq + 1).padStart(3, '0')}`;
  }

  function openCreateModal() {
    setPoForm({
      po_code: generateNextPoCode(),
      client_name: '',
      client_phone: '',
      item_summary: '',
      qty: 50,
      total_amount: 4250000,
      dp_paid: 0,
      account_id: cashAccounts?.[0]?.id ? String(cashAccounts[0].id) : '',
      due_date: todayISO(),
      notes: '',
    });
    setCreateOpen(true);
  }

  async function handleCreatePo(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/pos', {
        ...poForm,
        qty: Number(poForm.qty),
        total_amount: Number(poForm.total_amount),
        dp_paid: Number(poForm.dp_paid || 0),
        account_id: poForm.account_id ? Number(poForm.account_id) : undefined,
      });
      setCreateOpen(false);
      await fetchOrders();
      onDataChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal membuat PO baru');
    }
  }

  function openPaymentModal(po) {
    setPayPo(po);
    setPayForm({
      amount: String(po.remaining_amount),
      payment_type: po.dp_paid === 0 ? 'DP' : 'PELUNASAN',
      account_id: cashAccounts?.[0]?.id ? String(cashAccounts[0].id) : '',
      payment_date: todayISO(),
      notes: '',
    });
  }

  async function handleAddPayment(e) {
    e.preventDefault();
    if (!payPo) return;
    setError('');
    try {
      await api.post(`/pos/${payPo.id}/payments`, {
        ...payForm,
        amount: Number(payForm.amount),
        account_id: Number(payForm.account_id),
      });
      setPayPo(null);
      await fetchOrders();
      onDataChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal mencatat pembayaran');
    }
  }

  async function openHistoryModal(po) {
    setHistoryPo(po);
    try {
      const res = await api.get(`/pos/${po.id}/payments`);
      setPayments(res.data);
    } catch {
      setPayments([]);
    }
  }

  async function handleDeletePo(po) {
    if (!window.confirm(`Hapus PO ${po.po_code} (${po.client_name})?`)) return;
    try {
      await api.delete(`/pos/${po.id}`);
      await fetchOrders();
      onDataChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menghapus PO');
    }
  }

  const totalPiutangFiltered = orders.reduce((sum, o) => sum + o.remaining_amount, 0);

  return (
    <div className="space-y-5">
      <div className="card-modern flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0E1A5C]">
            Tracking Uang Masuk &amp; Piutang Orderan (PO)
          </h2>
          <p className="text-xs text-[#64748B]">
            Sisa piutang tampil:{' '}
            <strong className="font-mono-num text-[#B45309]">
              {formatRupiah(totalPiutangFiltered)}
            </strong>
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Buat Orderan (PO)
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'BELUM DP', 'DP MASUK', 'LUNAS'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-4 py-1.5 font-mono text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#1C30A3] text-white shadow-sm'
                  : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#1C30A3] hover:text-[#1C30A3]'
              }`}
            >
              {st === 'ALL' ? 'SEMUA PO' : st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode PO atau nama klien..."
            className="input-modern pl-10"
          />
        </div>
      </div>

      <div className="card-modern overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3.5">Kode PO</th>
                <th className="px-4 py-3.5">Klien / Komunitas</th>
                <th className="px-4 py-3.5 text-right">Total Nilai</th>
                <th className="px-4 py-3.5 text-right">DP Masuk</th>
                <th className="px-4 py-3.5 text-right">Sisa Tagihan</th>
                <th className="px-4 py-3.5">Jatuh Tempo</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    Memuat data orderan...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    Tidak ada orderan yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                orders.map((po) => (
                  <tr key={po.id} className="hover:bg-[#F3F6FC]/60">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-[#1C30A3]">
                      {po.po_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#0E1A5C]">{po.client_name}</div>
                      <div className="text-xs text-[#64748B]">{po.item_summary}</div>
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-right font-semibold text-[#0E1A5C]">
                      {formatRupiah(po.total_amount)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-right text-[#0F766E]">
                      {formatRupiah(po.dp_paid)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#B45309]">
                      {formatRupiah(po.remaining_amount)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-xs text-[#64748B]">
                      {formatDate(po.due_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
                          STATUS_BADGE[po.status] || ''
                        }`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {po.status !== 'LUNAS' && (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(po)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1C30A3] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#243BBF]"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Bayar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openHistoryModal(po)}
                          title="Riwayat Pembayaran"
                          className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#475569] hover:border-[#1C30A3] hover:text-[#1C30A3]"
                        >
                          <History className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePo(po)}
                          title="Hapus PO"
                          className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#B91C1C] hover:border-[#B91C1C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Buat PO Baru */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Orderan Sablon (PO) Baru"
        subtitle="Jika ada DP awal, saldo kas tujuan akan otomatis bertambah."
      >
        <form onSubmit={handleCreatePo} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Kode PO <span className="font-normal text-[#64748B]">(Otomatis)</span>
              </label>
              <input
                readOnly
                value={poForm.po_code}
                className="input-modern cursor-not-allowed bg-[#F1F5F9] font-mono font-bold text-[#1C30A3]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Jatuh Tempo</label>
              <input
                type="date"
                required
                value={poForm.due_date}
                onChange={(e) => setPoForm({ ...poForm, due_date: e.target.value })}
                className="input-modern font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Nama Klien / Komunitas
              </label>
              <input
                required
                value={poForm.client_name}
                onChange={(e) => setPoForm({ ...poForm, client_name: e.target.value })}
                className="input-modern"
                placeholder="Contoh: Komunitas Lari Bandung"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">No. WhatsApp</label>
              <input
                value={poForm.client_phone}
                onChange={(e) => setPoForm({ ...poForm, client_phone: e.target.value })}
                className="input-modern font-mono"
                placeholder="0812-xxxx-xxxx"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Spesifikasi Bahan &amp; Sablon
            </label>
            <input
              required
              value={poForm.item_summary}
              onChange={(e) => setPoForm({ ...poForm, item_summary: e.target.value })}
              className="input-modern"
              placeholder="Combed 24s Biru - Plastisol 3 Warna"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Qty (pcs)</label>
              <input
                type="number"
                min="1"
                required
                value={poForm.qty}
                onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Total Nilai (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={poForm.total_amount}
                onChange={(e) => setPoForm({ ...poForm, total_amount: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                DP Awal (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={poForm.dp_paid}
                onChange={(e) => setPoForm({ ...poForm, dp_paid: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
          </div>

          {Number(poForm.dp_paid) > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Masuk ke Akun Kas
              </label>
              <select
                value={poForm.account_id}
                onChange={(e) => setPoForm({ ...poForm, account_id: e.target.value })}
                className="input-modern"
              >
                {cashAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({formatRupiah(acc.balance)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Simpan Orderan PO
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah Pembayaran / Pelunasan */}
      <Modal
        open={Boolean(payPo)}
        onClose={() => setPayPo(null)}
        title={`Input Pembayaran • ${payPo?.po_code || ''}`}
        subtitle={
          payPo
            ? `${payPo.client_name} — Sisa tagihan: ${formatRupiah(payPo.remaining_amount)}`
            : ''
        }
      >
        <form onSubmit={handleAddPayment} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Nominal Masuk (Rp)
              </label>
              <input
                type="number"
                min="1"
                max={payPo?.remaining_amount}
                required
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Jenis Pembayaran
              </label>
              <select
                value={payForm.payment_type}
                onChange={(e) => setPayForm({ ...payForm, payment_type: e.target.value })}
                className="input-modern"
              >
                <option value="DP">DP</option>
                <option value="CICILAN">CICILAN</option>
                <option value="PELUNASAN">PELUNASAN</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Akun Kas Tujuan
              </label>
              <select
                value={payForm.account_id}
                onChange={(e) => setPayForm({ ...payForm, account_id: e.target.value })}
                className="input-modern"
              >
                {cashAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Tanggal</label>
              <input
                type="date"
                required
                value={payForm.payment_date}
                onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
                className="input-modern font-mono"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Catatan</label>
            <input
              value={payForm.notes}
              onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
              className="input-modern"
              placeholder="Misal: Transfer Bank Digital a.n. Ketua Panitia"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPayPo(null)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Catat &amp; Update Kas
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Riwayat Pembayaran */}
      <Modal
        open={Boolean(historyPo)}
        onClose={() => setHistoryPo(null)}
        title={`Riwayat Pembayaran • ${historyPo?.po_code || ''}`}
        subtitle={historyPo?.client_name}
      >
        {payments.length === 0 ? (
          <p className="py-4 text-center text-sm text-[#64748B]">
            Belum ada pembayaran masuk untuk PO ini.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <div className="font-semibold text-[#0E1A5C]">
                    {p.payment_type} •{' '}
                    <span className="text-xs font-normal text-[#64748B]">{p.account_name}</span>
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {formatDate(p.payment_date)} {p.notes ? `— ${p.notes}` : ''}
                  </div>
                </div>
                <div className="font-mono-num font-bold text-[#0F766E]">
                  +{formatRupiah(p.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
