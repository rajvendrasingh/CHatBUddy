import { verifyAccessToken } from '../utils/jwt.js';
import User from '../models/User.js';
import { errorResponse } from '../utils/apiResponse.js';

export const protect = async (req, res, next) => {
  try {
    let token = req.cookies?.accessToken;

    // Also support Authorization header for API clients
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return errorResponse(res, 401, 'Authentication required');
    }

    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.id).select('-passwordHash -passwordResetToken -passwordResetExpires');

    if (!user) {
      return errorResponse(res, 401, 'User not found');
    }

    if (!user.isActive) {
      return errorResponse(res, 403, 'Your account has been deactivated');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 401, 'Token expired');
    }
    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 401, 'Invalid token');
    }
    return errorResponse(res, 401, 'Authentication failed');
  }
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return errorResponse(res, 401, 'Authentication required');
  if (!roles.includes(req.user.role)) {
    return errorResponse(res, 403, 'Insufficient permissions');
  }
  next();
};

export const requireAdmin = requireRole('admin');
