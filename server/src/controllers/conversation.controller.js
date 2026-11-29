import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import cloudinary from '../config/cloudinary.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

// @POST /api/v1/conversations - create or get private conversation
export const getOrCreatePrivateConversation = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  const currentUserId = req.user._id;

  if (userId === currentUserId.toString()) {
    return errorResponse(res, 400, 'Cannot create conversation with yourself');
  }

  const otherUser = await User.findById(userId);
  if (!otherUser || !otherUser.isActive) return errorResponse(res, 404, 'User not found');

  // Check if blocked
  const currentUser = await User.findById(currentUserId);
  if (currentUser.blockedUsers.some((id) => id.toString() === userId)) {
    return errorResponse(res, 403, 'You have blocked this user');
  }
  if (otherUser.blockedUsers.some((id) => id.toString() === currentUserId.toString())) {
    return errorResponse(res, 403, 'This user has blocked you');
  }

  let conversation = await Conversation.findOne({
    type: 'private',
    participants: { $all: [currentUserId, userId], $size: 2 },
  })
    .populate('participants', '_id username displayName avatar isOnline lastSeen privacySettings')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: '_id username displayName avatar' },
    });

  if (conversation) {
    return successResponse(res, 200, 'Conversation fetched', { conversation });
  }

  conversation = await Conversation.create({
    type: 'private',
    participants: [currentUserId, userId],
  });

  await conversation.populate('participants', '_id username displayName avatar isOnline lastSeen privacySettings');

  return successResponse(res, 201, 'Conversation created', { conversation });
});

// @GET /api/v1/conversations - get all conversations for user
export const getConversations = asyncHandler(async (req, res) => {
  const { archived = 'false' } = req.query;
  const userId = req.user._id;
  const isArchived = archived === 'true';

  const conversations = await Conversation.find({
    participants: userId,
    isActive: true,
    ...(isArchived
      ? { archivedBy: userId }
      : { archivedBy: { $ne: userId } }),
  })
    .sort({ updatedAt: -1 })
    .populate('participants', '_id username displayName avatar isOnline lastSeen privacySettings')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: '_id username displayName avatar' },
    })
    .lean();

  // Add unread count per conversation
  const conversationsWithUnread = await Promise.all(
    conversations.map(async (conv) => {
      const unreadCount = await Message.countDocuments({
        conversation: conv._id,
        sender: { $ne: userId },
        'readBy.user': { $ne: userId },
        isDeleted: false,
      });
      return { ...conv, unreadCount };
    })
  );

  return successResponse(res, 200, 'Conversations fetched', {
    conversations: conversationsWithUnread,
  });
});

// @GET /api/v1/conversations/:id
export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.user._id,
    isActive: true,
  })
    .populate('participants', '_id username displayName avatar isOnline lastSeen about privacySettings')
    .populate('admins', '_id username displayName avatar')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: '_id username displayName avatar' },
    });

  if (!conversation) return errorResponse(res, 404, 'Conversation not found');

  return successResponse(res, 200, 'Conversation fetched', { conversation });
});

// @POST /api/v1/conversations/group - create group
export const createGroup = asyncHandler(async (req, res) => {
  const { groupName, groupDescription, members } = req.body;
  const creatorId = req.user._id;

  const uniqueMembers = [...new Set([...members, creatorId.toString()])];

  if (uniqueMembers.length < 2) {
    return errorResponse(res, 400, 'Group must have at least 2 members');
  }

  const validUsers = await User.find({
    _id: { $in: uniqueMembers },
    isActive: true,
  }).select('_id');

  if (validUsers.length !== uniqueMembers.length) {
    return errorResponse(res, 400, 'One or more users not found');
  }

  const conversation = await Conversation.create({
    type: 'group',
    groupName,
    groupDescription: groupDescription || '',
    participants: uniqueMembers,
    admins: [creatorId],
    createdBy: creatorId,
    ...(req.file && { groupAvatar: req.file.path, groupAvatarPublicId: req.file.filename }),
  });

  await conversation.populate('participants', '_id username displayName avatar isOnline');
  await conversation.populate('admins', '_id username displayName avatar');

  return successResponse(res, 201, 'Group created', { conversation });
});

