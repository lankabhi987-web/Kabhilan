import { useEffect, useState } from 'react';
import api from '../services/api';

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get('/admin/dashboard').then((r) => setStats(r.data)); }, []);
  if (!stats) return <div className="card">Loading...</div>;
  return <div className="grid">{Object.entries(stats).map(([k, v]) => <div key={k} className="card"><h3>{k}</h3><pre>{JSON.stringify(v, null, 2)}</pre></div>)}</div>;
}

export const UserManagement = () => <SimpleData endpoint="/admin/users" title="User Management" />;
export const KycApprovals = () => <SimpleData endpoint="/admin/kyc" title="KYC Approvals" />;
export const DepositApprovals = () => <SimpleData endpoint="/admin/deposits" title="Deposit Approvals" />;
export const WithdrawalApprovals = () => <SimpleData endpoint="/admin/withdrawals" title="Withdrawal Approvals" />;
export const SystemLogs = () => <SimpleData endpoint="/admin/logs" title="System Logs" />;

function SimpleData({ endpoint, title }) {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get(endpoint).then((r) => setRows(r.data)); }, [endpoint]);
  return <div className="card"><h2>{title}</h2><pre>{JSON.stringify(rows, null, 2)}</pre></div>;
}
