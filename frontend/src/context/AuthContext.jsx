import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem('axopay_user');
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const login = (payload) => {
    localStorage.setItem('axopay_token', payload.token);
    localStorage.setItem('axopay_user', JSON.stringify(payload.user));
    setUser(payload.user);
  };

  const logout = () => {
    localStorage.removeItem('axopay_token');
    localStorage.removeItem('axopay_user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
