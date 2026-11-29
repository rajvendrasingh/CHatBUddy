import { useState, useEffect, useCallback, useRef } from 'react';
import { messageService } from '../services/message.service.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export const useMessages = (conversationId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState(null);
  const { socket, on, off } = useSocket();
  const { user } = useAuth();

  const fetchMessages = useCallback(async (reset = false) => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const { data } = await messageService.getMessages(
        conversationId,
        reset ? null : cursor
      );
      const fetched = data.data.messages;
      setMessages((prev) => (reset ? fetched : [...fetched, ...prev]));
      setHasMore(data.data.hasMore);
      setCursor(data.data.nextCursor);
    } catch (err) {
      console.error('fetchMessages error:', err);
    } finally {
      setLoading(false);
    }
  }, [conversationId, cursor]);

  useEffect(() => {
    if (!conversationId) return;
    setMessages([]);
    setCursor(null);
    setHasMore(false);
    fetchMessages(true);
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;

    const handleNewMessage = ({ message }) => {
      if (message.conversation !== conversationId && message.conversation._id !== conversationId) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === message._id)) return prev;
        return [...prev, message];
      });
    };

    const handleMessageEdited = ({ messageId, content, editedAt }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, content, isEdited: true, editedAt } : m))
      );
    };

    const handleMessageDeleted = ({ messageId, deleteFor }) => {
      if (deleteFor === 'everyone') {
        setMessages((prev) =>
          prev.map((m) =>
            m._id === messageId ? { ...m, isDeleted: true, content: '', attachments: [] } : m
          )
        );
      } else {
        setMessages((prev) => prev.filter((m) => m._id !== messageId));
      }
    };

    const handleMessageReaction = ({ messageId, reactions }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, reactions } : m))
      );
    };

    const handleMessageRead = ({ messageIds, readBy, readAt }) => {
      setMessages((prev) =>
        prev.map((m) =>
          messageIds.includes(m._id)
            ? {
                ...m,
                readBy: m.readBy.some((r) => r.user === readBy || r.user?._id === readBy)
                  ? m.readBy
                  : [...m.readBy, { user: readBy, readAt }],
              }
            : m
        )
      );
    };

    on('message:new', handleNewMessage);
    on('message:edited', handleMessageEdited);
    on('message:deleted', handleMessageDeleted);
    on('message:reaction', handleMessageReaction);
    on('message:read', handleMessageRead);

    return () => {
      off('message:new', handleNewMessage);
      off('message:edited', handleMessageEdited);
      off('message:deleted', handleMessageDeleted);
      off('message:reaction', handleMessageReaction);
      off('message:read', handleMessageRead);
    };
  }, [conversationId, on, off]);

  const sendMessage = useCallback(async (formData) => {
    try {
      const { data } = await messageService.sendMessage(formData);
      return data.data.message;
    } catch (err) {
      throw err;
    }
  }, []);

  const loadMore = useCallback(() => {
    if (hasMore && !loading) fetchMessages(false);
  }, [hasMore, loading, fetchMessages]);

  return { messages, loading, hasMore, loadMore, sendMessage, setMessages };
};
