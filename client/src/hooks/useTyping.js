import { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '../context/SocketContext.jsx';

export const useTyping = (conversationId) => {
  const { emit, on, off } = useSocket();
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    const handleTypingStart = ({ userId, conversationId: cId, user }) => {
      if (cId !== conversationId) return;
      setTypingUsers((prev) => {
        if (prev.some((u) => u.userId === userId)) return prev;
        return [...prev, { userId, user }];
      });
    };

    const handleTypingStop = ({ userId, conversationId: cId }) => {
      if (cId !== conversationId) return;
      setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
    };

    on('typing:start', handleTypingStart);
    on('typing:stop', handleTypingStop);

    return () => {
      off('typing:start', handleTypingStart);
      off('typing:stop', handleTypingStop);
    };
  }, [conversationId, on, off]);

  const startTyping = useCallback(() => {
    if (!conversationId) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      emit('typing:start', { conversationId });
    }

    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      emit('typing:stop', { conversationId });
    }, 2000);
  }, [conversationId, emit]);

  const stopTyping = useCallback(() => {
    if (!conversationId) return;
    clearTimeout(typingTimerRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      emit('typing:stop', { conversationId });
    }
  }, [conversationId, emit]);

  useEffect(() => {
    return () => {
      clearTimeout(typingTimerRef.current);
      if (isTypingRef.current) {
        emit('typing:stop', { conversationId });
      }
    };
  }, [conversationId]);

  return { typingUsers, startTyping, stopTyping };
};
