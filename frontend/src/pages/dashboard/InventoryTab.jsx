import { useEffect, useState } from 'react';
import { Boxes, Clock, Landmark, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../../api/client';
import Modal from '../../components/Modal';
import { formatRupiah } from '../../utils/format';

const DEFAULT_CATEGORIES = ['Kaos Polos', 'Tinta & Obat', 'Plastik & Packing', 'Screen & Aksesori'];

export default function InventoryTab({ summary, cashAccounts, onDataChanged }) {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [catFilter, setCatFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [form, setForm] = useState({
    sku: '',
    name: '',
    category: 'Kaos Polos',
    stock: 0,
    unit: 'pcs',
    min_stock: 20,
    unit_price: 35000,
  });

  const [editAccount, setEditAccount] = useState(null);
  const [accountBalance, setAccountBalance] = useState('');

  async function fetchCategories() {
    try {
      const res = await api.get('/inventory/categories');
      const savedLocal = (() => {
        try {
          return JSON.parse(localStorage.getItem('rs2012_custom_categories') || '[]');
        } catch {
          return [];
        }
      })();
      setCategories(Array.from(new Set([...DEFAULT_CATEGORIES, ...res.data, ...savedLocal])));
    } catch {
      // fallback to defaults
    }
  }

  async function fetchInventory() {
    setLoading(true);
    try {
      const res = await api.get('/inventory', {
        params: { category: catFilter, status: statusFilter },
      });
      setItems(res.data);
    } catch {
      setError('Gagal memuat stok gudang');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [catFilter, statusFilter]);

  function addCustomCategory(name) {
    const clean = name.trim();
    if (!clean) return null;
    const updated = Array.from(new Set([...categories, clean]));
    setCategories(updated);
    try {
      const savedLocal = JSON.parse(localStorage.getItem('rs2012_custom_categories') || '[]');
      localStorage.setItem(
        'rs2012_custom_categories',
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
      setCatFilter(added);
      setNewCategoryName('');
      setCatModalOpen(false);
    }
  }

  function generateSkuForCategory(categoryName) {
    const words = String(categoryName || 'BRG')
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const prefix =
      words.length >= 2
        ? (words[0][0] + words[1][0]).toUpperCase()
        : (words[0] || 'BRG').slice(0, 3).toUpperCase();
    const existingSkus = new Set(items.map((i) => String(i.sku).toUpperCase()));
    let seq = items.length + 1;
    let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
    while (existingSkus.has(candidate)) {
      seq += 1;
      candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
    }
    return candidate;
  }

  function openAddModal() {
    setEditingItem(null);
    setCustomCategoryMode(false);
    setCustomCategoryInput('');
    const defaultCat = categories[0] || 'Kaos Polos';
    setForm({
      sku: generateSkuForCategory(defaultCat),
      name: '',
      category: defaultCat,
      stock: 50,
      unit: 'pcs',
      min_stock: 25,
      unit_price: 35000,
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setCustomCategoryMode(false);
    setCustomCategoryInput('');
    setForm({
      sku: item.sku,
      name: item.name,
      category: item.category,
      stock: item.stock,
      unit: item.unit,
      min_stock: item.min_stock,
      unit_price: item.unit_price,
    });
    setModalOpen(true);
  }

  async function handleSubmitItem(e) {
    e.preventDefault();
    setError('');
    let chosenCategory = form.category;
    if (customCategoryMode) {
      const added = addCustomCategory(customCategoryInput);
      if (!added) {
        setError('Nama kategori baru tidak boleh kosong');
        return;
      }
      chosenCategory = added;
    }

    const payload = {
      ...form,
      category: chosenCategory,
      stock: Number(form.stock),
      min_stock: Number(form.min_stock),
      unit_price: Number(form.unit_price),
    };
    try {
      if (editingItem) {
        await api.put(`/inventory/${editingItem.id}`, payload);
      } else {
        await api.post('/inventory', payload);
      }
      setModalOpen(false);
      await fetchCategories();
      await fetchInventory();
      onDataChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menyimpan barang gudang');
    }
  }

  async function handleAdjustStock(item, delta) {
    try {
      await api.patch(`/inventory/${item.id}/adjust`, { delta });
      await fetchInventory();
      onDataChanged?.();
    } catch {
      setError('Gagal mengubah jumlah stok');
    }
  }

  async function handleDeleteItem(item) {
    if (!window.confirm(`Hapus "${item.name}" dari daftar gudang?`)) return;
    try {
      await api.delete(`/inventory/${item.id}`);
      await fetchInventory();
      onDataChanged?.();
    } catch {
      setError('Gagal menghapus barang');
    }
  }

  async function handleUpdateBalance(e) {
    e.preventDefault();
    if (!editAccount) return;
    try {
      await api.patch(`/cash-accounts/${editAccount.id}`, {
        balance: Number(accountBalance),
      });
      setEditAccount(null);
      onDataChanged?.();
    } catch {
      setError('Gagal memperbarui saldo kas');
    }
  }

  const executive = summary?.executive || {
    totalInventoryValue: 0,
    totalCashBalance: 0,
    totalReceivables: 0,
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="card-modern p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              Total Nilai Rupiah di Gudang
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#1C30A3]">
              <Boxes className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#1C30A3]">
            {formatRupiah(executive.totalInventoryValue)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Uang mengendap (stok × harga beli satuan)
          </div>
        </div>

        <div className="card-modern p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              Sisa Uang di Kas Tunai / Bank
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E]">
              <Landmark className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#0F766E]">
            {formatRupiah(executive.totalCashBalance)}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {cashAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  setEditAccount(acc);
                  setAccountBalance(String(acc.balance));
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F3F6FC] px-2.5 py-1 text-[11px] text-[#0E1A5C] hover:bg-[#EEF2FF]"
              >
                <span>{acc.name}:</span>
                <strong className="font-mono-num">{formatRupiah(acc.balance)}</strong>
                <Pencil className="h-2.5 w-2.5 text-[#1C30A3]" />
              </button>
            ))}
          </div>
        </div>

        <div className="card-modern p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              Total Piutang Belum Tertagih
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono-num mt-2 text-2xl font-bold text-[#B45309]">
            {formatRupiah(executive.totalReceivables)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Tagihan orderan PO yang belum lunas</div>
        </div>
      </div>

      <div className="card-modern flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="input-modern w-auto font-medium"
          >
            <option value="ALL">Semua Kategori Bahan</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#1C30A3] hover:border-[#1C30A3] hover:bg-[#EEF2FF]"
            title="Tambah opsi kategori baru"
          >
            <Plus className="h-3.5 w-3.5" />
            Kategori
          </button>

          {['ALL', 'MENIPIS', 'AMAN'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-4 py-2 font-mono text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#1C30A3] text-white shadow-sm'
                  : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#1C30A3] hover:text-[#1C30A3]'
              }`}
            >
              {st === 'ALL' ? 'SEMUA STOK' : st}
            </button>
          ))}
        </div>

        <button type="button" onClick={openAddModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Tambah Barang Gudang
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="card-modern overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3.5">SKU</th>
                <th className="px-4 py-3.5">Nama Barang</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5 text-right">Stok Saat Ini</th>
                <th className="px-4 py-3.5 text-right">Min. Alert</th>
                <th className="px-4 py-3.5 text-right">Harga Satuan</th>
                <th className="px-4 py-3.5 text-right">Nilai Mengendap</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    Memuat data gudang...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    Tidak ada barang yang cocok.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F3F6FC]/60">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-[#1C30A3]">
                      {item.sku}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#0E1A5C]">{item.name}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#64748B]">
                      {item.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item, -1)}
                          className="rounded-lg border border-[#E2E8F0] bg-white p-1 text-[#0E1A5C] hover:border-[#1C30A3]"
                          title="Kurangi 1"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-num min-w-[56px] text-right font-bold text-[#0E1A5C]">
                          {item.stock} {item.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item, 1)}
                          className="rounded-lg border border-[#E2E8F0] bg-white p-1 text-[#0E1A5C] hover:border-[#1C30A3]"
                          title="Tambah 1"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-right text-xs text-[#64748B]">
                      {item.min_stock} {item.unit}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-right">
                      {formatRupiah(item.unit_price)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#0E1A5C]">
                      {formatRupiah(item.total_value)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
                          item.stock_status === 'MENIPIS'
                            ? 'bg-[#FEF2F2] text-[#B91C1C]'
                            : 'bg-[#CCFBF1] text-[#0F766E]'
                        }`}
                      >
                        {item.stock_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#475569] hover:border-[#1C30A3] hover:text-[#1C30A3]"
                          title="Edit barang"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#B91C1C] hover:border-[#B91C1C]"
                          title="Hapus barang"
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

      {/* Modal: Tambah/Edit Barang */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit Barang • ${editingItem.sku}` : 'Tambah Barang Gudang'}
      >
        <form onSubmit={handleSubmitItem} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Kode / SKU <span className="font-normal text-[#64748B]">(Otomatis)</span>
              </label>
              <input
                readOnly
                value={form.sku}
                className="input-modern cursor-not-allowed bg-[#F1F5F9] font-mono font-bold text-[#1C30A3]"
              />
            </div>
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
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomCategoryInput(val);
                    if (!editingItem) {
                      setForm((prev) => ({ ...prev, sku: generateSkuForCategory(val) }));
                    }
                  }}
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
                      const nextCat = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        category: nextCat,
                        sku: editingItem ? prev.sku : generateSkuForCategory(nextCat),
                      }));
                    }
                  }}
                  className="input-modern"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__CUSTOM__">+ Tambah Kategori Baru...</option>
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Nama Barang</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-modern"
              placeholder="Contoh: Kaos Polos Combed 24s Navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Stok</label>
              <input
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Satuan</label>
              <input
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="input-modern font-mono"
                placeholder="pcs / kg / pack"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">Min. Alert</label>
              <input
                type="number"
                min="0"
                required
                value={form.min_stock}
                onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
                Harga Beli (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.unit_price}
                onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                className="input-modern font-mono-num"
              />
            </div>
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
              {editingItem ? 'Simpan Perubahan' : 'Tambah ke Gudang'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah Kategori Baru */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Tambah Kategori Barang"
        subtitle="Tambahkan opsi kategori baru sesuai kebutuhan gudang."
      >
        <form onSubmit={handleAddCategorySubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Nama Kategori Baru
            </label>
            <input
              required
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="input-modern"
              placeholder="Misal: Hoodie Polos, Kain Roll, Polyflex..."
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

      {/* Modal: Koreksi Saldo Kas */}
      <Modal
        open={Boolean(editAccount)}
        onClose={() => setEditAccount(null)}
        title={`Sesuaikan Saldo • ${editAccount?.name || ''}`}
        subtitle="Gunakan untuk penyesuaian saldo awal atau rekonsiliasi kas."
      >
        <form onSubmit={handleUpdateBalance} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0E1A5C]">
              Saldo Aktual (Rp)
            </label>
            <input
              type="number"
              required
              value={accountBalance}
              onChange={(e) => setAccountBalance(e.target.value)}
              className="input-modern font-mono-num text-base font-bold"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditAccount(null)}
              className="btn-secondary"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Update Saldo
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
