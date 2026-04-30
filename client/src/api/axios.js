import axios from 'axios';
import { getMessageApi } from '../utils/messageApi';

const API = axios.create({ baseURL: '/api' });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    } else if (!error.config?.skipErrorToast) {
      const serverMsg = error.response?.data?.message || error.response?.data?.error;
      const text = serverMsg || error.message || 'Request failed';
      getMessageApi().error(status ? `${status}: ${text}` : text);
    }
    return Promise.reject(error);
  }
);

export default API;
