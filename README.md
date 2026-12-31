# rumahsablon.2012 — Manajemen Keuangan, Produksi & Gudang Sablon Kaos

Aplikasi web Full-Stack untuk kontrol operasional workshop sablon kaos **rumahsablon.2012** (Est. 2012, Bandung), mencakup tracking piutang PO, kalkulator HPP & margin batch, pencatatan arus keluar, stok gudang, serta laporan keuangan periodik 1–12 bulan (Print & Download PDF).

## Struktur Proyek

- `/backend` — REST API Node.js + Express.js + **PostgreSQL (`pg`)** + validasi `zod`
- `/frontend` — React 18 + Vite 5 + Tailwind CSS + Framer Motion + Recharts + jsPDF

---

## Cara Menjalankan di Lokal (PostgreSQL + Backend + Frontend)

### 1. Siapkan Database PostgreSQL
Buat database baru di PostgreSQL lokal Anda (misal melalui `psql` atau pgAdmin):
```sql
CREATE DATABASE rumahsablon2012;
```
Lalu sesuaikan koneksi pada `backend/.env`:
```env
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/rumahsablon2012
ADMIN_EMAIL=admin@rumahsablon2012.id
ADMIN_PASSWORD=sablon2012
```

### 2. Jalankan Backend (`/backend`)
Buka terminal pertama:
```bash
cd backend
npm install
npm run seed
npm run dev
```
Backend akan berjalan di `http://localhost:4000`.
> `npm run seed` otomatis membuat seluruh tabel PostgreSQL (`src/db/schema.sql`) dan mengisi data contoh workshop Bandung (akun admin, kas Bank Digital/tunai, 6 PO komunitas, 4 batch HPP, 7 pengeluaran, dan 9 item stok gudang).

### 3. Jalankan Frontend (`/frontend`)
Buka terminal kedua (bersamaan dengan backend):
```bash
cd frontend
npm install
npm run dev
```
Frontend akan berjalan di `http://localhost:5173` dan otomatis meneruskan request `/api/*` ke `http://localhost:4000`.

**Akun Login Admin Default:**
- Email: `admin@rumahsablon2012.id`
- Password: `sablon2012`

---

## Deploy ke Vercel & Supabase

1. **Siapkan Database di Supabase:**
   - Buat project baru di [Supabase](https://supabase.com).
   - Buka **Project Settings → Database → Connection string (URI)** dan salin URL **Transaction / Session Pooler** (contoh: `postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`).
2. **Import Repository ke Vercel:**
   - Hubungkan repository GitHub ke Vercel (`vercel.json` di root sudah otomatis mengatur build `/frontend` dan serverless function `/api/index.js` untuk `/backend`).
   - Di **Vercel Project Settings → Environment Variables**, tambahkan:
     - `DATABASE_URL` = *(URI PostgreSQL dari Supabase)*
     - `ADMIN_EMAIL` = `admin@rumahsablon2012.id`
     - `ADMIN_PASSWORD` = `sablon2012`
   - Klik **Deploy**. Saat `/api/*` pertama kali diakses, tabel PostgreSQL dan data awal otomatis dibuat di Supabase.

---

## Daftar Endpoint API Utama

- `GET /api/health` — Cek status API & koneksi PostgreSQL
- `POST /api/auth/login` — Login admin menggunakan tabel `admin_users`
- `GET /api/dashboard/summary` — Ringkasan eksekutif (kas, piutang, nilai gudang, grafik pengeluaran, alert stok)
- `GET /api/pos` | `POST /api/pos` | `PUT /api/pos/:id` | `DELETE /api/pos/:id` — CRUD Orderan PO (kode PO otomatis)
- `GET /api/pos/:id/payments` | `POST /api/pos/:id/payments` — Riwayat & input pembayaran/pelunasan PO
- `GET /api/hpp` | `POST /api/hpp` | `DELETE /api/hpp/:id` — Kalkulator & riwayat batch HPP
- `GET /api/expenses` | `GET /api/expenses/categories` | `POST /api/expenses` | `DELETE /api/expenses/:id` — Arus keluar & kategori kustom
- `GET /api/inventory` | `GET /api/inventory/categories` | `POST /api/inventory` | `PUT /api/inventory/:id` | `PATCH /api/inventory/:id/adjust` | `DELETE /api/inventory/:id` — Manajemen stok gudang (kode SKU otomatis & kategori kustom)
- `GET /api/cash-accounts` | `POST /api/cash-accounts` | `PATCH /api/cash-accounts/:id` — Saldo kas tunai & bank
- `GET /api/reports/financial?months=1..12&endMonth=YYYY-MM` — Laporan keuangan periodik 1–12 bulan
