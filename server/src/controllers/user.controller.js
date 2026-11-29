import User from '../models/User.js';
import cloudinary from '../config/cloudinary.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

// @GET /api/v1/users/search?q=
export const searchUsers = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = 20 } = req.query;
  if (!q || q.trim().length < 1) return errorResponse(res, 400, 'Search query required');

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const regex = new RegExp(q.trim(), 'i');

  const users = await User.find({
    $or: [{ displayName: regex }, { username: regex }, { email: regex }],
    _id: { $ne: req.user._id },
    isActive: true,
  })
    .select('_id username displayName avatar about isOnline lastSeen')
    .skip(skip)
    .limit(parseInt(limit));

  const total = await User.countDocuments({
    $or: [{ displayName: regex }, { username: regex }],
    _id: { $ne: req.user._id },
    isActive: true,
  });

  return paginatedResponse(res, 'Users found', users, {
    page: parseInt(page),
    limit: parseInt(limit),
    total,
    pages: Math.ceil(total / parseInt(limit)),
  });
});

// @GET /api/v1/users/:id
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('-passwordHash -passwordResetToken -passwordResetExpires -blockedUsers');

  if (!user || !user.isActive) return errorResponse(res, 404, 'User not found');

  // Respect privacy settings
  const viewerIsBlocked = user.blockedUsers?.some(
    (id) => id.toString() === req.user._id.toString()
  );
  if (viewerIsBlocked) return errorResponse(res, 403, 'Access denied');

  const responseUser = { ...user.toJSON() };
  if (user.privacySettings.lastSeen !== 'everyone') {
    delete responseUser.lastSeen;
    delete responseUser.isOnline;
  }

  return successResponse(res, 200, 'User fetched', { user: responseUser });
});

// @PATCH /api/v1/users/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { displayName, about, theme } = req.body;
  const updates = {};

  if (displayName !== undefined) updates.displayName = displayName;
  if (about !== undefined) updates.about = about;
  if (theme !== undefined) updates.theme = theme;

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return successResponse(res, 200, 'Profile updated', { user });
});

// @PATCH /api/v1/users/avatar
export const updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) return errorResponse(res, 400, 'No image uploaded');

  const user = await User.findById(req.user._id);

  // Delete old avatar from Cloudinary
  if (user.avatarPublicId) {
    await cloudinary.uploader.destroy(user.avatarPublicId);
  }

  user.avatar = req.file.path;
  user.avatarPublicId = req.file.filename;
  await user.save({ validateBeforeSave: false });

  return successResponse(res, 200, 'Avatar updated', {
    avatar: user.avatar,
  });
});

// @DELETE /api/v1/users/avatar
export const removeAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user.avatarPublicId) {
    await cloudinary.uploader.destroy(user.avatarPublicId);
  }

  user.avatar = null;
  user.avatarPublicId = null;
  await user.save({ validateBeforeSave: false });

  return successResponse(res, 200, 'Avatar removed');
});

// @PATCH /api/v1/users/privacy
export const updatePrivacySettings = asyncHandler(async (req, res) => {
  const { lastSeen, profilePhoto, about, readReceipts, onlineStatus } = req.body;
  const updates = {};

  if (lastSeen) updates['privacySettings.lastSeen'] = lastSeen;
  if (profilePhoto) updates['privacySettings.profilePhoto'] = profilePhoto;
  if (about) updates['privacySettings.about'] = about;
  if (readReceipts !== undefined) updates['privacySettings.readReceipts'] = readReceipts;
  if (onlineStatus !== undefined) updates['privacySettings.onlineStatus'] = onlineStatus;

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });

  return successResponse(res, 200, 'Privacy settings updated', {
    privacySettings: user.privacySettings,
  });
});

// @PATCH /api/v1/users/notifications
export const updateNotificationSettings = asyncHandler(async (req, res) => {
  const { messageNotifications, groupNotifications, sound } = req.body;
  const updates = {};

  if (messageNotifications !== undefined) updates['notificationSettings.messageNotifications'] = messageNotifications;
  if (groupNotifications !== undefined) updates['notificationSettings.groupNotifications'] = groupNotifications;
  if (sound !== undefined) updates['notificationSettings.sound'] = sound;

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });

  return successResponse(res, 200, 'Notification settings updated', {
    notificationSettings: user.notificationSettings,
  });
});

// @PATCH /api/v1/users/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) return errorResponse(res, 400, 'Current password is incorrect');

  user.passwordHash = newPassword;
  await user.save();

  return successResponse(res, 200, 'Password changed successfully');
});

// @POST /api/v1/users/block/:userId
export const blockUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (userId === req.user._id.toString()) return errorResponse(res, 400, 'Cannot block yourself');

  await User.findByIdAndUpdate(req.user._id, {
    $addToSet: { blockedUsers: userId },
  });

  return successResponse(res, 200, 'User blocked');
});

// @DELETE /api/v1/users/block/:userId
export const unblockUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { blockedUsers: req.params.userId },
  });

  return successResponse(res, 200, 'User unblocked');
});

// @GET /api/v1/users/blocked
export const getBlockedUsers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('blockedUsers', '_id username displayName avatar');

  return successResponse(res, 200, 'Blocked users fetched', {
    blockedUsers: user.blockedUsers,
  });
});
