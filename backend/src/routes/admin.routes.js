import { Router } from 'express';
import { body } from 'express-validator';
import { prisma } from '../config/prisma.js';
import { authRequired, requireRole } from '../middleware/auth.js';
import { validate } from '../utils/validators.js';

const router = Router();
router.use(authRequired, requireRole('admin'));

const logAction = (adminId, action, targetUser, details) =>
  prisma.adminLog.create({ data: { adminId, action, targetUser, details } });

router.get('/dashboard', async (req, res) => {
  const [totalUsers, totalDeposits, totalWithdrawals, totalWalletBalance, pendingRequests] = await Promise.all([
    prisma.user.count(),
    prisma.deposit.aggregate({ _sum: { amount: true }, where: { status: 'approved' } }),
    prisma.withdrawal.aggregate({ _sum: { amount: true }, where: { status: 'approved' } }),
    prisma.wallet.aggregate({ _sum: { balance: true } }),
    Promise.all([
      prisma.deposit.count({ where: { status: 'pending' } }),
      prisma.withdrawal.count({ where: { status: 'pending' } }),
      prisma.kYC.count({ where: { status: 'pending' } })
    ])
  ]);

  res.json({
    totalUsers,
    totalDeposits: totalDeposits._sum.amount || 0,
    totalWithdrawals: totalWithdrawals._sum.amount || 0,
    totalWalletBalance: totalWalletBalance._sum.balance || 0,
    pendingRequests: {
      deposits: pendingRequests[0],
      withdrawals: pendingRequests[1],
      kyc: pendingRequests[2]
    }
  });
});

router.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({ include: { wallet: true }, orderBy: { createdAt: 'desc' } });
  res.json(users);
});

router.patch('/users/:id', [
  body('status').optional().isIn(['active', 'frozen']),
  body('kycStatus').optional().isIn(['pending', 'approved', 'rejected']),
  body('name').optional().isString()
], validate, async (req, res) => {
  const updated = await prisma.user.update({ where: { id: req.params.id }, data: req.body });
  await logAction(req.user.id, 'update_user', req.params.id, req.body);
  res.json(updated);
});

router.post('/users/:id/adjust-balance', [body('amount').isFloat(), body('reason').isString()], validate, async (req, res) => {
  const { amount, reason } = req.body;
  await prisma.$transaction(async (tx) => {
    await tx.wallet.update({ where: { userId: req.params.id }, data: { balance: { increment: amount } } });
    await tx.transaction.create({
      data: {
        userId: req.params.id,
        type: 'adjustment',
        amount: Math.abs(amount),
        status: 'approved',
        referenceId: `admin_adjust:${req.user.id}`,
        metadata: { reason, signedAmount: amount }
      }
    });
  });

  await logAction(req.user.id, 'adjust_balance', req.params.id, { amount, reason });
  res.json({ message: 'Balance adjusted' });
});

router.get('/kyc', async (_req, res) => {
  const records = await prisma.kYC.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' } });
  res.json(records);
});

router.patch('/kyc/:id', [body('status').isIn(['approved', 'rejected'])], validate, async (req, res) => {
  const status = req.body.status;
  const kyc = await prisma.kYC.update({ where: { id: req.params.id }, data: { status, reviewedBy: req.user.id } });
  await prisma.user.update({ where: { id: kyc.userId }, data: { kycStatus: status } });
  await logAction(req.user.id, 'review_kyc', kyc.userId, { kycId: kyc.id, status });
  res.json(kyc);
});

router.get('/deposits', async (_req, res) => {
  const deposits = await prisma.deposit.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' } });
  res.json(deposits);
});

router.patch('/deposits/:id', [body('status').isIn(['approved', 'failed', 'rejected'])], validate, async (req, res) => {
  const deposit = await prisma.deposit.findUnique({ where: { id: req.params.id } });
  if (!deposit) return res.status(404).json({ message: 'Deposit not found' });

  if (deposit.status !== 'pending') return res.status(400).json({ message: 'Deposit already processed' });

  const status = req.body.status;
  await prisma.$transaction(async (tx) => {
    await tx.deposit.update({ where: { id: deposit.id }, data: { status } });
    await tx.transaction.create({
      data: { userId: deposit.userId, type: 'deposit', amount: deposit.amount, status, referenceId: deposit.gatewayRef || deposit.id }
    });

    if (status === 'approved' || status === 'success') {
      await tx.wallet.update({ where: { userId: deposit.userId }, data: { balance: { increment: deposit.amount } } });
    }
  });

  await logAction(req.user.id, 'review_deposit', deposit.userId, { depositId: deposit.id, status });
  res.json({ message: 'Deposit updated' });
});

router.get('/withdrawals', async (_req, res) => {
  const withdrawals = await prisma.withdrawal.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' } });
  res.json(withdrawals);
});

router.patch('/withdrawals/:id', [body('status').isIn(['approved', 'rejected'])], validate, async (req, res) => {
  const wd = await prisma.withdrawal.findUnique({ where: { id: req.params.id } });
  if (!wd) return res.status(404).json({ message: 'Withdrawal not found' });
  if (wd.status !== 'pending') return res.status(400).json({ message: 'Already processed' });

  const status = req.body.status;
  await prisma.$transaction(async (tx) => {
    await tx.withdrawal.update({ where: { id: wd.id }, data: { status, processedByAdmin: req.user.id } });

    if (status === 'approved') {
      await tx.wallet.update({ where: { userId: wd.userId }, data: { balance: { decrement: wd.amount } } });
    }

    await tx.transaction.updateMany({ where: { referenceId: wd.id, type: 'withdraw', status: 'pending' }, data: { status } });
  });

  await logAction(req.user.id, 'review_withdrawal', wd.userId, { withdrawalId: wd.id, status });
  res.json({ message: 'Withdrawal updated' });
});

router.post('/users/:id/reset-password', [body('newPassword').isLength({ min: 8 })], validate, async (req, res) => {
  const bcrypt = await import('bcryptjs');
  const passwordHash = await bcrypt.default.hash(req.body.newPassword, 12);
  await prisma.user.update({ where: { id: req.params.id }, data: { passwordHash } });
  await logAction(req.user.id, 'reset_password', req.params.id, {});
  res.json({ message: 'Password reset complete' });
});

router.post('/notifications', [body('targetUser').optional().isUUID(), body('message').isString()], validate, async (req, res) => {
  await logAction(req.user.id, 'send_notification', req.body.targetUser || null, { message: req.body.message });
  res.json({ message: 'Notification queued (prototype via admin logs)' });
});

router.post('/manual-transaction', [
  body('userId').isUUID(),
  body('type').isIn(['deposit', 'withdraw', 'transfer_in', 'transfer_out', 'adjustment']),
  body('amount').isFloat({ gt: 0 }),
  body('status').isIn(['pending', 'approved', 'rejected', 'success', 'failed'])
], validate, async (req, res) => {
  const tx = await prisma.transaction.create({ data: req.body });
  await logAction(req.user.id, 'manual_transaction', req.body.userId, req.body);
  res.status(201).json(tx);
});

router.get('/logs', async (_req, res) => {
  const logs = await prisma.adminLog.findMany({ include: { admin: true }, orderBy: { timestamp: 'desc' } });
  res.json(logs);
});

export default router;
