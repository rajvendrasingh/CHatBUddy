import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

// @GET /api/v1/admin/stats
export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalConversations,
    totalMessages,
    newUsersToday,
    onlineUsers,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ isActive: true, role: 'user' }),
    Conversation.countDocuments({ isActive: true }),
    Message.countDocuments({ isDeleted: false }),
    User.countDocuments({
      createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    }),
    User.countDocuments({ isOnline: true }),
  ]);

  // Recent registrations (last 7 days)
  const last7Days = [...Array(7)].map((_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return date.toISOString().split('T')[0];
  }).reverse();

  const registrationData = await User.aggregate([
    {
      $match: {
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
  ]);

  const registrationMap = Object.fromEntries(registrationData.map((r) => [r._id, r.count]));
  const registrationChart = last7Days.map((date) => ({
    date,
    count: registrationMap[date] || 0,
  }));

  return successResponse(res, 200, 'Stats fetched', {
    stats: {
      totalUsers,
      activeUsers,
      totalConversations,
      totalMessages,
      newUsersToday,
      onlineUsers,
    },
    registrationChart,
  });
});

// @GET /api/v1/admin/users
export const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, role, isActive } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const filter = {};
  if (search) {
    const regex = new RegExp(search, 'i');
    filter.$or = [{ displayName: regex }, { username: regex }, { email: regex }];
  }
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const users = await User.find(filter)
    .select('-passwordHash -passwordResetToken -passwordResetExpires')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await User.countDocuments(filter);

  return paginatedResponse(res, 'Users fetched', users, {
    page: parseInt(page),
    limit: parseInt(limit),
    total,
    pages: Math.ceil(total / parseInt(limit)),
  });
});

// @PATCH /api/v1/admin/users/:id/toggle-active
export const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return errorResponse(res, 404, 'User not found');
  if (user.role === 'admin') return errorResponse(res, 403, 'Cannot deactivate admin accounts');

  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });

  return successResponse(res, 200, `User ${user.isActive ? 'activated' : 'deactivated'}`, {
    isActive: user.isActive,
  });
});

// @DELETE /api/v1/admin/users/:id
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return errorResponse(res, 404, 'User not found');
  if (user.role === 'admin') return errorResponse(res, 403, 'Cannot delete admin accounts');

  user.isActive = false;
  user.email = `deleted_${Date.now()}_${user.email}`;
  user.username = `deleted_${Date.now()}_${user.username}`;
  await user.save({ validateBeforeSave: false });

  return successResponse(res, 200, 'User account removed');
});

// @PATCH /api/v1/admin/users/:id/role
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) return errorResponse(res, 400, 'Invalid role');

  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) return errorResponse(res, 404, 'User not found');

  return successResponse(res, 200, 'User role updated', { role: user.role });
});

// @GET /api/v1/admin/conversations
export const getConversations = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, type } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const filter = { isActive: true };
  if (type) filter.type = type;

  const conversations = await Conversation.find(filter)
    .populate('participants', '_id username displayName avatar')
    .populate('createdBy', '_id username displayName')
    .sort({ updatedAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Conversation.countDocuments(filter);

  return paginatedResponse(res, 'Conversations fetched', conversations, {
    page: parseInt(page),
    limit: parseInt(limit),
    total,
    pages: Math.ceil(total / parseInt(limit)),
  });
});
