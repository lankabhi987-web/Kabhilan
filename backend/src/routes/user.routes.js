import { Router } from 'express';
import { body } from 'express-validator';
import { prisma } from '../config/prisma.js';
import { authRequired } from '../middleware/auth.js';
import { validate } from '../utils/validators.js';
import { paymentGateways } from '../services/gateway.service.js';

const router = Router();
router.use(authRequired);

router.get('/dashboard', async (req, res) => {
  const [wallet, txns, withdrawals, deposits] = await Promise.all([
    prisma.wallet.findUnique({ where: { userId: req.user.id } }),
    prisma.transaction.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.withdrawal.count({ where: { userId: req.user.id, status: 'pending' } }),
    prisma.deposit.count({ where: { userId: req.user.id, status: 'pending' } })
  ]);

  res.json({
    user: { id: req.user.id, name: req.user.name, kycStatus: req.user.kycStatus, status: req.user.status },
    wallet,
    pendingRequests: { withdrawals, deposits },
    recentTransactions: txns
  });
});

router.post('/kyc', [body('documentUrl').isURL(), body('selfieUrl').isURL()], validate, async (req, res) => {
  const kyc = await prisma.$transaction(async (tx) => {
    const created = await tx.kYC.create({
      data: { userId: req.user.id, documentUrl: req.body.documentUrl, selfieUrl: req.body.selfieUrl, status: 'pending' }
    });
    await tx.user.update({ where: { id: req.user.id }, data: { kycStatus: 'pending' } });
    return created;
  });

  res.status(201).json(kyc);
});

router.post('/deposit', [
  body('amount').isFloat({ gt: 0 }),
  body('paymentMethod').isIn(['razorpay', 'cashfree', 'payu', 'phonepe'])
], validate, async (req, res) => {
  const { amount, paymentMethod } = req.body;
  const deposit = await prisma.deposit.create({ data: { userId: req.user.id, amount, paymentMethod, status: 'pending' } });
  const gateway = await paymentGateways[paymentMethod](deposit);

  await prisma.deposit.update({ where: { id: deposit.id }, data: { gatewayRef: gateway.gatewayRef } });

  res.status(201).json({ ...deposit, gatewayRef: gateway.gatewayRef, message: 'Deposit created. Awaiting admin verification.' });
});

router.post('/withdraw', [
  body('amount').isFloat({ gt: 0 }),
  body('bankDetails').optional().isString(),
  body('upiId').optional().isString()
], validate, async (req, res) => {
  if (req.user.kycStatus !== 'approved') return res.status(403).json({ message: 'KYC approval required for withdrawals' });

  const wallet = await prisma.wallet.findUnique({ where: { userId: req.user.id } });
  if (!wallet || Number(wallet.balance) < Number(req.body.amount)) return res.status(400).json({ message: 'Insufficient balance' });

  const withdrawal = await prisma.withdrawal.create({
    data: {
      userId: req.user.id,
      amount: req.body.amount,
      bankDetails: req.body.bankDetails,
      upiId: req.body.upiId,
      status: 'pending'
    }
  });

  await prisma.transaction.create({
    data: {
      userId: req.user.id,
      type: 'withdraw',
      amount: req.body.amount,
      status: 'pending',
      referenceId: withdrawal.id
    }
  });

  res.status(201).json({ message: 'Withdrawal request submitted for admin review', withdrawal });
});

router.post('/transfer', [
  body('recipientEmail').isEmail(),
  body('amount').isFloat({ gt: 0 })
], validate, async (req, res) => {
  const { recipientEmail, amount } = req.body;
  if (recipientEmail === req.user.email) return res.status(400).json({ message: 'Cannot transfer to self' });

  const recipient = await prisma.user.findUnique({ where: { email: recipientEmail } });
  if (!recipient) return res.status(404).json({ message: 'Recipient not found' });

  try {
    await prisma.$transaction(async (tx) => {
      const senderWallet = await tx.wallet.findUnique({ where: { userId: req.user.id } });
      if (!senderWallet || Number(senderWallet.balance) < Number(amount)) throw new Error('Insufficient balance');

      await tx.wallet.update({ where: { userId: req.user.id }, data: { balance: { decrement: amount } } });
      await tx.wallet.update({ where: { userId: recipient.id }, data: { balance: { increment: amount } } });

      await tx.transaction.createMany({
        data: [
          { userId: req.user.id, type: 'transfer_out', amount, status: 'success', referenceId: recipient.id },
          { userId: recipient.id, type: 'transfer_in', amount, status: 'success', referenceId: req.user.id }
        ]
      });
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  res.json({ message: 'Transfer completed' });
});

router.get('/transactions', async (req, res) => {
  const transactions = await prisma.transaction.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
  res.json(transactions);
});

export default router;
