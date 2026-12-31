import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import api from '../api/client';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('rs2012_token', res.data.token);
      localStorage.setItem('rs2012_user', JSON.stringify(res.data.user));
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Login gagal. Periksa koneksi atau akun admin.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F6FC] text-[#0E1A5C] lg:flex-row">
      {/* Brand Panel (#1C30A3) — Compact on mobile, full panel on desktop */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-[#1C30A3] px-5 py-5 text-white lg:w-5/12 lg:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-emerald-400/15 blur-2xl" />

        <div className="relative z-10">
          <div className="flex items-center justify-between lg:block">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Beranda
            </Link>
            <div className="font-mono text-[10px] uppercase tracking-widest text-white/75 lg:hidden">
              ADMIN PORTAL
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3 lg:mt-10">
            <img
              src="/logo-rumahsablon.jpg"
              alt="Logo rumahsablon.2012"
              className="h-10 w-10 rounded-xl object-contain bg-[#1a1818] shadow-md lg:h-11 lg:w-11"
            />
            <div>
              <div className="font-display text-xl font-bold tracking-tight lg:text-2xl">
                rumahsablon.2012
              </div>
              <div className="hidden font-mono text-[11px] uppercase tracking-widest text-white/75 lg:block">
                ADMIN PORTAL • BANDUNG
              </div>
            </div>
          </div>

          <h1 className="mt-8 hidden font-display text-4xl font-bold leading-tight lg:block">
            Masuk ke Kendali Keuangan &amp; Produksi Workshop.
          </h1>
          <p className="mt-3 hidden max-w-md text-sm leading-relaxed text-white/80 lg:block">
            Pantau kas masuk PO, hitung HPP batch sebelum cetak, catat arus keluar, dan awasi stok
            kaos polos serta tinta secara real-time.
          </p>
        </div>

        <div className="relative z-10 mt-10 hidden items-center gap-3 rounded-2xl border border-white/15 bg-[#0E1A5C]/50 p-4 lg:flex">
          <img
            src="/digitech-logo.png"
            alt="Digitech University"
            className="h-10 w-10 rounded-lg bg-white object-contain p-1"
          />
          <div className="text-xs">
            <div className="font-semibold text-white">Didukung Kolaborasi Akademik</div>
            <div className="text-white/75">Mitra Digitalisasi UMKM • Digitech University</div>
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-1 items-center justify-center p-4 sm:p-8 lg:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_12px_32px_-4px_rgba(28,48,163,0.1)] sm:rounded-3xl sm:p-8"
        >
          <div className="mb-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#1C30A3]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Akses Dashboard Admin
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-[#0E1A5C]">
              Masuk ke Sistem
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Masukkan email dan password admin workshop Anda.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0E1A5C]">
                Email Admin
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@rumahsablon2012.id"
                  className="input-modern pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0E1A5C]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="input-modern pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#1C30A3]"
                  aria-label="Toggle password"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-sm"
            >
              {loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
