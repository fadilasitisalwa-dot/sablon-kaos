import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';

const router = Router();

const INV_RETURNING = `
  id, kode_sku AS sku, nama_barang AS name, kategori AS category,
  stok AS stock, satuan AS unit, stok_minimum AS min_stock,
  harga_satuan AS unit_price, diperbarui_pada AS updated_at
`;

const inventorySchema = z.object({
  sku: z.string().trim().optional().default(''),
  name: z.string().trim().min(2),
  category: z.string().trim().min(2),
  stock: z.coerce.number().int().min(0),
  unit: z.string().trim().min(1),
  min_stock: z.coerce.number().int().min(0),
  unit_price: z.coerce.number().int().min(0),
});

async function generateAutoSku(category) {
  const words = String(category || 'BRG')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const prefix =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : (words[0] || 'BRG').slice(0, 3).toUpperCase();
  const { rows: countRows } = await query('SELECT COUNT(*)::int AS cnt FROM stok_gudang');
  let seq = (countRows[0]?.cnt || 0) + 1;
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  while (true) {
    const check = await query('SELECT 1 FROM stok_gudang WHERE kode_sku = $1', [candidate]);
    if (check.rows.length === 0) break;
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

const adjustSchema = z.object({
  delta: z.coerce.number().int(),
});

const DEFAULT_CATEGORIES = [
  'Kaos Polos',
  'Tinta & Obat',
  'Plastik & Packing',
  'Screen & Aksesori',
];

router.get('/categories', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT DISTINCT kategori AS category FROM stok_gudang ORDER BY kategori ASC');
    const merged = Array.from(new Set([...DEFAULT_CATEGORIES, ...rows.map((r) => r.category)]));
    res.json(merged);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { category, status } = req.query;
    let sql = `SELECT ${INV_RETURNING} FROM stok_gudang WHERE 1=1`;
    const params = [];

    if (category && category !== 'ALL') {
      params.push(category);
      sql += ` AND kategori = $${params.length}`;
    }

    sql += ' ORDER BY (stok <= stok_minimum) DESC, nama_barang ASC';
    const { rows: rawRows } = await query(sql, params);
    let rows = rawRows.map((item) => ({
      ...item,
      total_value: item.stock * item.unit_price,
      stock_status: item.stock <= item.min_stock ? 'MENIPIS' : 'AMAN',
    }));

    if (status === 'MENIPIS') {
      rows = rows.filter((r) => r.stock_status === 'MENIPIS');
    } else if (status === 'AMAN') {
      rows = rows.filter((r) => r.stock_status === 'AMAN');
    }

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res) => {
  const parsed = inventorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Data barang gudang tidak valid', details: parsed.error.flatten() });
  }
  const d = parsed.data;
  const finalSku =
    d.sku && d.sku.trim().length >= 2 ? d.sku.trim().toUpperCase() : await generateAutoSku(d.category);

  try {
    const { rows } = await query(
      `INSERT INTO stok_gudang (kode_sku, nama_barang, kategori, stok, satuan, stok_minimum, harga_satuan)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING ${INV_RETURNING}`,
      [finalSku, d.name, d.category, d.stock, d.unit, d.min_stock, d.unit_price]
    );
    const created = rows[0];
    res.status(201).json({
      ...created,
      total_value: created.stock * created.unit_price,
      stock_status: created.stock <= created.min_stock ? 'MENIPIS' : 'AMAN',
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: `SKU ${finalSku} sudah terdaftar` });
    }
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows: existingRows } = await query(`SELECT ${INV_RETURNING} FROM stok_gudang WHERE id = $1`, [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Barang gudang tidak ditemukan' });
    }

    const parsed = inventorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Data update tidak valid', details: parsed.error.flatten() });
    }

    const nextItem = { ...existing, ...parsed.data };
    const { rows } = await query(
      `UPDATE stok_gudang
       SET kode_sku = $1, nama_barang = $2, kategori = $3, stok = $4, satuan = $5,
           stok_minimum = $6, harga_satuan = $7, diperbarui_pada = NOW()
       WHERE id = $8
       RETURNING ${INV_RETURNING}`,
      [
        nextItem.sku,
        nextItem.name,
        nextItem.category,
        nextItem.stock,
        nextItem.unit,
        nextItem.min_stock,
        nextItem.unit_price,
        id,
      ]
    );

    const updated = rows[0];
    res.json({
      ...updated,
      total_value: updated.stock * updated.unit_price,
      stock_status: updated.stock <= updated.min_stock ? 'MENIPIS' : 'AMAN',
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/adjust', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows: existingRows } = await query(`SELECT ${INV_RETURNING} FROM stok_gudang WHERE id = $1`, [id]);
    const existing = existingRows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Barang gudang tidak ditemukan' });
    }

    const parsed = adjustSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Nilai penyesuaian stok tidak valid' });
    }

    const nextStock = Math.max(0, existing.stock + parsed.data.delta);
    const { rows } = await query(
      `UPDATE stok_gudang SET stok = $1, diperbarui_pada = NOW() WHERE id = $2 RETURNING ${INV_RETURNING}`,
      [nextStock, id]
    );

    const updated = rows[0];
    res.json({
      ...updated,
      total_value: updated.stock * updated.unit_price,
      stock_status: updated.stock <= updated.min_stock ? 'MENIPIS' : 'AMAN',
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows } = await query('DELETE FROM stok_gudang WHERE id = $1 RETURNING id', [id]);
    if (!rows[0]) {
      return res.status(404).json({ error: 'Barang gudang tidak ditemukan' });
    }
    res.json({ message: 'Barang dihapus dari gudang', id });
  } catch (err) {
    next(err);
  }
});

export default router;
