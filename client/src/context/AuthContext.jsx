import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { SERVER_URL } from '../config';

const AuthContext = createContext();

const DEFAULT_GUEST_AVATAR =
  import.meta.env.VITE_DEFAULT_AVATAR_URL ||
  `${import.meta.env.VITE_SUPABASE_URL || ''}/storage/v1/object/public/${
    import.meta.env.VITE_SUPABASE_BUCKET || 'uno-avatars'
  }/default_avatar.png`;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('uno_token') || null);
  const [loading, setLoading] = useState(true);

  const authApi = axios.create({
    baseURL: `${SERVER_URL}/api`,
  });

  authApi.interceptors.request.use((config) => {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  useEffect(() => {
    async function loadUser() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authApi.get('/auth/me');
        setUser(res.data.user);
      } catch (err) {
        console.error('Failed to load user session:', err);
        logout();
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await axios.post(`${SERVER_URL}/api/auth/login`, { email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('uno_token', newToken);
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (username, email, password) => {
    const res = await axios.post(`${SERVER_URL}/api/auth/register`, { username, email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('uno_token', newToken);
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const loginAsGuest = (username) => {
    const guestUser = {
      _id: `guest_${Date.now()}`,
      username: username || `Player_${Math.floor(1000 + Math.random() * 9000)}`,
      avatarUrl: DEFAULT_GUEST_AVATAR,
      isGuest: true,
    };
    setUser(guestUser);
    return guestUser;
  };

  const updateUser = (updatedFields) => {
    setUser((prev) => ({ ...prev, ...updatedFields }));
  };

  const logout = () => {
    localStorage.removeItem('uno_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        loginAsGuest,
        updateUser,
        logout,
        authApi,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}