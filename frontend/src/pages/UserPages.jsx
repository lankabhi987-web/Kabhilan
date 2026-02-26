import { useEffect, useState } from 'react';
import api from '../services/api';

export function Dashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/user/dashboard').then((r) => setData(r.data)); }, []);
  if (!data) return <div className="card">Loading...</div>;
  return <div className="grid"><div className="card"><h3>Balance</h3><p>₹{Number(data.wallet?.balance || 0).toFixed(2)}</p></div><div className="card"><h3>KYC</h3><p>{data.user.kycStatus}</p></div><div className="card"><h3>Pending</h3><p>D:{data.pendingRequests.deposits} W:{data.pendingRequests.withdrawals}</p></div></div>;
}

export function Wallet() {
  const [tx, setTx] = useState([]);
  useEffect(() => { api.get('/user/transactions').then((r) => setTx(r.data)); }, []);
  return <div className="card"><h2>Transactions</h2>{tx.map((t) => <p key={t.id}>{t.type} | ₹{t.amount} | {t.status}</p>)}</div>;
}

export const Deposit = () => <ActionForm title="Deposit" fields={[{ name: 'amount' }, { name: 'paymentMethod' }]} endpoint="/user/deposit" defaults={{ paymentMethod: 'razorpay' }} />;
export const Withdraw = () => <ActionForm title="Withdraw" fields={[{ name: 'amount' }, { name: 'bankDetails' }, { name: 'upiId' }]} endpoint="/user/withdraw" />;
export const Transfer = () => <ActionForm title="Transfer" fields={[{ name: 'recipientEmail' }, { name: 'amount' }]} endpoint="/user/transfer" />;
export const KycUpload = () => <ActionForm title="KYC Upload" fields={[{ name: 'documentUrl' }, { name: 'selfieUrl' }]} endpoint="/user/kyc" />;

function ActionForm({ title, fields, endpoint, defaults = {} }) {
  const [form, setForm] = useState(defaults);
  return <form className="card" onSubmit={async (e) => { e.preventDefault(); await api.post(endpoint, form); alert(`${title} submitted`); }}><h2>{title}</h2>{fields.map((f) => <input key={f.name} placeholder={f.name} defaultValue={defaults[f.name] || ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />)}<button>Submit</button></form>;
}

export const Profile = () => <div className="card"><h2>Profile</h2><p>Use admin/user APIs for profile edits in this prototype.</p></div>;
