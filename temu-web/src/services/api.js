import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: false,
  timeout: 30000,
});

// Request interceptor - add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH API ====================
export const login = (email, password) => api.post('/login', { email, password });
export const logout = () => api.post('/logout');
export const getProfile = () => api.get('/profile');

// ==================== VIOLATORS API ====================
export const getViolators = () => api.get('/violators');
export const getViolator = (id) => api.get(`/violators/${id}`);
export const createViolator = (data) => api.post('/violators', data);
export const updateViolator = (id, data) => api.put(`/violators/${id}`, data);
export const deleteViolator = (id) => api.delete(`/violators/${id}`);
export const searchViolatorByLicense = (license) => api.get(`/violators/search/license/${license}`);

// ==================== VEHICLES API ====================
export const getVehicles = () => api.get('/vehicles');
export const getVehicle = (id) => api.get(`/vehicles/${id}`);
export const createVehicle = (data) => api.post('/vehicles', data);
export const updateVehicle = (id, data) => api.put(`/vehicles/${id}`, data);
export const deleteVehicle = (id) => api.delete(`/vehicles/${id}`);
export const searchVehicleByPlate = (plate) => api.get(`/vehicles/search/plate/${plate}`);

// ==================== VIOLATION TYPES API ====================
export const getViolations = () => api.get('/violations');
export const getViolation = (id) => api.get(`/violations/${id}`);
export const createViolation = (data) => api.post('/violations', data);
export const updateViolation = (id, data) => api.put(`/violations/${id}`, data);
export const deleteViolation = (id) => api.delete(`/violations/${id}`);

// ==================== TICKETS API ====================
export const getTickets = () => api.get('/tickets');
export const getTicket = (id) => api.get(`/tickets/${id}`);
export const getTicketStatistics = () => api.get('/tickets/statistics');
export const createTicket = (data) => api.post('/tickets', data);
export const updateTicketStatus = (id, status) => api.put(`/tickets/${id}/status`, { status });
export const deleteTicket = (id) => api.delete(`/tickets/${id}`);
export const getMyTickets = () => api.get('/my-tickets');
export const searchTickets = (params) => api.get('/tickets/search', { params });

// ==================== USERS API (Admin only) ====================
export const getUsers = () => api.get('/users');
export const getUser = (id) => api.get(`/users/${id}`);
export const createUser = (data) => api.post('/users', data);
export const updateUser = (id, data) => api.put(`/users/${id}`, data);
export const deleteUser = (id) => api.delete(`/users/${id}`);
export const toggleUserStatus = (id) => api.put(`/users/${id}/toggle-status`);
export const resetUserPassword = (id) => api.post(`/users/${id}/reset-password`);

export const getTodayReport = () => api.get('/reports/today');
export const getWeeklyReport = (params) => api.get('/reports/weekly', { params });
export const exportReport = (params) => api.get('/reports/export', { params, responseType: 'blob' });

export default api;