import { useEffect, useState } from 'react';
import { DatabaseZap, RefreshCw, X } from 'lucide-react';
import api from '../api/client';

export default function DbOfflineModal() {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState({ message: '', technical: '' });
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    function handleOffline(e) {
      setInfo({
        message:
          e.detail?.message ||
          'Server database Supabase sedang tidak aktif atau mengalami gangguan koneksi.',
        technical: e.detail?.technical || '',
      });
      setOpen(true);
    }

    window.addEventListener('rs2012:db-offline', handleOffline);
    return () => window.removeEventListener('rs2012:db-offline', handleOffline);
  }, []);

  async function handleRetry() {
    setRetrying(true);
    try {
      await api.get('/health');
      setOpen(false);
    } catch {
      // tetap tampil jika masih mati
    } finally {
      setRetrying(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1A5C]/60 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-[#FECACA] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#B91C1C]">
            <DatabaseZap className="h-6 w-6" />
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-[#64748B] hover:bg-[#F3F6FC] hover:text-[#0E1A5C]"
            aria-label="Tutup peringatan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-4 font-display text-lg font-bold text-[#0E1A5C]">
          Koneksi Database Supabase Terputus
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
          {info.message} Jika menggunakan Supabase paket gratis, pastikan project tidak dalam status{' '}
          <strong>Paused</strong> di dashboard Supabase dan variabel <code>DATABASE_URL</code> di
          Vercel sudah benar.
        </p>

        {info.technical && (
          <div className="mt-3 rounded-xl bg-[#F8FAFC] p-2.5 font-mono text-[11px] text-[#64748B] break-words">
            {info.technical}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="btn-secondary"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="btn-primary"
          >
            <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
            {retrying ? 'Menghubungkan...' : 'Coba Hubungkan Ulang'}
          </button>
        </div>
      </div>
    </div>
  );
}
