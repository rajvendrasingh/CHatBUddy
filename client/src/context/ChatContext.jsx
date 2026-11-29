import { createContext, useContext, useState, useCallback } from 'react';

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const [activeConversation, setActiveConversation] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const updateConversation = useCallback((id, updates) => {
    setConversations((prev) =>
      prev.map((c) => (c._id === id ? { ...c, ...updates } : c))
    );
    if (activeConversation?._id === id) {
      setActiveConversation((prev) => prev ? { ...prev, ...updates } : prev);
    }
  }, [activeConversation]);

  const addConversation = useCallback((conversation) => {
    setConversations((prev) => {
      const exists = prev.some((c) => c._id === conversation._id);
      if (exists) return prev;
      return [conversation, ...prev];
    });
  }, []);

  const updateLastMessage = useCallback((conversationId, message) => {
    setConversations((prev) =>
      prev
        .map((c) =>
          c._id === conversationId ? { ...c, lastMessage: message, updatedAt: new Date() } : c
        )
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    );
  }, []);

  const incrementUnread = useCallback((conversationId) => {
    setConversations((prev) =>
      prev.map((c) =>
        c._id === conversationId
          ? { ...c, unreadCount: (c.unreadCount || 0) + 1 }
          : c
      )
    );
  }, []);

  const clearUnread = useCallback((conversationId) => {
    setConversations((prev) =>
      prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
    );
  }, []);

  return (
    <ChatContext.Provider value={{
      activeConversation,
      setActiveConversation,
      conversations,
      setConversations,
      rightPanelOpen,
      setRightPanelOpen,
      searchQuery,
      setSearchQuery,
      updateConversation,
      addConversation,
      updateLastMessage,
      incrementUnread,
      clearUnread,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
};
