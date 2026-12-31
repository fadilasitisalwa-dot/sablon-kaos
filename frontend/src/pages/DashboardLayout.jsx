import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  Boxes,
  Calculator,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import api from '../api/client';
import OverviewTab from './dashboard/OverviewTab';
import OrdersTab from './dashboard/OrdersTab';
import HppTab from './dashboard/HppTab';
import IncomesTab from './dashboard/IncomesTab';
import ExpensesTab from './dashboard/ExpensesTab';
import InventoryTab from './dashboard/InventoryTab';
import ReportsTab from './dashboard/ReportsTab';

const TABS = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'orders', label: 'Orderan (PO)', icon: ClipboardList },
  { id: 'hpp', label: 'Hitung HPP', icon: Calculator },
  { id: 'incomes', label: 'Pemasukan', icon: ArrowDownLeft },
  { id: 'expenses', label: 'Arus Keluar', icon: Receipt },
  { id: 'inventory', label: 'Gudang & Kas', icon: Boxes },
  { id: 'reports', label: 'Laporan', icon: FileText },
];

export default function DashboardLayout() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('rs2012_user') || '{}');
    } catch {
      return {};
    }
  })();

  const fetchSummary = useCallback(async () => {
    try {
      setApiError('');
      const res = await api.get('/dashboard/summary');
      setSummary(res.data);
    } catch {
      setApiError('Tidak dapat terhubung ke server backend. Pastikan API berjalan di port 4000.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  function handleLogout() {
    localStorage.removeItem('rs2012_token');
    localStorage.removeItem('rs2012_user');
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#F3F6FC] pb-24 text-[#0E1A5C] md:pb-10">
      {/* Sleek Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/logo-rumahsablon.jpg"
              alt="Logo rumahsablon.2012"
              className="h-9 w-9 rounded-xl object-contain bg-[#1a1818] shadow-sm"
            />
            <div>
              <div className="font-display text-base font-bold tracking-tight text-[#0E1A5C] sm:text-lg">
                rumahsablon.2012
              </div>
              <div className="hidden text-[11px] text-[#64748B] sm:block">
                {user.email || 'Admin Workshop'}
              </div>
            </div>
          </Link>

          {/* Desktop Pill Navigation */}
          <nav className="hidden items-center gap-1 rounded-2xl bg-[#F3F6FC] p-1 md:flex">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#1C30A3] text-white shadow-sm'
                      : 'text-[#475569] hover:bg-white hover:text-[#1C30A3]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchSummary}
              className="rounded-xl border border-[#E2E8F0] bg-white p-2 text-[#475569] hover:border-[#1C30A3] hover:text-[#1C30A3]"
              title="Muat ulang data"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C] transition hover:bg-[#FEE2E2]"
              title="Keluar dari dashboard"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {apiError && (
          <div className="mb-5 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
            {apiError}
          </div>
        )}

        {loading && !summary ? (
          <div className="card-modern p-12 text-center font-mono text-sm text-[#64748B]">
            Memuat data workshop rumahsablon.2012...
          </div>
        ) : (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            {activeTab === 'overview' && (
              <OverviewTab summary={summary} onNavigateTab={setActiveTab} />
            )}
            {activeTab === 'orders' && (
              <OrdersTab
                cashAccounts={summary?.cashAccounts || []}
                onDataChanged={fetchSummary}
              />
            )}
            {activeTab === 'hpp' && <HppTab />}
            {activeTab === 'incomes' && (
              <IncomesTab
                cashAccounts={summary?.cashAccounts || []}
                onDataChanged={fetchSummary}
              />
            )}
            {activeTab === 'expenses' && (
              <ExpensesTab
                cashAccounts={summary?.cashAccounts || []}
                onDataChanged={fetchSummary}
              />
            )}
            {activeTab === 'inventory' && (
              <InventoryTab
                summary={summary}
                cashAccounts={summary?.cashAccounts || []}
                onDataChanged={fetchSummary}
              />
            )}
            {activeTab === 'reports' && <ReportsTab />}
          </motion.div>
        )}
      </main>

      {/* Mobile Bottom Bar (Finora-style) */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-7 border-t border-[#E2E8F0] bg-white/95 px-1 py-1.5 backdrop-blur-sm md:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                isActive ? 'bg-[#EEF2FF] text-[#1C30A3]' : 'text-[#64748B]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{tab.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
