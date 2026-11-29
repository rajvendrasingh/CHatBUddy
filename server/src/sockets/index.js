import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import {
  addUserSocket,
  removeUserSocket,
  isUserOnline,
  getOnlineUsers,
} from './socketManager.js';
import socketAuth from './socketAuth.js';

const initSocket = (io) => {
  io.use(socketAuth);

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();

    addUserSocket(userId, socket.id);

    // Update user online status
    await User.findByIdAndUpdate(userId, { isOnline: true });

    // Join all user's conversations
    const conversations = await Conversation.find({
      participants: userId,
      isActive: true,
    }).select('_id');

    conversations.forEach((conv) => {
      socket.join(`conversation:${conv._id}`);
    });

    // Join personal room for direct notifications
    socket.join(`user:${userId}`);

    // Broadcast online status to all conversation participants
    conversations.forEach((conv) => {
      socket.to(`conversation:${conv._id}`).emit('user:online', {
        userId,
        user: {
          _id: socket.user._id,
          username: socket.user.username,
          displayName: socket.user.displayName,
          avatar: socket.user.avatar,
        },
      });
    });

    console.log(`🟢 User connected: ${socket.user.username} (${socket.id})`);

    // ---- MESSAGE EVENTS ----

    socket.on('message:send', async (data) => {
      try {
        const { conversationId, content, messageType = 'text', replyTo, attachments = [] } = data;

        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: userId,
          isActive: true,
        });

        if (!conversation) return socket.emit('error', { message: 'Conversation not found' });
        if (!content && attachments.length === 0) return;

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          content: content || '',
          messageType,
          attachments,
          replyTo: replyTo || null,
        });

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

        // Broadcast to conversation room
        io.to(`conversation:${conversationId}`).emit('message:new', { message });

        // Mark as delivered for online recipients
        const otherParticipants = conversation.participants.filter(
          (p) => p.toString() !== userId
        );

        const deliveredTo = [];
        for (const participantId of otherParticipants) {
          if (isUserOnline(participantId)) {
            deliveredTo.push({ user: participantId, deliveredAt: new Date() });
            io.to(`user:${participantId}`).emit('message:delivered', {
              messageId: message._id,
              conversationId,
            });
          }
        }

        if (deliveredTo.length > 0) {
          await Message.findByIdAndUpdate(message._id, {
            $addToSet: { deliveredTo: { $each: deliveredTo } },
          });
        }

        // Create notifications for offline users
        const offlineParticipants = otherParticipants.filter(
          (p) => !isUserOnline(p)
        );
        if (offlineParticipants.length > 0) {
          await Notification.create(
            offlineParticipants.map((participantId) => ({
              recipient: participantId,
              sender: userId,
              type: conversation.type === 'group' ? 'group_message' : 'new_message',
              conversation: conversationId,
              message: message._id,
              content: content ? content.substring(0, 100) : 'Sent an attachment',
            }))
          );
        }
      } catch (err) {
        console.error('message:send error:', err);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('message:read', async ({ conversationId, messageIds }) => {
      try {
        if (!messageIds || messageIds.length === 0) return;

        await Message.updateMany(
          {
            _id: { $in: messageIds },
            conversation: conversationId,
            'readBy.user': { $ne: userId },
          },
          { $addToSet: { readBy: { user: userId, readAt: new Date() } } }
        );

        socket.to(`conversation:${conversationId}`).emit('message:read', {
          conversationId,
          messageIds,
          readBy: userId,
          readAt: new Date(),
        });
      } catch (err) {
        console.error('message:read error:', err);
      }
    });

    socket.on('message:edit', async ({ messageId, content }) => {
      try {
        const message = await Message.findOne({
          _id: messageId,
          sender: userId,
          isDeleted: false,
        });

        if (!message) return socket.emit('error', { message: 'Message not found' });

        message.content = content;
        message.isEdited = true;
        message.editedAt = new Date();
        await message.save();

        io.to(`conversation:${message.conversation}`).emit('message:edited', {
          messageId,
          content,
          editedAt: message.editedAt,
        });
      } catch (err) {
        console.error('message:edit error:', err);
      }
    });

    socket.on('message:delete', async ({ messageId, deleteFor }) => {
      try {
        const message = await Message.findOne({ _id: messageId, sender: userId });
        if (!message) return;

        if (deleteFor === 'everyone') {
          message.isDeleted = true;
          message.deletedAt = new Date();
          message.content = '';
          message.attachments = [];
          await message.save();

          io.to(`conversation:${message.conversation}`).emit('message:deleted', {
            messageId,
            conversationId: message.conversation,
            deleteFor: 'everyone',
          });
        } else {
          message.deletedFor.addToSet(userId);
          await message.save();
          socket.emit('message:deleted', {
            messageId,
            conversationId: message.conversation,
            deleteFor: 'me',
          });
        }
      } catch (err) {
        console.error('message:delete error:', err);
      }
    });

    socket.on('message:reaction', async ({ messageId, emoji }) => {
      try {
        const message = await Message.findOne({ _id: messageId, isDeleted: false });
        if (!message) return;

        const existingReaction = message.reactions.find((r) => r.emoji === emoji);
        if (existingReaction) {
          const idx = existingReaction.users.findIndex((u) => u.toString() === userId);
          if (idx > -1) {
            existingReaction.users.splice(idx, 1);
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

        io.to(`conversation:${message.conversation}`).emit('message:reaction', {
          messageId,
          reactions: message.reactions,
        });
      } catch (err) {
        console.error('message:reaction error:', err);
      }
    });

    // ---- TYPING EVENTS ----

    socket.on('typing:start', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('typing:start', {
        userId,
        conversationId,
        user: {
          _id: socket.user._id,
          username: socket.user.username,
          displayName: socket.user.displayName,
        },
      });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('typing:stop', {
        userId,
        conversationId,
      });
    });

    // ---- CONVERSATION EVENTS ----

    socket.on('conversation:join', async ({ conversationId }) => {
      const conv = await Conversation.findOne({
        _id: conversationId,
        participants: userId,
      });
      if (conv) socket.join(`conversation:${conversationId}`);
    });

    socket.on('conversation:leave', ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`);
    });

    // ---- DISCONNECT ----

    socket.on('disconnect', async () => {
      removeUserSocket(userId, socket.id);

      const stillOnline = isUserOnline(userId);

      if (!stillOnline) {
        const lastSeen = new Date();
        await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });

        const userConversations = await Conversation.find({
          participants: userId,
          isActive: true,
        }).select('_id');

        userConversations.forEach((conv) => {
          io.to(`conversation:${conv._id}`).emit('user:offline', {
            userId,
            lastSeen,
          });
        });
      }

      console.log(`🔴 User disconnected: ${socket.user.username} (${socket.id})`);
    });
  });
};

export default initSocket;
