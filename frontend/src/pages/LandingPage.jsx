import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Handshake,
  Layers,
  MapPin,
  Shirt,
} from 'lucide-react';

const CUSTOM_PRODUCTS = [
  'KAOS KOMUNITAS (catton, cvc, pe)',
  'KAOS TEAM (JERSEY)',
  'LACOSTE',
  'HOODIE',
  'KEMEJA',
  'DLL',
];

const MARQUEE_ITEMS = [
  'RUMAHSABLON.2012',
  'SABLON MANUAL BANDUNG',
  'KAOS KOMUNITAS (CATTON, CVC, PE)',
  'KAOS TEAM (JERSEY)',
  'LACOSTE • HOODIE • KEMEJA',
  'EST. 2012 BANDUNG',
  'MITRA DIGITECH UNIVERSITY',
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F3F6FC] text-[#0E1A5C]">
      {/* Modern Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1C30A3] font-mono text-xs font-bold text-white shadow-sm">
              RS
            </span>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-[#0E1A5C]">
                rumahsablon.2012
              </span>
              <span className="ml-2 hidden rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1C30A3] sm:inline-block">
                BANDUNG
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-6">
            <a
              href="#tentang-kerjasama"
              className="hidden text-sm font-medium text-[#475569] hover:text-[#1C30A3] sm:inline-block"
            >
              Tentang &amp; Kerjasama
            </a>
            <Link to="/login" className="btn-primary">
              Masuk Admin
              <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section (#1C30A3) with Mascot */}
      <section className="relative overflow-hidden bg-[#1C30A3] py-14 text-white sm:py-20">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7"
          >
            <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl">
              Kendali Penuh{' '}
              <span className="text-emerald-300">Keuangan, Produksi &amp; Gudang</span> Workshop
              Sablon.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Sistem internal konveksi <strong>rumahsablon.2012</strong> untuk memantau DP &amp;
              pelunasan PO, menghitung HPP batch agar tidak boncos, mencatat arus keluar, dan
              mengawasi stok bahan di gudang.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 text-sm font-bold text-[#0E1A5C] shadow-lg transition hover:bg-emerald-300"
              >
                Masuk ke Dashboard Admin
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#tentang-kerjasama"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Tentang Konveksi
              </a>
            </div>
          </motion.div>

          {/* Mascot Illustration (No Box) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="flex items-center justify-center lg:col-span-5"
          >
            <img
              src="/maskot%20sablon.png"
              alt="Maskot rumahsablon.2012"
              className="max-h-[360px] w-auto object-contain drop-shadow-[0_20px_35px_rgba(9,18,66,0.45)] sm:max-h-[420px]"
            />
          </motion.div>
        </div>
      </section>

      {/* Smooth Infinite Ribbon Marquee */}
      <div className="overflow-hidden border-y border-white/15 bg-[#0E1A5C] py-3.5 text-white">
        <div className="animate-marquee-smooth">
          {[0, 1].map((trackIdx) => (
            <div key={trackIdx} className="flex shrink-0 items-center">
              {MARQUEE_ITEMS.map((text, idx) => (
                <span
                  key={`${trackIdx}-${idx}`}
                  className="inline-flex items-center whitespace-nowrap font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white/95 sm:text-sm"
                >
                  <span className="px-5">{text}</span>
                  <span className="text-emerald-300">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Unified Open Section (Tanpa Kotak-Kotak): Tentang Perusahaan & Kerjasama Digitech University */}
      <section id="tentang-kerjasama" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        {/* Part 1: Tentang Perusahaan Konveksi */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#1C30A3]">
              <Building2 className="h-4 w-4" />
              Tentang Perusahaan Konveksi
            </div>

            <h2 className="mt-3 font-display text-3xl font-bold text-[#0E1A5C] sm:text-4xl">
              rumahsablon.2012 — Sablon Manual Bandung
            </h2>

            <p className="mt-4 text-base leading-relaxed text-[#475569]">
              <strong>rumahsablon.2012</strong> adalah konveksi dan workshop{' '}
              <strong>Sablon Manual Bandung</strong> yang berdiri sejak tahun 2012. Kami melayani
              pembuatan berbagai kebutuhan apparel custom berkualitas untuk komunitas, tim
              olahraga, brand lokal, hingga instansi.
            </p>

            {/* Alamat Workshop (Clean border-left accent, no box) */}
            <div className="mt-7 flex items-start gap-3.5 border-l-4 border-[#1C30A3] pl-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1C30A3]" />
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#1C30A3]">
                  Alamat Workshop
                </div>
                <div className="mt-1 text-sm font-semibold text-[#0E1A5C] sm:text-base">
                  Jalan Cipta Karya 2 No. 11, RT 01 RW 04, Mekar Jaya, Rancasari, Bandung
                </div>
              </div>
            </div>
          </div>

          {/* Terima Custom Membuat (Clean list, no nested boxes) */}
          <div className="lg:col-span-5">
            <div className="mb-4 flex items-center gap-2.5">
              <Shirt className="h-5 w-5 text-[#1C30A3]" />
              <div>
                <h3 className="font-display text-lg font-bold text-[#0E1A5C]">
                  Terima Custom Membuat
                </h3>
                <p className="text-xs text-[#64748B]">Produksi sablon manual &amp; konveksi</p>
              </div>
            </div>

            <ul className="divide-y divide-[#CBD5E1]/70 border-y border-[#CBD5E1]/70">
              {CUSTOM_PRODUCTS.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 py-3 text-sm font-semibold text-[#0E1A5C]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1C30A3]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Clean Horizontal Divider */}
        <div className="my-14 border-t border-[#CBD5E1]" />

        {/* Part 2: Kerjasama dengan Digitech University (Open layout, minimal boxes) */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center py-4 text-center lg:col-span-5">
            <div className="flex items-center gap-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#1C30A3] font-display text-2xl font-bold text-white shadow-md">
                RS
              </div>
              <Handshake className="h-7 w-7 text-[#1C30A3]" />
              <img
                src="/digitech-logo.png"
                alt="Logo Digitech University"
                className="h-20 w-20 object-contain drop-shadow-sm"
              />
            </div>
            <div className="mt-5 font-display text-lg font-bold text-[#0E1A5C]">
              rumahsablon.2012 × Digitech University
            </div>
            <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#64748B]">
              Kolaborasi Digitalisasi UMKM &amp; Industri Kreatif
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#1C30A3]">
              <Award className="h-4 w-4" />
              Kemitraan Strategis Akademik
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-[#0E1A5C] sm:text-3xl">
              Kerjasama Resmi dengan Digitech University
            </h3>
            <p className="mt-3 text-base leading-relaxed text-[#475569]">
              <strong>rumahsablon.2012</strong> menjalin kerjasama strategis bersama{' '}
              <strong>Digitech University</strong> (Universitas Teknologi Digital) dalam
              pengembangan sistem informasi manajemen keuangan, digitalisasi pencatatan produksi
              UMKM konveksi, serta kolaborasi pengadaan apparel &amp; praktik industri kreatif di
              Bandung.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#CBD5E1]/70 pt-5 sm:grid-cols-2">
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#1C30A3]">
                  Riset &amp; Sistem Digital
                </div>
                <p className="mt-1 text-sm text-[#475569]">
                  Implementasi pencatatan arus kas, HPP otomatis, dan kontrol stok berbasis web.
                </p>
              </div>
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#1C30A3]">
                  Produksi &amp; Magang
                </div>
                <p className="mt-1 text-sm text-[#475569]">
                  Pengadaan merchandise kampus dan pembinaan talenta manajemen workshop.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-[#64748B] sm:flex-row sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-2 font-mono">
            <span className="font-bold text-[#1C30A3]">rumahsablon.2012</span>
            <span>•</span>
            <span>Jl. Cipta Karya 2 No. 11 RT 01 RW 04, Mekar Jaya, Rancasari, Bandung</span>
          </div>
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-[#1C30A3]" />
            <span>Mitra Digitalisasi UMKM bersama Digitech University</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
