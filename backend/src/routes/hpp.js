import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { computeHppMetrics } from '../utils/calculations.js';

const router = Router();

const HPP_RETURNING = `
  id, nama_batch AS batch_name, kode_po AS po_code, jumlah_pcs AS qty,
  biaya_kaos_pcs AS blank_cost_per_pcs, biaya_tinta_screen_pcs AS ink_screen_cost_per_pcs,
  biaya_upah_pcs AS labor_cost_per_pcs, biaya_packing_pcs AS packaging_cost_per_pcs,
  harga_jual_pcs AS selling_price_per_pcs, hpp_per_pcs, total_modal AS total_cost,
  total_omzet AS total_revenue, laba_bersih AS net_profit, persen_margin AS margin_percent,
  label_status AS status_label, dibuat_pada AS created_at
`;

const createHppSchema = z.object({
  batch_name: z.string().trim().min(2),
  po_code: z.string().trim().optional().default(''),
  qty: z.coerce.number().int().positive(),
  blank_cost_per_pcs: z.coerce.number().int().min(0),
  ink_screen_cost_per_pcs: z.coerce.number().int().min(0),
  labor_cost_per_pcs: z.coerce.number().int().min(0),
  packaging_cost_per_pcs: z.coerce.number().int().min(0),
  selling_price_per_pcs: z.coerce.number().int().positive(),
});

async function generateAutoHppPoCode() {
  const { rows: poRows } = await query('SELECT kode_po FROM orderan_po');
  const { rows: hppRows } = await query('SELECT kode_po FROM riwayat_hpp');
  const all = [...poRows, ...hppRows];
  let maxSeq = all.length;
  for (const r of all) {
    const match = String(r.kode_po || '').match(/RS-2012-(\d+)/i);
    if (match) {
      const n = Number(match[1]);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return `RS-2012-${String(maxSeq + 1).padStart(3, '0')}`;
}

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(`SELECT ${HPP_RETURNING} FROM riwayat_hpp ORDER BY id DESC`);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = createHppSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Input kalkulasi HPP tidak valid', details: parsed.error.flatten() });
    }

    const d = parsed.data;
    const finalPoCode =
      d.po_code && d.po_code.trim() && d.po_code.trim().toUpperCase() !== 'RS-2012-NEW'
        ? d.po_code.trim().toUpperCase()
        : await generateAutoHppPoCode();
    const metrics = computeHppMetrics(d);

    const { rows } = await query(
      `INSERT INTO riwayat_hpp (
        nama_batch, kode_po, jumlah_pcs, biaya_kaos_pcs, biaya_tinta_screen_pcs,
        biaya_upah_pcs, biaya_packing_pcs, harga_jual_pcs,
        hpp_per_pcs, total_modal, total_omzet, laba_bersih, persen_margin, label_status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING ${HPP_RETURNING}`,
      [
        d.batch_name,
        finalPoCode,
        d.qty,
        d.blank_cost_per_pcs,
        d.ink_screen_cost_per_pcs,
        d.labor_cost_per_pcs,
        d.packaging_cost_per_pcs,
        d.selling_price_per_pcs,
        metrics.hpp_per_pcs,
        metrics.total_cost,
        metrics.total_revenue,
        metrics.net_profit,
        metrics.margin_percent,
        metrics.status_label,
      ]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows } = await query('DELETE FROM riwayat_hpp WHERE id = $1 RETURNING id', [id]);
    if (!rows[0]) {
      return res.status(404).json({ error: 'Riwayat HPP tidak ditemukan' });
    }
    res.json({ message: 'Batch HPP dihapus', id });
  } catch (err) {
    next(err);
  }
});

export default router;
