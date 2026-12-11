import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
});

function detectClientDeviceCategory() {
  const ua = navigator.userAgent || '';
  const width = window.innerWidth || screen.width || 1280;
  if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || width < 768) {
    return 'mobile';
  }
  if (width <= 1440) {
    return 'laptop';
  }
  return 'desktop';
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('x_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['x-device-category'] = detectClientDeviceCategory();
  config.headers['x-screen-width'] = String(window.innerWidth || screen.width || 1280);
  return config;
});

export default api;
