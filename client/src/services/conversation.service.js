import api from './api.js';

export const conversationService = {
  getAll: (archived = false) => api.get(`/conversations?archived=${archived}`),
  getOne: (id) => api.get(`/conversations/${id}`),
  getOrCreatePrivate: (userId) => api.post('/conversations', { userId }),
  createGroup: (formData) => api.post('/conversations/group', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateGroup: (id, formData) => api.patch(`/conversations/group/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  addMembers: (id, members) => api.post(`/conversations/group/${id}/members`, { members }),
  removeMember: (id, userId) => api.delete(`/conversations/group/${id}/members/${userId}`),
  toggleAdmin: (id, userId) => api.patch(`/conversations/group/${id}/admins/${userId}`),
  toggleArchive: (id) => api.patch(`/conversations/${id}/archive`),
};
