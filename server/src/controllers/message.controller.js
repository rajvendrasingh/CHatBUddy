import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import Notification from '../models/Notification.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

// @GET /api/v1/messages/:conversationId
export const getMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { cursor, limit = 30 } = req.query;
  const userId = req.user._id;

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
    isActive: true,
  });

  if (!conversation) return errorResponse(res, 404, 'Conversation not found');

  const query = {
    conversation: conversationId,
    deletedFor: { $ne: userId },
    isDeleted: false,
  };

  if (cursor) {
    query.createdAt = { $lt: new Date(cursor) };
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit) + 1)
    .populate('sender', '_id username displayName avatar')
    .populate('replyTo', '_id content messageType sender attachments')
    .populate({ path: 'replyTo', populate: { path: 'sender', select: '_id username displayName avatar' } })
    .lean();

  const hasMore = messages.length > parseInt(limit);
  if (hasMore) messages.pop();

  const orderedMessages = messages.reverse();
  const nextCursor = hasMore ? orderedMessages[0]?.createdAt?.toISOString() : null;

  // Mark messages as read
  const unreadMessageIds = orderedMessages
    .filter(
      (m) =>
        m.sender._id.toString() !== userId.toString() &&
        !m.readBy.some((r) => r.user.toString() === userId.toString())
    )
    .map((m) => m._id);

  if (unreadMessageIds.length > 0) {
    await Message.updateMany(
      { _id: { $in: unreadMessageIds } },
      { $addToSet: { readBy: { user: userId, readAt: new Date() } } }
    );

    // Mark related notifications as read
    await Notification.updateMany(
      { recipient: userId, conversation: conversationId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
  }

  return successResponse(res, 200, 'Messages fetched', {
    messages: orderedMessages,
    nextCursor,
    hasMore,
  });
});

// @POST /api/v1/messages - send a message
export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, content, messageType = 'text', replyTo } = req.body;
  const userId = req.user._id;

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
    isActive: true,
  });

  if (!conversation) return errorResponse(res, 404, 'Conversation not found');

  const attachments = [];
  if (req.files) {
    for (const file of req.files) {
      attachments.push({
        url: file.path,
        publicId: file.filename,
        type: file.mimetype.startsWith('image/') ? 'image' : 'document',
        mimeType: file.mimetype,
        filename: file.originalname,
        size: file.size,
      });
    }
  }

  if (!content && attachments.length === 0) {
    return errorResponse(res, 400, 'Message must have content or attachments');
  }

  const message = await Message.create({
    conversation: conversationId,
    sender: userId,
    content: content || '',
    messageType: attachments.length > 0 ? (attachments[0].type === 'image' ? 'image' : 'document') : messageType,
    attachments,
    replyTo: replyTo || null,
  });

  // Update conversation's lastMessage and updatedAt
  conversation.lastMessage = message._id;
  conversation.updatedAt = new Date();
  await conversation.save();

  await message.populate('sender', '_id username displayName avatar');
  if (replyTo) {
    await message.populate({
      path: 'replyTo',
      populate: { path: 'sender', select: '_id username displayName avatar' },
    });
  }

  // Create notifications for other participants
  const otherParticipants = conversation.participants.filter(
    (p) => p.toString() !== userId.toString()
  );

  await Notification.create(
    otherParticipants.map((participantId) => ({
      recipient: participantId,
      sender: userId,
      type: conversation.type === 'group' ? 'group_message' : 'new_message',
      conversation: conversationId,
      message: message._id,
      content: content
        ? content.substring(0, 100)
        : attachments.length > 0
        ? `Sent ${attachments[0].type}`
        : '',
    }))
  );

  return successResponse(res, 201, 'Message sent', { message });
});

// @PATCH /api/v1/messages/:id - edit message
export const editMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const { id } = req.params;

  const message = await Message.findOne({
    _id: id,
    sender: req.user._id,
    isDeleted: false,
  });

  if (!message) return errorResponse(res, 404, 'Message not found');
  if (message.messageType !== 'text') return errorResponse(res, 400, 'Only text messages can be edited');

  message.content = content;
  message.isEdited = true;
  message.editedAt = new Date();
  await message.save();

  await message.populate('sender', '_id username displayName avatar');

  return successResponse(res, 200, 'Message edited', { message });
});

// @DELETE /api/v1/messages/:id - delete message
export const deleteMessage = asyncHandler(async (req, res) => {
  const { deleteFor = 'me' } = req.query; // 'me' | 'everyone'
  const { id } = req.params;

  const message = await Message.findOne({ _id: id, sender: req.user._id });
  if (!message) return errorResponse(res, 404, 'Message not found');

  if (deleteFor === 'everyone') {
    message.isDeleted = true;
    message.deletedAt = new Date();
    message.content = '';
    message.attachments = [];
  } else {
    message.deletedFor.addToSet(req.user._id);
  }

  await message.save();

  return successResponse(res, 200, 'Message deleted', {
    messageId: message._id,
    deleteFor,
  });
});

