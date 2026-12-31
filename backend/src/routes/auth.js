import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { query } from '../db/index.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(4, 'Password minimal 4 karakter'),
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Email dan password wajib diisi dengan benar' });
    }

    const { email, password } = parsed.data;
    const { rows } = await query(
      'SELECT id, nama AS name, email, kata_sandi, peran AS role FROM pengguna_admin WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email]
    );
    const user = rows[0];

    if (!user || user.kata_sandi !== password) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }

    const token = crypto.randomBytes(24).toString('hex');
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
