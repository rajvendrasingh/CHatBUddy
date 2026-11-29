import api from './api.js';

export const messageService = {
  getMessages: (conversationId, cursor = null, limit = 30) =>
    api.get(`/messages/${conversationId}?${cursor ? `cursor=${cursor}&` : ''}limit=${limit}`),
  sendMessage: (formData) =>
    api.post('/messages', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  sendTextMessage: (data) => api.post('/messages', data),
  editMessage: (id, content) => api.patch(`/messages/${id}`, { content }),
  deleteMessage: (id, deleteFor = 'me') => api.delete(`/messages/${id}?deleteFor=${deleteFor}`),
  reactToMessage: (id, emoji) => api.post(`/messages/${id}/react`, { emoji }),
  starMessage: (id) => api.post(`/messages/${id}/star`),
  getStarredMessages: (page = 1) => api.get(`/messages/starred?page=${page}`),
  searchMessages: (q, conversationId = null) =>
    api.get(`/messages/search?q=${encodeURIComponent(q)}${conversationId ? `&conversationId=${conversationId}` : ''}`),
  forwardMessage: (id, targetConversationIds) =>
    api.post(`/messages/${id}/forward`, { targetConversationIds }),
};
