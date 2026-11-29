import api from './api.js';

export const userService = {
  search: (query, page = 1) => api.get(`/users/search?q=${encodeURIComponent(query)}&page=${page}`),
  getById: (id) => api.get(`/users/${id}`),
  updateProfile: (data) => api.patch('/users/profile', data),
  updateAvatar: (formData) => api.patch('/users/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  removeAvatar: () => api.delete('/users/avatar'),
  updatePrivacy: (data) => api.patch('/users/privacy', data),
  updateNotifications: (data) => api.patch('/users/notifications', data),
  changePassword: (data) => api.patch('/users/change-password', data),
  blockUser: (userId) => api.post(`/users/block/${userId}`),
  unblockUser: (userId) => api.delete(`/users/block/${userId}`),
  getBlockedUsers: () => api.get('/users/blocked'),
};
