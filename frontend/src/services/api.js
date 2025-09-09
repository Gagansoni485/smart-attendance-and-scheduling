import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // Ensure we don't leak a stale Authorization header across logouts
      if (config.headers && 'Authorization' in config.headers) {
        delete config.headers.Authorization;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors + refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error("No refresh token found");

        const response = await api.post('/auth/refresh', { refreshToken });
        const { token } = response.data;

        // Save new token
        localStorage.setItem('token', token);
        api.defaults.headers.Authorization = `Bearer ${token}`;

        // Retry the failed request with new token
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed → force logout
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    // For other errors just reject
    return Promise.reject(error);
  }
);

// ---------- Auth API ----------
export const login = (credentials) => api.post('/auth/login', credentials);
export const register = (userData) => api.post('/auth/register', userData);
export const logout = () => api.post('/auth/logout');

// ---------- Subjects API ----------
export const getSubjects = () => api.get('/subjects');
export const createSubject = (subjectData) => api.post('/subjects', subjectData);

// ---------- Schedules API ----------
export const getTeacherSchedule = () => api.get('/schedules/teacher');
export const getStudentSchedule = () => api.get('/schedules/student');
export const createSchedule = (scheduleData) => api.post('/schedules', scheduleData);

// ---------- QR API ----------
export const generateQRCode = (scheduleId, type) =>
  api.post('/qr/generate', { scheduleId, type });
export const scanQR = (scanData) => api.post('/qr/scan', scanData);

// ---------- Attendance API ----------
export const getTeacherAttendance = () => api.get('/attendance/teacher');
export const getStudentAttendance = () => api.get('/attendance/student');
export const getClassAttendance = (scheduleId) =>
  api.get(`/attendance/schedule/${scheduleId}`);
export const getAttendanceReport = (params) => api.get('/attendance/report', { params });
export const exportAttendanceCSV = (scheduleId) => 
  api.get(`/attendance/export/${scheduleId}`, { responseType: 'blob' });

// ---------- Notifications API ----------
export const getNotifications = () => api.get('/notifications/me');
export const markNotificationAsRead = (notificationId) =>
  api.patch(`/notifications/${notificationId}/read`);

// ---------- Admin API ----------
export const getSystemStats = () => api.get('/admin/stats');
export const getRecentActivities = () => api.get('/admin/activities');
export const getUsers = (params) => api.get('/admin/users', { params });
export const exportData = (type, params) => 
  api.get(`/admin/export/${type}`, { params, responseType: 'blob' });

export default api;
