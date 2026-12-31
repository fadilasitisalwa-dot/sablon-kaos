import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';

const router = Router();

const SELECT_ACCOUNT = `
  SELECT id, nama AS name, jenis_akun AS account_type, saldo AS balance, diperbarui_pada AS updated_at
  FROM akun_kas
`;

const accountSchema = z.object({
  name: z.string().trim().min(2),
  account_type: z.enum(['BANK', 'TUNAI']).default('BANK'),
  balance: z.coerce.number().int(),
});

const updateBalanceSchema = z.object({
  balance: z.coerce.number().int(),
});

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(`${SELECT_ACCOUNT} ORDER BY id ASC`);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = accountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Data akun kas tidak valid' });
    }
    const d = parsed.data;
    const { rows } = await query(
      `INSERT INTO akun_kas (nama, jenis_akun, saldo)
       VALUES ($1, $2, $3)
       RETURNING id, nama AS name, jenis_akun AS account_type, saldo AS balance, diperbarui_pada AS updated_at`,
      [d.name, d.account_type, d.balance]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows: existingRows } = await query('SELECT id FROM akun_kas WHERE id = $1', [id]);
    if (!existingRows[0]) {
      return res.status(404).json({ error: 'Akun kas tidak ditemukan' });
    }
    const parsed = updateBalanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Saldo tidak valid' });
    }
    const { rows } = await query(
      `UPDATE akun_kas SET saldo = $1, diperbarui_pada = NOW()
       WHERE id = $2
       RETURNING id, nama AS name, jenis_akun AS account_type, saldo AS balance, diperbarui_pada AS updated_at`,
      [parsed.data.balance, id]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
