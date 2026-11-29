import { verifyAccessToken } from '../utils/jwt.js';
import User from '../models/User.js';

const socketAuth = async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) return next(new Error('Authentication required'));

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select('_id username displayName avatar role isActive');

    if (!user || !user.isActive) return next(new Error('User not found'));

    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
};

export default socketAuth;
