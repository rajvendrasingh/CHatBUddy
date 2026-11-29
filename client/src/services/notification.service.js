import api from './api.js';

export const notificationService = {
  getAll: (page = 1, unreadOnly = false) =>
    api.get(`/notifications?page=${page}&unreadOnly=${unreadOnly}`),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};