// @PATCH /api/v1/conversations/group/:id - update group info
export const updateGroup = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    type: 'group',
    participants: req.user._id,
  });

  if (!conversation) return errorResponse(res, 404, 'Group not found');

  const isAdmin = conversation.admins.some((id) => id.toString() === req.user._id.toString());
  if (!isAdmin) return errorResponse(res, 403, 'Only admins can update group info');

  const { groupName, groupDescription } = req.body;
  if (groupName) conversation.groupName = groupName;
  if (groupDescription !== undefined) conversation.groupDescription = groupDescription;

  if (req.file) {
    if (conversation.groupAvatarPublicId) {
      await cloudinary.uploader.destroy(conversation.groupAvatarPublicId);
    }
    conversation.groupAvatar = req.file.path;
    conversation.groupAvatarPublicId = req.file.filename;
  }

  await conversation.save();
  await conversation.populate('participants', '_id username displayName avatar isOnline');

  return successResponse(res, 200, 'Group updated', { conversation });
});

// @POST /api/v1/conversations/group/:id/members - add members
export const addGroupMembers = asyncHandler(async (req, res) => {
  const { members } = req.body;
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    type: 'group',
    participants: req.user._id,
  });

  if (!conversation) return errorResponse(res, 404, 'Group not found');

  const isAdmin = conversation.admins.some((id) => id.toString() === req.user._id.toString());
  if (!isAdmin) return errorResponse(res, 403, 'Only admins can add members');

  const validUsers = await User.find({ _id: { $in: members }, isActive: true }).select('_id');
  const validIds = validUsers.map((u) => u._id.toString());

  const newMembers = validIds.filter(
    (id) => !conversation.participants.some((p) => p.toString() === id)
  );

  conversation.participants.push(...newMembers);
  await conversation.save();
  await conversation.populate('participants', '_id username displayName avatar isOnline');

  return successResponse(res, 200, 'Members added', { conversation });
});

// @DELETE /api/v1/conversations/group/:id/members/:userId - remove member
export const removeGroupMember = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;
  const conversation = await Conversation.findOne({
    _id: id,
    type: 'group',
    participants: req.user._id,
  });

  if (!conversation) return errorResponse(res, 404, 'Group not found');

  const isAdmin = conversation.admins.some((aid) => aid.toString() === req.user._id.toString());
  const isSelf = userId === req.user._id.toString();

  if (!isAdmin && !isSelf) return errorResponse(res, 403, 'Insufficient permissions');

  // Can't remove the last admin
  if (conversation.admins.some((aid) => aid.toString() === userId) && conversation.admins.length === 1 && !isSelf) {
    return errorResponse(res, 400, 'Cannot remove the last admin');
  }

  conversation.participants = conversation.participants.filter((p) => p.toString() !== userId);
  conversation.admins = conversation.admins.filter((a) => a.toString() !== userId);

  await conversation.save();

  return successResponse(res, 200, isSelf ? 'Left group' : 'Member removed');
});

// @PATCH /api/v1/conversations/group/:id/admins/:userId - promote/demote
export const toggleGroupAdmin = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;
  const conversation = await Conversation.findOne({
    _id: id,
    type: 'group',
    participants: req.user._id,
    admins: req.user._id,
  });

  if (!conversation) return errorResponse(res, 404, 'Group not found or insufficient permissions');

  const isMember = conversation.participants.some((p) => p.toString() === userId);
  if (!isMember) return errorResponse(res, 400, 'User is not a group member');

  const isAlreadyAdmin = conversation.admins.some((a) => a.toString() === userId);

  if (isAlreadyAdmin) {
    if (conversation.admins.length === 1) return errorResponse(res, 400, 'Group must have at least one admin');
    conversation.admins = conversation.admins.filter((a) => a.toString() !== userId);
  } else {
    conversation.admins.push(userId);
  }

  await conversation.save();

  return successResponse(res, 200, isAlreadyAdmin ? 'Admin removed' : 'Admin promoted', {
    isAdmin: !isAlreadyAdmin,
  });
});

// @PATCH /api/v1/conversations/:id/archive
export const toggleArchive = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.user._id,
  });

  if (!conversation) return errorResponse(res, 404, 'Conversation not found');

  const isArchived = conversation.archivedBy.some((id) => id.toString() === req.user._id.toString());

  if (isArchived) {
    conversation.archivedBy = conversation.archivedBy.filter((id) => id.toString() !== req.user._id.toString());
  } else {
    conversation.archivedBy.push(req.user._id);
  }

  await conversation.save();

  return successResponse(res, 200, isArchived ? 'Conversation unarchived' : 'Conversation archived');
});
