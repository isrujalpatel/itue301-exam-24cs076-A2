import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => {
    const token = localStorage.getItem('medislot_token');
    const userRaw = localStorage.getItem('medislot_user');
    const user = userRaw ? JSON.parse(userRaw) : null;
    return {
      user,
      token: token || null,
      role: user?.role || null,
    };
  });

  function login(user, token) {
    localStorage.setItem('medislot_token', token);
    localStorage.setItem('medislot_user', JSON.stringify(user));
    setAuthState({
      user,
      token,
      role: user?.role || null,
    });
  }

  function logout() {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
    setAuthState({
      user: null,
      token: null,
      role: null,
    });
  }

  return (
    <AuthContext.Provider value={{ ...authState, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
