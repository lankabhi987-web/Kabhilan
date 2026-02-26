import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const { login } = useAuth();
  const nav = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    const { data } = await api.post('/auth/login', form);
    login(data);
    nav(data.user.role === 'admin' ? '/admin' : '/app/dashboard');
  };

  return <form className="card" onSubmit={onSubmit}><h2>Login</h2><input placeholder="Email" onChange={(e) => setForm({ ...form, email: e.target.value })} /><input type="password" placeholder="Password" onChange={(e) => setForm({ ...form, password: e.target.value })} /><button>Login</button></form>;
}

export function Signup() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const nav = useNavigate();
  const { login } = useAuth();

  const submit = async (e) => {
    e.preventDefault();
    const { data } = await api.post('/auth/signup', form);
    login(data);
    nav('/app/dashboard');
  };

  return <form className="card" onSubmit={submit}><h2>Signup</h2>{['name', 'email', 'phone', 'password'].map((f) => <input key={f} type={f === 'password' ? 'password' : 'text'} placeholder={f} onChange={(e) => setForm({ ...form, [f]: e.target.value })} />)}<button>Create Account</button></form>;
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [otpData, setOtpData] = useState({ otp: '', newPassword: '' });
  const [serverOtp, setServerOtp] = useState('');

  return <div className="card"><h2>Forgot Password</h2><button onClick={async () => { const { data } = await api.post('/auth/forgot-password', { email }); setServerOtp(data.otp || ''); }}>Generate OTP</button><input placeholder="Email" onChange={(e) => setEmail(e.target.value)} /><input placeholder="OTP" onChange={(e) => setOtpData({ ...otpData, otp: e.target.value })} /><input type="password" placeholder="New password" onChange={(e) => setOtpData({ ...otpData, newPassword: e.target.value })} /><button onClick={async () => { await api.post('/auth/verify-otp-reset', { email, ...otpData }); alert('Password reset done'); }}>Reset Password</button>{serverOtp && <p>Prototype OTP: {serverOtp}</p>}</div>;
}
