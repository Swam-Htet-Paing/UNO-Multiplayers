import axios from 'axios';
import { SERVER_URL } from '../config';

const api = axios.create({
  baseURL: `${SERVER_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Automatically attach JWT token if present
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('uno_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Global error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if unauthorized / expired
      sessionStorage.removeItem('uno_token');
    }
    return Promise.reject(error);
  }
);

/* ==========================================================================
   API Service Endpoints
   ========================================================================== */

// --- Auth Endpoints ---
export const loginUser = async (email, password) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const registerUser = async (username, email, password) => {
  const response = await api.post('/auth/register', { username, email, password });
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// --- Object Storage (Avatar Upload) Endpoints ---
export const uploadAvatar = async (userId, file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  formData.append('userId', userId);

  // Do NOT set Content-Type by hand: the browser must add the multipart boundary itself.
  const response = await api.post('/upload/avatar', formData, {
    headers: { 'Content-Type': undefined },
  });
  return response.data; // Returns { success: true, avatarUrl: "..." }
};

// --- Leaderboard & Stats Endpoints ---
export const getLeaderboard = async () => {
  const response = await api.get('/stats/leaderboard');
  return response.data;
};

export const getUserMatchHistory = async (userId) => {
  const response = await api.get(`/stats/history/${userId}`);
  return response.data;
};

export default api;