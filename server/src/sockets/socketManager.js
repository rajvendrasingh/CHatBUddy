// Track online users: userId -> Set of socketIds
const onlineUsers = new Map();

export const addUserSocket = (userId, socketId) => {
  const key = userId.toString();
  if (!onlineUsers.has(key)) {
    onlineUsers.set(key, new Set());
  }
  onlineUsers.get(key).add(socketId);
};

export const removeUserSocket = (userId, socketId) => {
  const key = userId.toString();
  if (onlineUsers.has(key)) {
    onlineUsers.get(key).delete(socketId);
    if (onlineUsers.get(key).size === 0) {
      onlineUsers.delete(key);
    }
  }
};

export const isUserOnline = (userId) => {
  return onlineUsers.has(userId.toString());
};

export const getOnlineUsers = () => {
  return Array.from(onlineUsers.keys());
};

export const getUserSockets = (userId) => {
  return onlineUsers.get(userId.toString()) || new Set();
};