// @POST /api/v1/messages/:id/react - toggle reaction
export const reactToMessage = asyncHandler(async (req, res) => {
  const { emoji } = req.body;
  const { id } = req.params;
  const userId = req.user._id;

  const message = await Message.findOne({ _id: id, isDeleted: false });
  if (!message) return errorResponse(res, 404, 'Message not found');

  const existingReaction = message.reactions.find((r) => r.emoji === emoji);

  if (existingReaction) {
    const userIndex = existingReaction.users.findIndex((u) => u.toString() === userId.toString());
    if (userIndex > -1) {
      existingReaction.users.splice(userIndex, 1);
      if (existingReaction.users.length === 0) {
        message.reactions = message.reactions.filter((r) => r.emoji !== emoji);
      }
    } else {
      existingReaction.users.push(userId);
    }
  } else {
    message.reactions.push({ emoji, users: [userId] });
  }

  await message.save();

  return successResponse(res, 200, 'Reaction updated', { reactions: message.reactions });
});

// @POST /api/v1/messages/:id/star - toggle star
export const starMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  const message = await Message.findOne({ _id: id, isDeleted: false });
  if (!message) return errorResponse(res, 404, 'Message not found');

  const isStarred = message.isStarred.some((u) => u.toString() === userId.toString());

  if (isStarred) {
    message.isStarred = message.isStarred.filter((u) => u.toString() !== userId.toString());
  } else {
    message.isStarred.push(userId);
  }

  await message.save();

  return successResponse(res, 200, isStarred ? 'Message unstarred' : 'Message starred', {
    isStarred: !isStarred,
  });
});

// @GET /api/v1/messages/starred - get starred messages
export const getStarredMessages = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const messages = await Message.find({
    isStarred: userId,
    isDeleted: false,
    deletedFor: { $ne: userId },
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate('sender', '_id username displayName avatar')
    .populate('conversation', '_id type groupName participants');

  const total = await Message.countDocuments({ isStarred: userId, isDeleted: false });

  return paginatedResponse(res, 'Starred messages fetched', messages, {
    page: parseInt(page),
    limit: parseInt(limit),
    total,
    pages: Math.ceil(total / parseInt(limit)),
  });
});

// @GET /api/v1/messages/search?q=&conversationId=
export const searchMessages = asyncHandler(async (req, res) => {
  const { q, conversationId, page = 1, limit = 20 } = req.query;
  const userId = req.user._id;

  if (!q) return errorResponse(res, 400, 'Search query required');

  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Verify user has access to the conversation if provided
  if (conversationId) {
    const conv = await Conversation.findOne({ _id: conversationId, participants: userId });
    if (!conv) return errorResponse(res, 404, 'Conversation not found');
  }

  const conversationFilter = conversationId
    ? { conversation: conversationId }
    : {
        conversation: {
          $in: await Conversation.find({ participants: userId }).distinct('_id'),
        },
      };

  const messages = await Message.find({
    ...conversationFilter,
    $text: { $search: q },
    isDeleted: false,
    deletedFor: { $ne: userId },
  })
    .sort({ score: { $meta: 'textScore' }, createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate('sender', '_id username displayName avatar')
    .populate('conversation', '_id type groupName');

  return successResponse(res, 200, 'Messages found', { messages });
});

// @POST /api/v1/messages/:id/forward
export const forwardMessage = asyncHandler(async (req, res) => {
  const { targetConversationIds } = req.body;
  const userId = req.user._id;

  const originalMessage = await Message.findOne({ _id: req.params.id, isDeleted: false });
  if (!originalMessage) return errorResponse(res, 404, 'Message not found');

  const conversations = await Conversation.find({
    _id: { $in: targetConversationIds },
    participants: userId,
    isActive: true,
  });

  if (conversations.length === 0) return errorResponse(res, 404, 'No valid conversations found');

  const forwardedMessages = await Promise.all(
    conversations.map((conv) =>
      Message.create({
        conversation: conv._id,
        sender: userId,
        content: originalMessage.content,
        messageType: originalMessage.messageType,
        attachments: originalMessage.attachments,
        forwardedFrom: originalMessage._id,
      }).then(async (msg) => {
        conv.lastMessage = msg._id;
        conv.updatedAt = new Date();
        await conv.save();
        return msg;
      })
    )
  );

  return successResponse(res, 201, 'Message forwarded', { count: forwardedMessages.length });
});
