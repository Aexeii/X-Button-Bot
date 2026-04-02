// src/lib/api.js - Axios API client with interceptors
import axios from 'axios';

const api = axios.create({
  baseURL: '',  // Uses Vite proxy in dev, relative paths in prod
  withCredentials: true,  // Send session cookies
  timeout: 30000,
});

// Response interceptor: handle 401 globally
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login if not authenticated
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default api;
