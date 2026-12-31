import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db/index.js';

const router = Router();

const DEFAULT_EXPENSE_CATEGORIES = ['Belanja Bahan', 'Gaji Borongan', 'Biaya Bulanan'];

const expenseSchema = z.object({
  title: z.string().trim().min(2),
  category: z.string().trim().min(2),
  amount: z.coerce.number().int().positive(),
  account_id: z.coerce.number().int().positive(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().optional().default(''),
});

router.get('/categories', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT DISTINCT kategori AS category FROM pengeluaran ORDER BY kategori ASC');
    const merged = Array.from(
      new Set([...DEFAULT_EXPENSE_CATEGORIES, ...rows.map((r) => r.category)])
    );
    res.json(merged);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { category, month } = req.query;
    let sql = `
      SELECT e.id, e.keterangan AS title, e.kategori AS category, e.nominal AS amount,
             e.akun_kas_id AS account_id, e.tanggal_pengeluaran AS expense_date,
             e.catatan AS notes, e.dibuat_pada AS created_at, c.nama AS account_name
      FROM pengeluaran e
      JOIN akun_kas c ON c.id = e.akun_kas_id
      WHERE 1=1
    `;
    const params = [];

    if (category && category !== 'ALL') {
      params.push(category);
      sql += ` AND e.kategori = $${params.length}`;
    }
    if (month) {
      params.push(`${month}%`);
      sql += ` AND e.tanggal_pengeluaran LIKE $${params.length}`;
    }

    sql += ' ORDER BY e.tanggal_pengeluaran DESC, e.id DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = expenseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Data pengeluaran tidak valid', details: parsed.error.flatten() });
    }

    const d = parsed.data;
    const { rows: accRows } = await query('SELECT id FROM akun_kas WHERE id = $1', [d.account_id]);
    if (!accRows[0]) {
      return res.status(404).json({ error: 'Akun kas tidak ditemukan' });
    }

    const created = await withTransaction(async (client) => {
      const ins = await client.query(
        `INSERT INTO pengeluaran (keterangan, kategori, nominal, akun_kas_id, tanggal_pengeluaran, catatan)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [d.title, d.category, d.amount, d.account_id, d.expense_date, d.notes]
      );

      await client.query(
        'UPDATE akun_kas SET saldo = saldo - $1, diperbarui_pada = NOW() WHERE id = $2',
        [d.amount, d.account_id]
      );

      const joined = await client.query(
        `SELECT e.id, e.keterangan AS title, e.kategori AS category, e.nominal AS amount,
                e.akun_kas_id AS account_id, e.tanggal_pengeluaran AS expense_date,
                e.catatan AS notes, e.dibuat_pada AS created_at, c.nama AS account_name
         FROM pengeluaran e JOIN akun_kas c ON c.id = e.akun_kas_id
         WHERE e.id = $1`,
        [ins.rows[0].id]
      );
      return joined.rows[0];
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows: existingRows } = await query(
      'SELECT id, nominal AS amount, akun_kas_id AS account_id FROM pengeluaran WHERE id = $1',
      [id]
    );
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Catatan pengeluaran tidak ditemukan' });
    }

    await withTransaction(async (client) => {
      await client.query('DELETE FROM pengeluaran WHERE id = $1', [id]);
      await client.query(
        'UPDATE akun_kas SET saldo = saldo + $1, diperbarui_pada = NOW() WHERE id = $2',
        [existing.amount, existing.account_id]
      );
    });

    res.json({ message: 'Pengeluaran dihapus & saldo kas dikembalikan', id });
  } catch (err) {
    next(err);
  }
});

export default router;
