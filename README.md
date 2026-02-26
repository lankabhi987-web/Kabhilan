# AXOPAY - India-Compliant Fintech Wallet Prototype

AXOPAY is a full-stack wallet platform prototype focused on Indian compliance constraints:
- No ROI/investment claims
- No MLM/binary income logic
- Wallet-only usage: payments, transfers, merchant-style deposits and withdrawals
- KYC required before withdrawal
- Admin approval required for deposit verification and withdrawals

## Tech Stack
- Frontend: React + Vite (dark fintech UI)
- Backend: Node.js + Express REST API
- Database: PostgreSQL with Prisma ORM
- Auth: JWT + bcrypt + OTP reset flow

## Modules
- **Authentication**: signup/login, forgot password, OTP verification, JWT session
- **KYC**: upload ID + selfie, pending/approved/rejected flow
- **Wallet**: balances, transfers, transactions
- **Deposits**: gateway-ready placeholders for Razorpay, Cashfree, PayU, PhonePe PG
- **Withdrawals**: KYC-gated request, admin approval before deduction, payout-ready design
- **Admin Panel**:
  - dashboard analytics
  - user control (freeze/unfreeze, edit, reset password)
  - wallet adjustment (+/-)
  - KYC/deposit/withdrawal approvals
  - manual transactions and system logs

## Run Backend
```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

## Run Frontend
```bash
cd frontend
npm install
npm run dev
```

## API Summary
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/forgot-password`
- `POST /api/auth/verify-otp-reset`
- `GET /api/user/dashboard`
- `POST /api/user/kyc`
- `POST /api/user/deposit`
- `POST /api/user/withdraw`
- `POST /api/user/transfer`
- `GET /api/user/transactions`
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id`
- `POST /api/admin/users/:id/adjust-balance`
- `POST /api/admin/users/:id/reset-password`
- `GET/PATCH /api/admin/kyc`
- `GET/PATCH /api/admin/deposits`
- `GET/PATCH /api/admin/withdrawals`
- `POST /api/admin/manual-transaction`
- `POST /api/admin/notifications`
- `GET /api/admin/logs`

## Compliance Notes
- Prototype stores KYC URLs; production should use secure object storage + encrypted metadata.
- OTP is surfaced in API response for local testing only.
- Payment/payout methods are placeholders and ready for provider SDK integration.
