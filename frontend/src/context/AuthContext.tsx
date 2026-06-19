import React, { createContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';

interface AuthContextProps {
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  register: (username: string, password: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);

  // Load token from session storage on mount
  useEffect(() => {
  const stored = sessionStorage.getItem('authToken');
  if (stored) {
    setToken(stored);
    axios.defaults.headers.common['Authorization'] = `Bearer ${stored}`;
  }
}, []);

  const login = async (username: string, password: string) => {
    // FastAPI expects form data for OAuth2PasswordRequestForm
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);
    try {
      const response = await axios.post('/api/auth/login', params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      const jwt = response.data.access_token;
      setToken(jwt);
      sessionStorage.setItem('authToken', jwt);
      axios.defaults.headers.common['Authorization'] = `Bearer ${jwt}`;
    } catch (err) {
      console.error('Login failed:', err);
      throw err;
    }
  };

  const register = async (username: string, password: string) => {
    try {
      await axios.post('/api/auth/register', { username, password, is_admin: false });
      // After successful registration, auto-login using the credentials
      await login(username, password);
    } catch (err) {
      console.error('Registration failed:', err);
      throw err;
    }
  };

  const logout = () => {
    setToken(null);
    sessionStorage.removeItem('authToken');
    delete axios.defaults.headers.common['Authorization'];
  };

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider value={{ token, login, logout, isAuthenticated, register }}>
      {children}
    </AuthContext.Provider>
  );
}
