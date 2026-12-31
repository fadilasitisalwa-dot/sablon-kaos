import { useEffect, useMemo, useState } from 'react';
import { Plus, Receipt, Trash2 } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../../api/client';
import Modal from '../../components/Modal';
import { formatDate, formatRupiah, todayISO } from '../../utils/format';

const DEFAULT_CATEGORIES = ['Belanja Bahan', 'Gaji Borongan', 'Biaya Bulanan'];
const COLOR_PALETTE = ['#1C30A3', '#0E1A5C', '#10B981', '#F59E0B', '#06B6D4', '#8B5CF6', '#EC4899'];

function getCategoryColor(category, allCategories) {
  const idx = allCategories.indexOf(category);
  return COLOR_PALETTE[(idx >= 0 ? idx : 0) % COLOR_PALETTE.length];
}

export default function ExpensesTab({ cashAccounts, onDataChanged }) {
  const [expenses, setExpenses] = useState([]);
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
    category: 'Belanja Bahan',
    amount: '',
    account_id: '',
    expense_date: todayISO(),
    notes: '',
  });

  async function fetchCategories() {
    try {
      const res = await api.get('/expenses/categories');
      const savedLocal = (() => {
        try {
          return JSON.parse(localStorage.getItem('rs2012_custom_expense_categories') || '[]');
        } catch {
          return [];
        }
      })();
      setCategories(Array.from(new Set([...DEFAULT_CATEGORIES, ...res.data, ...savedLocal])));
    } catch {
      // fallback to defaults
    }
  }

  async function fetchExpenses() {
    setLoading(true);
    try {
      const res = await api.get('/expenses', {
        params: { category: categoryFilter },
      });
      setExpenses(res.data);
    } catch {
      setError('Gagal memuat catatan pengeluaran');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchExpenses();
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
        localStorage.getItem('rs2012_custom_expense_categories') || '[]'
      );
      localStorage.setItem(
        'rs2012_custom_expense_categories',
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
    const monthRows = expenses.filter((e) => e.expense_date?.startsWith(currentMonth));
    const totals = categories.map((cat) => ({
      name: cat,
      value: monthRows.filter((r) => r.category === cat).reduce((s, r) => s + r.amount, 0),
    }));
    const grandTotal = totals.reduce((s, t) => s + t.value, 0);
    return { totals, grandTotal };
  }, [expenses, categories, currentMonth]);

  async function handleCreateExpense(e) {
    e.preventDefault();
    setError('');

    let chosenCategory = form.category;
    if (customCategoryMode) {
      const added = addCustomCategory(customCategoryInput);
      if (!added) {
        setError('Nama kategori pengeluaran baru tidak boleh kosong');
        return;
      }
      chosenCategory = added;
    }

    try {
      await api.post('/expenses', {
        ...form,
        category: chosenCategory,
        amount: Number(form.amount),
        account_id: Number(form.account_id),
      });
      setModalOpen(false);
      setCustomCategoryMode(false);
      setCustomCategoryInput('');
      setForm({
        title: '',
        category: categories[0] || 'Belanja Bahan',
        amount: '',
        account_id: cashAccounts?.[0]?.id ? String(cashAccounts[0].id) : '',
        expense_date: todayISO(),
        notes: '',
      });
      await fetchCategories();
      await fetchExpenses();
      onDataChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal mencatat pengeluaran');
    }
  }

  async function handleDelete(exp) {
    if (!window.confirm(`Hapus pengeluaran "${exp.title}"? Saldo kas akan dikembalikan.`)) return;
    try {
      await api.delete(`/expenses/${exp.id}`);
      await fetchExpenses();
      onDataChanged?.();
    } catch {
      setError('Gagal menghapus pengeluaran');
    }
  }

  return (
    <div className="space-y-6">
      <div className="card-modern flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0E1A5C]">
            Pencatatan Uang Keluar (Cegah Bocor)
          </h2>
          <p className="text-xs text-[#64748B]">
            Pisahkan pos pengeluaran atau tambah kategori baru agar arus kas terkendali
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCustomCategoryMode(false);
            setCustomCategoryInput('');
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Catat Pengeluaran
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Donut Chart + Category Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card-modern p-6 lg:col-span-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0E1A5C]">
              Proporsi Bulan Berjalan
            </h3>
            <span className="rounded-full bg-[#EEF2FF] px-3 py-0.5 font-mono text-xs font-semibold text-[#1C30A3]">
              {currentMonth}
            </span>
          </div>

          <div className="relative h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={monthlySummary.totals}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={3}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {monthlySummary.totals.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={getCategoryColor(entry.name, categories)}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatRupiah(value)}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 text-center font-mono text-xs text-[#64748B]">
            Total Bulan Ini:{' '}
            <strong className="font-mono-num text-sm text-[#0E1A5C]">
              {formatRupiah(monthlySummary.grandTotal)}
            </strong>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          {monthlySummary.totals.map((item) => {
            const pct =
              monthlySummary.grandTotal > 0
                ? Math.round((item.value / monthlySummary.grandTotal) * 100)
                : 0;
            const color = getCategoryColor(item.name, categories);
            return (
              <div
                key={item.name}
                className="card-modern flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="truncate font-mono text-xs font-bold uppercase text-[#0E1A5C]">
                      {item.name}
                    </span>
                  </div>
                  <div className="font-mono-num mt-3 text-xl font-bold text-[#0E1A5C]">
                    {formatRupiah(item.value)}
                  </div>
                </div>
                <div className="mt-4 border-t border-[#E2E8F0] pt-3">
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span>Porsi biaya</span>
                    <span className="font-mono-num font-bold text-[#0E1A5C]">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-[#F3F6FC]">
                    <div
                      className="h-2 rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Filter + Add Category Button */}
      <div className="flex flex-wrap items-center gap-2">
        {['ALL', ...categories].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-4 py-1.5 font-mono text-xs font-semibold transition ${
              categoryFilter === cat
                ? 'bg-[#1C30A3] text-white shadow-sm'
                : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#1C30A3] hover:text-[#1C30A3]'
            }`}
          >
            {cat === 'ALL' ? 'SEMUA POS' : cat.toUpperCase()}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setCatModalOpen(true)}
          className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#1C30A3] hover:border-[#1C30A3] hover:bg-[#EEF2FF]"
          title="Tambah kategori pengeluaran baru"
        >
          <Plus className="h-3.5 w-3.5" />
          Kategori
        </button>
      </div>

      {/* Expense Ledger */}
      <div className="card-modern overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3.5">Tanggal</th>
                <th className="px-4 py-3.5">Keterangan Pengeluaran</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Sumber Kas</th>
                <th className="px-4 py-3.5 text-right">Nominal</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    Memuat data pengeluaran...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    Belum ada catatan pengeluaran untuk kategori ini.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#F3F6FC]/60">
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-xs text-[#64748B]">
                      {formatDate(exp.expense_date)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#0E1A5C]">{exp.title}</div>
                      {exp.notes && <div className="text-xs text-[#64748B]">{exp.notes}</div>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F6FC] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0E1A5C]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: getCategoryColor(exp.category, categories) }}
                        />
                        {exp.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#64748B]">
                      {exp.account_name}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#B91C1C]">
                      -{formatRupiah(exp.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(exp)}
                        className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#B91C1C] hover:border-[#B91C1C]"
                        title="Hapus & kembalikan saldo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Catat Pengeluaran */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Pengeluaran Workshop"
        subtitle="Saldo akun kas sumber akan otomatis terpotong."
      >
        <form onSubmit={handleCreateExpense} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Keperluan / Keterangan
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-modern"
              placeholder="Misal: Belanja Kaos Polos 24s Hitam 100 pcs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#0E1A5C]">
                  Kategori Wajib
                </label>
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
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Sumber Kas</label>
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
                value={form.expense_date}
                onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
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
              placeholder="Supplier / penerima upah"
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
              <Receipt className="h-4 w-4" />
              Simpan Pengeluaran
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah Kategori Pengeluaran Baru */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Tambah Kategori Pengeluaran"
        subtitle="Tambahkan pos pengeluaran baru sesuai kebutuhan workshop."
      >
        <form onSubmit={handleAddCategorySubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Nama Kategori Pengeluaran
            </label>
            <input
              required
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="input-modern"
              placeholder="Misal: Maintenance Mesin, Transportasi, Marketing..."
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
