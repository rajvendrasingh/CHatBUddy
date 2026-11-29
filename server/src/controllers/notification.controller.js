import Notification from '../models/Notification.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

// @GET /api/v1/notifications
export const getNotifications = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, unreadOnly = 'false' } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const userId = req.user._id;

  const filter = {
    recipient: userId,
    ...(unreadOnly === 'true' && { isRead: false }),
  };

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate('sender', '_id username displayName avatar')
    .populate('conversation', '_id type groupName');

  const total = await Notification.countDocuments(filter);
  const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });

  return paginatedResponse(res, 'Notifications fetched', notifications, {
    page: parseInt(page),
    limit: parseInt(limit),
    total,
    pages: Math.ceil(total / parseInt(limit)),
    unreadCount,
  });
});

// @PATCH /api/v1/notifications/:id/read
export const markAsRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true, readAt: new Date() }
  );
  return successResponse(res, 200, 'Notification marked as read');
});

// @PATCH /api/v1/notifications/read-all
export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return successResponse(res, 200, 'All notifications marked as read');
});

// @GET /api/v1/notifications/unread-count
export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });
  return successResponse(res, 200, 'Unread count fetched', { count });
});
