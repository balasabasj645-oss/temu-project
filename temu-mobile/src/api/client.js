// temu-mobile/src/api/client.js

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Get your computer's IP address
const getApiUrl = () => {
  if (Platform.OS === 'android') {
  return 'http://10.216.139.127:8000/api';  // Your Android emulator IP
}
return 'http://10.216.139.127:8000/api';  
};

const API_BASE_URL = getApiUrl();

console.log('API Base URL:', API_BASE_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor - add token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log(`📤 ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(`✅ ${response.status} ${response.config.url}`);
    return response;
  },
  async (error) => {
    console.error('❌ Error:', error.response?.status, error.response?.data);
    
    if (error.response?.status === 401) {
      await AsyncStorage.multiRemove(['token', 'user']);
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
export const searchViolatorByLicense = (license) => api.get(`/violators/search/license/${license}`);
export const createViolator = (data) => api.post('/violators', data);

// ==================== VEHICLES API ====================
export const getVehicles = () => api.get('/vehicles');
export const searchVehicleByPlate = (plate) => api.get(`/vehicles/search/plate/${plate}`);
export const createVehicle = (data) => api.post('/vehicles', data);

// ==================== VIOLATIONS API ====================
export const getViolations = () => api.get('/violations');

// ==================== TICKETS API ====================
export const createTicket = (data) => api.post('/tickets', data);
export const getMyTickets = () => api.get('/my-tickets');
export const getTicket = (id) => api.get(`/tickets/${id}`);

// ==================== ATTENDANCE API ====================
export const timeIn = (photoBase64, location) => api.post('/attendance/time-in', { photo: photoBase64, location });
export const timeOut = (photoBase64, location) => api.post('/attendance/time-out', { photo: photoBase64, location });
export const getTodayAttendance = () => api.get('/today-attendance');  // Changed from /attendance/today
export const getMyAttendanceHistory = () => api.get('/my-attendance-history');  // Changed from /attendance/my-history
export const getMyAttendance = () => api.get('/my-attendance');

export default api;