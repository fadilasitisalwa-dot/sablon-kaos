import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initSchema, query } from './db/index.js';
import dashboardRoutes from './routes/dashboard.js';
import posRoutes from './routes/pos.js';
import hppRoutes from './routes/hpp.js';
import expensesRoutes from './routes/expenses.js';
import incomesRoutes from './routes/incomes.js';
import inventoryRoutes from './routes/inventory.js';
import cashAccountsRoutes from './routes/cashAccounts.js';
import authRoutes from './routes/auth.js';
import reportsRoutes from './routes/reports.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

let initPromise = null;
async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await initSchema();
      await query(
        `INSERT INTO pengguna_admin (nama, email, kata_sandi, peran)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        [
          'Admin rumahsablon.2012',
          process.env.ADMIN_EMAIL || 'admin@rumahsablon2012.id',
          process.env.ADMIN_PASSWORD || 'sablon2012',
          'Pemilik / Admin Workshop',
        ]
      );
      const { rows } = await query('SELECT COUNT(*)::int AS cnt FROM akun_kas');
      if (rows[0].cnt === 0) {
        await query(
          `INSERT INTO akun_kas (nama, jenis_akun, saldo)
           VALUES ('Bank Digital', 'BANK', 0),
                  ('Kas Tunai Workshop', 'TUNAI', 0)`
        );
      } else {
        await query(
          `UPDATE akun_kas SET nama = 'Bank Digital', diperbarui_pada = NOW()
           WHERE nama = 'Bank BCA Operasional'`
        );
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.use('/api', async (req, res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({
      status: 'OK',
      database: 'PostgreSQL / Supabase',
      service: 'rumahsablon.2012-api',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      status: 'ERROR',
      database: 'PostgreSQL / Supabase',
      error: err.message,
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/pos', posRoutes);
app.use('/api/hpp', hppRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/incomes', incomesRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/cash-accounts', cashAccountsRoutes);
app.use('/api/reports', reportsRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  const msg = String(err?.message || '');
  const isDbError =
    err?.code === 'ECONNREFUSED' ||
    err?.code === 'ENOTFOUND' ||
    err?.code === 'ETIMEDOUT' ||
    msg.includes('connect') ||
    msg.includes('timeout') ||
    msg.includes('database') ||
    msg.includes('SASL') ||
    msg.includes('SSL');

  if (isDbError) {
    return res.status(503).json({
      code: 'DB_UNAVAILABLE',
      error: 'Server database Supabase sedang tidak aktif atau gagal terhubung.',
      detail: msg,
    });
  }

  res.status(500).json({
    error: msg || 'Terjadi kesalahan pada server rumahsablon.2012',
  });
});

if (!process.env.VERCEL) {
  ensureInitialized()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`rumahsablon.2012 API (PostgreSQL) berjalan di http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Gagal menghubungkan ke PostgreSQL:', err.message);
      console.error('Pastikan PostgreSQL/Supabase berjalan dan DATABASE_URL sudah sesuai.');
      process.exit(1);
    });
}

export default app;
