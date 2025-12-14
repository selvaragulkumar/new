import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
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
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = async (username, password) => {
  const formData = new FormData();
  formData.append('username', username);
  formData.append('password', password);

  const response = await api.post('/token', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return response.data;
};

export const getCurrentUser = () => api.get('/users/me');

// Quick Actions
export const getQuickActions = () => api.get('/quick-actions');

// Admin
export const createUser = (userData) => api.post('/admin/users', userData);
export const listUsers = () => api.get('/admin/users');

// Departments
export const createDepartment = (deptData) => api.post('/departments', deptData);
export const listDepartments = () => api.get('/departments');

// Employees
export const createEmployee = (empData) => api.post('/employees', empData);
export const listEmployees = () => api.get('/employees');
export const updateEmployee = (id, empData) => api.put(`/employees/${id}`, empData);
export const deleteEmployee = (id) => api.delete(`/employees/${id}`);

// Roles
export const createRole = (roleData) => api.post('/roles', roleData);
export const listRoles = () => api.get('/roles');

// Check-In/Out
export const checkIn = (location) => api.post('/employee/check-in', { location });
export const checkOut = (notes) => api.post('/employee/check-out', { notes });

// Leave Requests
export const createLeaveRequest = (leaveData) => api.post('/leave-requests', leaveData);
export const listLeaveRequests = () => api.get('/leave-requests');
export const approveLeave = (leaveId, notes) =>
  api.post(`/manager/approve-leave/${leaveId}`, { review_notes: notes });
export const rejectLeave = (leaveId, notes) =>
  api.post(`/manager/reject-leave/${leaveId}`, { review_notes: notes });

// Messages
export const sendMessage = (messageData) => api.post('/messages', messageData);
export const getMessages = () => api.get('/messages');
export const deleteMessage = (id) => api.delete(`/messages/${id}`);

// Schedules
export const getSchedules = (startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  return api.get(`/schedules?${params.toString()}`);
};
export const createSchedule = (scheduleData) => api.post('/schedules', scheduleData);
export const updateSchedule = (id, scheduleData) => api.put(`/schedules/${id}`, scheduleData);
export const deleteSchedule = (id) => api.delete(`/schedules/${id}`);
export const generateSchedule = (startDate, endDate) => {
  const params = new URLSearchParams();
  params.append('start_date', startDate);
  params.append('end_date', endDate);
  return api.post(`/schedules/generate?${params.toString()}`);
};

// Attendance
export const getAttendance = (startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  return api.get(`/attendance?${params.toString()}`);
};

// Notifications
export const getNotifications = (unreadOnly = false) => {
  const params = new URLSearchParams();
  if (unreadOnly) params.append('unread_only', 'true');
  return api.get(`/notifications?${params.toString()}`);
};
export const markNotificationRead = (notificationId) =>
  api.post(`/notifications/${notificationId}/mark-read`);
export const markAllNotificationsRead = () => api.post('/notifications/mark-all-read');
export const deleteNotification = (notificationId) =>
  api.delete(`/notifications/${notificationId}`);

export default api;
