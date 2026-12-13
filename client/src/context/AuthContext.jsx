import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { SERVER_URL } from '../config';

const AuthContext = createContext();

const TOKEN_KEY = 'uno_token';
const GUEST_USER_KEY = 'uno_guest_user';

const DEFAULT_GUEST_AVATAR =
  import.meta.env.VITE_DEFAULT_AVATAR_URL ||
  `${import.meta.env.VITE_SUPABASE_URL || ''}/storage/v1/object/public/${
    import.meta.env.VITE_SUPABASE_BUCKET || 'uno-avatars'
  }/default_avatar.png`;

const getStoredGuest = () => {
  const storedGuest = sessionStorage.getItem(GUEST_USER_KEY);
  if (!storedGuest) return null;

  try {
    const guest = JSON.parse(storedGuest);
    return guest?.isGuest && typeof guest.username === 'string' ? guest : null;
  } catch {
    sessionStorage.removeItem(GUEST_USER_KEY);
    return null;
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(sessionStorage.getItem(TOKEN_KEY) || null);
  const [user, setUser] = useState(() => (token ? null : getStoredGuest()));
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

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(GUEST_USER_KEY);
    localStorage.removeItem('uno_token');
    setToken(null);
    setUser(null);
  }

  useEffect(() => {
    async function loadUser() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authApi.get('/auth/me');
        sessionStorage.removeItem(GUEST_USER_KEY);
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
    sessionStorage.setItem(TOKEN_KEY, newToken);
    sessionStorage.removeItem(GUEST_USER_KEY);
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (username, email, password) => {
    const res = await axios.post(`${SERVER_URL}/api/auth/register`, { username, email, password });
    const { token: newToken, user: userData } = res.data;
    sessionStorage.setItem(TOKEN_KEY, newToken);
    sessionStorage.removeItem(GUEST_USER_KEY);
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
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.setItem(GUEST_USER_KEY, JSON.stringify(guestUser));
    setToken(null);
    setUser(guestUser);
    return guestUser;
  };

  const updateUser = (updatedFields) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updatedUser = { ...prev, ...updatedFields };
      if (updatedUser.isGuest) {
        sessionStorage.setItem(GUEST_USER_KEY, JSON.stringify(updatedUser));
      }
      return updatedUser;
    });
  };

  const updateUsername = async (username) => {
    const res = await authApi.patch('/auth/me', { username });
    setUser(res.data.user);
    return res.data.user;
  };

  const deleteAccount = async () => {
    await authApi.delete('/auth/me');
    logout();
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
        updateUsername,
        deleteAccount,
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