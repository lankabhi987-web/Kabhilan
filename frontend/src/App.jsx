import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { Landing, About, Features } from './pages/PublicPages';
import { Login, Signup, ForgotPassword } from './pages/AuthPages';
import { Dashboard, Wallet, Deposit, Withdraw, Transfer, Profile, KycUpload } from './pages/UserPages';
import { AdminDashboard, UserManagement, KycApprovals, DepositApprovals, WithdrawalApprovals, SystemLogs } from './pages/AdminPages';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/about" element={<About />} />
        <Route path="/features" element={<Features />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path="/app/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/app/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
        <Route path="/app/deposit" element={<ProtectedRoute><Deposit /></ProtectedRoute>} />
        <Route path="/app/withdraw" element={<ProtectedRoute><Withdraw /></ProtectedRoute>} />
        <Route path="/app/transfer" element={<ProtectedRoute><Transfer /></ProtectedRoute>} />
        <Route path="/app/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/app/kyc" element={<ProtectedRoute><KycUpload /></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute role="admin"><UserManagement /></ProtectedRoute>} />
        <Route path="/admin/kyc" element={<ProtectedRoute role="admin"><KycApprovals /></ProtectedRoute>} />
        <Route path="/admin/deposits" element={<ProtectedRoute role="admin"><DepositApprovals /></ProtectedRoute>} />
        <Route path="/admin/withdrawals" element={<ProtectedRoute role="admin"><WithdrawalApprovals /></ProtectedRoute>} />
        <Route path="/admin/logs" element={<ProtectedRoute role="admin"><SystemLogs /></ProtectedRoute>} />
      </Routes>
    </Layout>
  );
}
