import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db/index.js';
import { computePoStatus } from '../utils/calculations.js';

const router = Router();

const PO_RETURNING = `
  id, kode_po AS po_code, nama_klien AS client_name, telepon_klien AS client_phone,
  ringkasan_pesanan AS item_summary, jumlah_pcs AS qty, total_tagihan AS total_amount,
  dp_dibayar AS dp_paid, jatuh_tempo AS due_date, status, catatan AS notes, dibuat_pada AS created_at
`;

const createPoSchema = z.object({
  po_code: z.string().trim().optional().default(''),
  client_name: z.string().trim().min(2),
  client_phone: z.string().trim().optional().default(''),
  item_summary: z.string().trim().min(3),
  qty: z.coerce.number().int().positive(),
  total_amount: z.coerce.number().int().positive(),
  dp_paid: z.coerce.number().int().min(0).optional().default(0),
  account_id: z.coerce.number().int().positive().optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().optional().default(''),
});

const updatePoSchema = createPoSchema.omit({ dp_paid: true, account_id: true }).partial();

const addPaymentSchema = z.object({
  amount: z.coerce.number().int().positive(),
  payment_type: z.enum(['DP', 'CICILAN', 'PELUNASAN']),
  account_id: z.coerce.number().int().positive(),
  payment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().optional().default(''),
});

