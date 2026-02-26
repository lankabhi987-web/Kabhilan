import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  return (
    <div className="container">
      <h1>AXOPAY</h1>
      <div className="nav">
        <Link to="/">Home</Link>
        <Link to="/about">About</Link>
        <Link to="/features">Features</Link>
        {user && <Link to="/app/dashboard">Dashboard</Link>}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        {!user ? <Link to="/login">Login</Link> : <button onClick={logout}>Logout</button>}
      </div>
      {children}
    </div>
  );
}
