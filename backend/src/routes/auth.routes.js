import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { validate } from '../utils/validators.js';

const router = Router();

const signToken = (user) => jwt.sign({ role: user.role }, env.jwtSecret, { subject: user.id, expiresIn: env.jwtExpiresIn });

router.post('/signup', [
  body('name').isLength({ min: 2 }),
  body('email').isEmail(),
  body('phone').isLength({ min: 10 }),
  body('password').isLength({ min: 8 })
], validate, async (req, res) => {
  const { name, email, phone, password } = req.body;
  const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { phone }] } });
  if (existing) return res.status(409).json({ message: 'User already exists' });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, phone, passwordHash, wallet: { create: {} } }
  });

  return res.status(201).json({ token: signToken(user), user: { id: user.id, name: user.name, role: user.role } });
});

router.post('/login', [body('email').isEmail(), body('password').notEmpty()], validate, async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

  return res.json({ token: signToken(user), user: { id: user.id, role: user.role, name: user.name } });
});

router.post('/forgot-password', [body('email').isEmail()], validate, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (!user) return res.json({ message: 'If account exists OTP has been sent' });

  const code = String(Math.floor(100000 + Math.random() * 900000));
  await prisma.oTPCode.create({
    data: {
      userId: user.id,
      code,
      purpose: 'password_reset',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000)
    }
  });

  return res.json({ message: 'OTP generated for prototype', otp: code });
});

router.post('/verify-otp-reset', [
  body('email').isEmail(),
  body('otp').isLength({ min: 6, max: 6 }),
  body('newPassword').isLength({ min: 8 })
], validate, async (req, res) => {
  const { email, otp, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(404).json({ message: 'User not found' });

  const record = await prisma.oTPCode.findFirst({
    where: { userId: user.id, code: otp, purpose: 'password_reset', isUsed: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' }
  });

  if (!record) return res.status(400).json({ message: 'Invalid OTP' });

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } }),
    prisma.oTPCode.update({ where: { id: record.id }, data: { isUsed: true } })
  ]);

  res.json({ message: 'Password reset successful' });
});

export default router;
