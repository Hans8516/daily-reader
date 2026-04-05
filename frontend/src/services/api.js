import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);

// Documents
export const getDocuments = () => api.get('/documents');
export const uploadDocument = (formData) =>
  api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
export const getCurrentChunk = (id) => api.get(`/documents/${id}/current`);
export const markAsRead = (id) => api.post(`/documents/${id}/mark-read`);
export const prevChunk = (id) => api.post(`/documents/${id}/prev`);
export const deleteDocument = (id) => api.delete(`/documents/${id}`);
export const retrySummary = (id) => api.post(`/documents/${id}/retry-summary`);
export const getProgress = (id) => api.get(`/documents/${id}/progress`);

export default api;
