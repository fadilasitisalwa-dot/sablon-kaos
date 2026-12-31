import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, Plus, Trash2, Wallet } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../../api/client';
import Modal from '../../components/Modal';
import { formatDate, formatRupiah, todayISO } from '../../utils/format';

const DEFAULT_CATEGORIES = [
  'Penjualan Langsung',
  'Jasa Desain',
  'Modal / Suntikan Kas',
  'Pemasukan Lainnya',
];
const COLOR_PALETTE = ['#0F766E', '#10B981', '#1C30A3', '#06B6D4', '#F59E0B', '#8B5CF6', '#EC4899'];

function getCategoryColor(category, allCategories) {
  const idx = allCategories.indexOf(category);
  return COLOR_PALETTE[(idx >= 0 ? idx : 0) % COLOR_PALETTE.length];
}

export default function IncomesTab({ cashAccounts, onDataChanged }) {
  const [incomes, setIncomes] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: 'Penjualan Langsung',
    amount: '',
    account_id: '',
    income_date: todayISO(),
    notes: '',
  });

  async function fetchCategories() {
    try {
      const res = await api.get('/incomes/categories');
      const savedLocal = (() => {
        try {
          return JSON.parse(localStorage.getItem('rs2012_custom_income_categories') || '[]');
        } catch {
          return [];
        }
      })();
      setCategories(Array.from(new Set([...DEFAULT_CATEGORIES, ...res.data, ...savedLocal])));
    } catch {
      // fallback to defaults
    }
  }

  async function fetchIncomes() {
    setLoading(true);
    try {
      const res = await api.get('/incomes', {
        params: { category: categoryFilter },
      });
      setIncomes(res.data);
    } catch {
      setError('Gagal memuat catatan pemasukan manual');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchIncomes();
  }, [categoryFilter]);

  useEffect(() => {
    if (cashAccounts?.length && !form.account_id) {
      setForm((prev) => ({ ...prev, account_id: String(cashAccounts[0].id) }));
    }
  }, [cashAccounts]);

  function addCustomCategory(name) {
    const clean = name.trim();
    if (!clean) return null;
    const updated = Array.from(new Set([...categories, clean]));
    setCategories(updated);
    try {
      const savedLocal = JSON.parse(
        localStorage.getItem('rs2012_custom_income_categories') || '[]'
      );
      localStorage.setItem(
        'rs2012_custom_income_categories',
        JSON.stringify(Array.from(new Set([...savedLocal, clean])))
      );
    } catch {
      // ignore storage error
    }
    return clean;
  }

  function handleAddCategorySubmit(e) {
    e.preventDefault();
    const added = addCustomCategory(newCategoryName);
    if (added) {
      setCategoryFilter(added);
      setNewCategoryName('');
      setCatModalOpen(false);
    }
  }

  const currentMonth = new Date().toISOString().slice(0, 7);

  const monthlySummary = useMemo(() => {
    const monthRows = incomes.filter((i) => i.income_date?.startsWith(currentMonth));
    const totals = categories.map((cat) => ({
      name: cat,
      value: monthRows.filter((r) => r.category === cat).reduce((s, r) => s + r.amount, 0),
    }));
    const grandTotal = totals.reduce((s, t) => s + t.value, 0);
    return { totals, grandTotal };
  }, [incomes, categories, currentMonth]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      const finalCategory = customCategoryMode
        ? addCustomCategory(customCategoryInput) || 'Pemasukan Lainnya'
        : form.category;

      await api.post('/incomes', {
        ...form,
        category: finalCategory,
        amount: Number(form.amount),
        account_id: Number(form.account_id),
      });
      setModalOpen(false);
      setCustomCategoryMode(false);
      setCustomCategoryInput('');
      setForm((prev) => ({
        ...prev,
        title: '',
        category: finalCategory,
        amount: '',
        notes: '',
      }));
      fetchCategories();
      fetchIncomes();
      onDataChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menyimpan pemasukan manual');
    }
  }

  async function handleDelete(item) {
    if (
      !window.confirm(
        `Hapus pemasukan "${item.title}"? Saldo ${item.account_name} akan dikurangi ${formatRupiah(item.amount)}.`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/incomes/${item.id}`);
      fetchIncomes();
      onDataChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menghapus pemasukan');
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0E1A5C]">
            Pemasukan Manual &amp; Arus Masuk
          </h2>
          <p className="text-xs text-[#64748B]">
            Catat pemasukan di luar PO (penjualan langsung, jasa desain, suntikan modal) — otomatis
            menambah saldo kas &amp; masuk ke laporan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="btn-secondary"
          >
            <Plus className="h-4 w-4" />
            Kategori Baru
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Catat Pemasukan
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-semibold text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Monthly Summary + Donut Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="card-modern flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Pemasukan Manual Bulan Ini
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0F766E]">
                <ArrowDownLeft className="h-3 w-3" />
                MANUAL
              </span>
            </div>
            <div className="font-mono-num mt-2 text-3xl font-bold text-[#0F766E]">
              {formatRupiah(monthlySummary.grandTotal)}
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              Di luar pembayaran DP/pelunasan Orderan PO
            </p>
          </div>

          <div className="mt-5 space-y-2 border-t border-[#E2E8F0] pt-4">
            {monthlySummary.totals.map((t) => (
              <div key={t.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: getCategoryColor(t.name, categories) }}
                  />
                  <span className="font-medium text-[#0E1A5C]">{t.name}</span>
                </div>
                <span className="font-mono-num font-bold text-[#0F766E]">
                  {formatRupiah(t.value)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-modern p-5 lg:col-span-7">
          <h3 className="font-display text-sm font-bold text-[#0E1A5C]">
            Proporsi Pemasukan Manual Bulan Ini
          </h3>
          {monthlySummary.grandTotal === 0 ? (
            <div className="flex h-52 items-center justify-center text-xs text-[#64748B]">
              Belum ada pemasukan manual pada bulan ini.
            </div>
          ) : (
            <div className="mt-2 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={monthlySummary.totals.filter((t) => t.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {monthlySummary.totals
                      .filter((t) => t.value > 0)
                      .map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={getCategoryColor(entry.name, categories)}
                        />
                      ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatRupiah(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            categoryFilter === 'ALL'
              ? 'bg-[#1C30A3] text-white shadow-sm'
              : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#1C30A3]'
          }`}
        >
          Semua Kategori
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              categoryFilter === cat
                ? 'bg-[#1C30A3] text-white shadow-sm'
                : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#1C30A3]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card-modern overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Keterangan</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Masuk ke Kas</th>
                <th className="px-4 py-3 text-right">Nominal</th>
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    Memuat data pemasukan manual...
                  </td>
                </tr>
              ) : incomes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    Belum ada catatan pemasukan manual. Klik &ldquo;Catat Pemasukan&rdquo; untuk
                    menambah.
                  </td>
                </tr>
              ) : (
                incomes.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="font-mono-num whitespace-nowrap px-4 py-3 text-[#475569]">
                      {formatDate(item.income_date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0E1A5C]">{item.title}</div>
                      {item.notes && <div className="text-[11px] text-[#64748B]">{item.notes}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1C30A3]">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{item.account_name}</td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3 text-right font-bold text-[#0F766E]">
                      +{formatRupiah(item.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        title="Hapus catatan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Catat Pemasukan Manual */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Pemasukan Manual"
        subtitle="Pemasukan akan langsung menambah saldo akun kas yang dipilih."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Keterangan Pemasukan
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-modern"
              placeholder="Misal: Penjualan Kaos Polos Sisa / Jasa Desain Logo"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#0E1A5C]">Kategori</label>
                <button
                  type="button"
                  onClick={() => setCustomCategoryMode(!customCategoryMode)}
                  className="text-[11px] font-semibold text-[#1C30A3] hover:underline"
                >
                  {customCategoryMode ? 'Pilih dari daftar' : '+ Kategori baru'}
                </button>
              </div>
              {customCategoryMode ? (
                <input
                  required
                  value={customCategoryInput}
                  onChange={(e) => setCustomCategoryInput(e.target.value)}
                  className="input-modern"
                  placeholder="Ketik kategori baru..."
                />
              ) : (
                <select
                  value={form.category}
                  onChange={(e) => {
                    if (e.target.value === '__CUSTOM__') {
                      setCustomCategoryMode(true);
                    } else {
                      setForm({ ...form, category: e.target.value });
                    }
                  }}
                  className="input-modern"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__CUSTOM__">+ Tambah Kategori Baru...</option>
                </select>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Masuk ke Akun Kas
              </label>
              <select
                value={form.account_id}
                onChange={(e) => setForm({ ...form, account_id: e.target.value })}
                className="input-modern"
              >
                {cashAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({formatRupiah(acc.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Tanggal</label>
              <input
                type="date"
                required
                value={form.income_date}
                onChange={(e) => setForm({ ...form, income_date: e.target.value })}
                className="input-modern font-mono"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Catatan Tambahan
            </label>
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-modern"
              placeholder="Sumber dana / nama pembeli (opsional)"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary">
              <Wallet className="h-4 w-4" />
              Simpan Pemasukan
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah Kategori Pemasukan Baru */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Tambah Kategori Pemasukan"
        subtitle="Tambahkan kategori pemasukan baru sesuai kebutuhan workshop."
      >
        <form onSubmit={handleAddCategorySubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Nama Kategori Pemasukan
            </label>
            <input
              required
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="input-modern"
              placeholder="Misal: Penjualan Merchandise, Refund Supplier..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Simpan Kategori
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
