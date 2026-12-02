import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Add auth header interceptor
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('dormify_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: on 401, clear credentials, store intended target page, and redirect to /login
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('dormify_token');
      localStorage.removeItem('dormify_user');
      sessionStorage.setItem('dormify_auth_message', 'Your session has expired. Please sign in again.');
      
      if (typeof window !== 'undefined' && window.location.pathname !== '/login' && window.location.pathname !== '/') {
        const currentPath = window.location.pathname + window.location.search;
        sessionStorage.setItem('dormify_redirect_after_login', currentPath);
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const users = {
  getAll: (params) => API.get('/auth/users', { params }),
  create: (data) => API.post('/auth/users', data),
  update: (id, data) => API.put(`/auth/users/${id}`, data),
  delete: (id) => API.delete(`/auth/users/${id}`),
  approve: (residentId, data) => API.put(`/auth/residents/${residentId}/approve`, data),
  reject: (residentId, data) => API.put(`/auth/residents/${residentId}/reject`, data),
};

export const auth = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  forgotPassword: (data) => API.post('/auth/forgot-password', data),
  resetPassword: (token, data) => API.post(`/auth/reset-password/${token}`, data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/profile', data),
  changePassword: (data) => API.put('/auth/change-password', data),
};

export const rooms = {
  getAll: (params) => API.get('/rooms', { params }),
  get: (id) => API.get(`/rooms/${id}`),
  getById: (id) => API.get(`/rooms/${id}`),
  create: (data) => API.post('/rooms', data),
  update: (id, data) => API.put(`/rooms/${id}`, data),
  delete: (id) => API.delete(`/rooms/${id}`),
  assign: (id, data) => API.post(`/rooms/${id}/assign`, data),
  unassign: (id, data) => API.post(`/rooms/${id}/unassign`, data),
  move: (data) => API.post('/rooms/move', data),
  addBed: (id, data) => API.post(`/rooms/${id}/beds`, data),
  updateBed: (id, bedNumber, data) => API.put(`/rooms/${id}/beds/${bedNumber}`, data),
  deleteBed: (id, bedNumber) => API.delete(`/rooms/${id}/beds/${bedNumber}`),
};

export const roomTransfers = {
  create: (data) => API.post('/room-transfers', data),
  getMy: () => API.get('/room-transfers/my'),
  getAll: (params) => API.get('/room-transfers', { params }),
  approve: (id, data) => API.put(`/room-transfers/${id}/approve`, data),
  reject: (id, data) => API.put(`/room-transfers/${id}/reject`, data),
};

export const residents = {
  getAll: (params) => API.get('/residents', { params }),
  getById: (id) => API.get(`/residents/${id}`),
  create: (data) => API.post('/residents', data),
  update: (id, data) => API.put(`/residents/${id}`, data),
  checkIn: (id, data) => API.put(`/residents/${id}/checkin`, data),
  checkOut: (id, data) => API.put(`/residents/${id}/checkout`, data),
  getMyProfile: () => API.get('/residents/my-profile'),
};

export const payments = {
  getAll: (params) => API.get('/payments', { params }),
  getMy: () => API.get('/payments/my'),
  getDuesReport: () => API.get('/payments/dues-report'),
  generateMonthlyRent: (data) => API.post('/payments/generate-monthly-rent', data),
  getById: (id) => {
    if (!id || id === 'undefined') return Promise.reject(new Error('Payment ID is required'));
    return API.get(`/payments/${id}`);
  },
  create: (data) => API.post('/payments', data),
  record: (id, data) => {
    if (!id || id === 'undefined') return Promise.reject(new Error('Payment ID is required to record receipt'));
    return API.post(`/payments/${id}/record`, data);
  },
  updateStatus: (id, data) => {
    if (!id || id === 'undefined') return Promise.reject(new Error('Payment ID is required'));
    return API.put(`/payments/${id}/status`, data);
  },
  addCorrection: (id, data) => {
    if (!id || id === 'undefined') return Promise.reject(new Error('Payment ID is required for correction'));
    return API.post(`/payments/${id}/correction`, data);
  },
  delete: (id, force = true) => {
    if (!id || id === 'undefined') return Promise.reject(new Error('Payment ID is required to delete record'));
    return API.delete(`/payments/${id}${force ? '?force=true' : ''}`);
  },
  createOrder: (data) => API.post('/payments/create-order', data),
  verifyPayment: (data) => API.post('/payments/verify-payment', data),
};

export const razorpayApi = {
  createOrder: (data) => API.post('/create-order', data),
  verifyPayment: (data) => API.post('/verify-payment', data),
};

export const complaints = {
  getAll: (params) => API.get('/complaints', { params }),
  getMy: () => API.get('/complaints/my'),
  getById: (id) => API.get(`/complaints/${id}`),
  create: (data) => API.post('/complaints', data),
  update: (id, data) => API.put(`/complaints/${id}`, data),
  assign: (id, data) => API.put(`/complaints/${id}/assign`, data),
};

export const visitors = {
  getAll: (params) => API.get('/visitors', { params }),
  getMy: () => API.get('/visitors/my'),
  getToday: () => API.get('/visitors/today'),
  getById: (id) => API.get(`/visitors/${id}`),
  create: (data) => API.post('/visitors', data),
  update: (id, data) => API.put(`/visitors/${id}`, data),
  delete: (id) => API.delete(`/visitors/${id}`),
  clearMyAll: () => API.delete('/visitors/my/all'),
  checkOut: (id) => API.put(`/visitors/${id}/checkout`),
  approve: (id, data) => API.put(`/visitors/${id}/approve`, data),
  reject: (id, data) => API.put(`/visitors/${id}/reject`, data),
};

export const notices = {
  getAll: (params) => API.get('/notices', { params }),
  getById: (id) => API.get(`/notices/${id}`),
  create: (data) => API.post('/notices', data),
  update: (id, data) => API.put(`/notices/${id}`, data),
  delete: (id) => API.delete(`/notices/${id}`),
  markAsRead: (id) => API.put(`/notices/${id}/read`),
  markAllAsRead: () => API.post('/notices/mark-all-read'),
};

export const mess = {
  getMenu: (params) => API.get('/mess/menu', { params }),
  getTodayMenu: () => API.get('/mess/menu/today'),
  getMenuById: (id) => API.get(`/mess/menu/${id}`),
  createMenu: (data) => API.post('/mess/menu', data),
  updateMenu: (id, data) => API.put(`/mess/menu/${id}`, data),
  deleteMenu: (id) => API.delete(`/mess/menu/${id}`),
  getSubscriptions: () => API.get('/mess/subscriptions'),
  subscribe: (data) => API.post('/mess/subscriptions', data),
  updateSubscription: (id, data) => API.put(`/mess/subscriptions/${id}`, data),
  cancelSubscription: (id) => API.put(`/mess/subscriptions/${id}`, { status: 'cancelled' }),
  submitFeedback: (data) => API.post('/mess/feedback', data),
  getFeedback: (params) => API.get('/mess/feedback', { params }),
};

export const dashboard = {
  getAdmin: () => API.get('/dashboard/admin'),
  getResident: () => API.get('/dashboard/resident'),
  getStaff: () => API.get('/dashboard/staff'),
  getAuditLogs: (params) => API.get('/dashboard/audit-logs', { params }),
  deleteAuditLog: (id) => API.delete(`/dashboard/audit-logs/${id}`),
  clearAuditLogs: () => API.delete('/dashboard/audit-logs'),
  getReportCSVUrl: (type) => `/api/dashboard/reports/${type}/csv`,
  downloadReportCSV: (type) => API.get(`/dashboard/reports/${type}/csv`, { responseType: 'blob' }),
};

export const health = {
  check: () => API.get('/health').then((r) => r.data),
};

export default API;