async function generateAutoPoCode(client) {
  const executor = client || { query };
  const { rows } = await executor.query('SELECT kode_po FROM orderan_po');
  let maxSeq = rows.length;
  for (const r of rows) {
    const match = String(r.kode_po).match(/RS-2012-(\d+)/i);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  let seq = maxSeq + 1;
  let candidate = `RS-2012-${String(seq).padStart(3, '0')}`;
  while (true) {
    const check = await executor.query('SELECT 1 FROM orderan_po WHERE kode_po = $1', [candidate]);
    if (check.rows.length === 0) break;
    seq += 1;
    candidate = `RS-2012-${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

router.get('/', async (req, res, next) => {
  try {
    const { status, search } = req.query;
    let sql = `SELECT ${PO_RETURNING} FROM orderan_po WHERE 1=1`;
    const params = [];

    if (status && status !== 'ALL') {
      params.push(status);
      sql += ` AND status = $${params.length}`;
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      params.push(q);
      const pIdx = params.length;
      sql += ` AND (kode_po ILIKE $${pIdx} OR nama_klien ILIKE $${pIdx} OR ringkasan_pesanan ILIKE $${pIdx})`;
    }

    sql += ' ORDER BY id DESC';
    const { rows } = await query(sql, params);
    res.json(
      rows.map((po) => ({
        ...po,
        remaining_amount: Math.max(0, po.total_amount - po.dp_paid),
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res) => {
  const parsed = createPoSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Data PO tidak valid', details: parsed.error.flatten() });
  }

  const data = parsed.data;
  const initialDp = Math.min(data.dp_paid || 0, data.total_amount);
  const status = computePoStatus(data.total_amount, initialDp);

  try {
    const created = await withTransaction(async (client) => {
      const finalPoCode =
        data.po_code && data.po_code.trim().length >= 3
          ? data.po_code.trim().toUpperCase()
          : await generateAutoPoCode(client);

      const poRes = await client.query(
        `INSERT INTO orderan_po
          (kode_po, nama_klien, telepon_klien, ringkasan_pesanan, jumlah_pcs, total_tagihan, dp_dibayar, jatuh_tempo, status, catatan)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING ${PO_RETURNING}`,
        [
          finalPoCode,
          data.client_name,
          data.client_phone,
          data.item_summary,
          data.qty,
          data.total_amount,
          initialDp,
          data.due_date,
          status,
          data.notes,
        ]
      );
      const newPo = poRes.rows[0];

      if (initialDp > 0) {
        const accRes = data.account_id
          ? await client.query('SELECT id FROM akun_kas WHERE id = $1', [data.account_id])
          : await client.query('SELECT id FROM akun_kas ORDER BY id ASC LIMIT 1');

        const account = accRes.rows[0];
        if (!account) {
          throw new Error('Akun kas tidak ditemukan');
        }

        const today = new Date().toISOString().slice(0, 10);
        const payType = initialDp >= data.total_amount ? 'PELUNASAN' : 'DP';
        await client.query(
          `INSERT INTO pembayaran_po (po_id, nominal, jenis_pembayaran, akun_kas_id, tanggal_bayar, catatan)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [newPo.id, initialDp, payType, account.id, today, 'Pembayaran awal saat buat PO']
        );

        await client.query(
          'UPDATE akun_kas SET saldo = saldo + $1, diperbarui_pada = NOW() WHERE id = $2',
          [initialDp, account.id]
        );
      }

      return newPo;
    });

    res.status(201).json({
      ...created,
      remaining_amount: Math.max(0, created.total_amount - created.dp_paid),
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: `Kode PO ${data.po_code} sudah terdaftar` });
    }
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows: existingRows } = await query(`SELECT ${PO_RETURNING} FROM orderan_po WHERE id = $1`, [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'PO tidak ditemukan' });
    }

    const parsed = updatePoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Data update PO tidak valid', details: parsed.error.flatten() });
    }

    const nextPo = { ...existing, ...parsed.data };
    const nextStatus = computePoStatus(nextPo.total_amount, existing.dp_paid);

    const { rows } = await query(
      `UPDATE orderan_po
       SET kode_po = $1, nama_klien = $2, telepon_klien = $3, ringkasan_pesanan = $4,
           jumlah_pcs = $5, total_tagihan = $6, jatuh_tempo = $7, status = $8, catatan = $9
       WHERE id = $10
       RETURNING ${PO_RETURNING}`,
      [
        nextPo.po_code,
        nextPo.client_name,
        nextPo.client_phone,
        nextPo.item_summary,
        nextPo.qty,
        nextPo.total_amount,
        nextPo.due_date,
        nextStatus,
        nextPo.notes,
        id,
      ]
    );

    const updated = rows[0];
    res.json({
      ...updated,
      remaining_amount: Math.max(0, updated.total_amount - updated.dp_paid),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows } = await query('DELETE FROM orderan_po WHERE id = $1 RETURNING id', [id]);
    if (!rows[0]) {
      return res.status(404).json({ error: 'PO tidak ditemukan' });
    }
    res.json({ message: 'PO berhasil dihapus', id });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/payments', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows } = await query(
      `SELECT p.id, p.po_id, p.nominal AS amount, p.jenis_pembayaran AS payment_type,
              p.akun_kas_id AS account_id, p.tanggal_bayar AS payment_date,
              p.catatan AS notes, p.dibuat_pada AS created_at, c.nama AS account_name
       FROM pembayaran_po p
       JOIN akun_kas c ON c.id = p.akun_kas_id
       WHERE p.po_id = $1
       ORDER BY p.tanggal_bayar DESC, p.id DESC`,
      [id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/payments', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows: poRows } = await query(`SELECT ${PO_RETURNING} FROM orderan_po WHERE id = $1`, [id]);
    const po = poRows[0];
    if (!po) {
      return res.status(404).json({ error: 'PO tidak ditemukan' });
    }

    const parsed = addPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Data pembayaran tidak valid', details: parsed.error.flatten() });
    }

    const data = parsed.data;
    const remaining = Math.max(0, po.total_amount - po.dp_paid);
    if (remaining <= 0) {
      return res.status(400).json({ error: 'PO ini sudah LUNAS' });
    }

    const { rows: accRows } = await query('SELECT id FROM akun_kas WHERE id = $1', [data.account_id]);
    if (!accRows[0]) {
      return res.status(404).json({ error: 'Akun kas tujuan tidak ditemukan' });
    }

    const appliedAmount = Math.min(data.amount, remaining);

    const result = await withTransaction(async (client) => {
      const newDpPaid = po.dp_paid + appliedAmount;
      const newStatus = computePoStatus(po.total_amount, newDpPaid);

      const payRes = await client.query(
        `INSERT INTO pembayaran_po (po_id, nominal, jenis_pembayaran, akun_kas_id, tanggal_bayar, catatan)
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING id, po_id, nominal AS amount, jenis_pembayaran AS payment_type,
                   akun_kas_id AS account_id, tanggal_bayar AS payment_date,
                   catatan AS notes, dibuat_pada AS created_at`,
        [id, appliedAmount, data.payment_type, data.account_id, data.payment_date, data.notes]
      );

      const updatedPoRes = await client.query(
        `UPDATE orderan_po SET dp_dibayar = $1, status = $2 WHERE id = $3 RETURNING ${PO_RETURNING}`,
        [newDpPaid, newStatus, id]
      );

      await client.query(
        'UPDATE akun_kas SET saldo = saldo + $1, diperbarui_pada = NOW() WHERE id = $2',
        [appliedAmount, data.account_id]
      );

      const updatedPo = updatedPoRes.rows[0];
      return {
        po: {
          ...updatedPo,
          remaining_amount: Math.max(0, updatedPo.total_amount - updatedPo.dp_paid),
        },
        payment: payRes.rows[0],
      };
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
