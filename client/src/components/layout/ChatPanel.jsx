import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Search, Phone, Video, Info, ArrowLeft, MoreVertical } from 'lucide-react';
import Avatar from '../ui/Avatar.jsx';
import MessageBubble from '../chat/MessageBubble.jsx';
import MessageComposer from '../chat/MessageComposer.jsx';
import TypingIndicator from '../chat/TypingIndicator.jsx';
import DateSeparator from '../chat/DateSeparator.jsx';
import { MessageListSkeleton } from '../ui/SkeletonList.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { useChat } from '../../context/ChatContext.jsx';
import { useMessages } from '../../hooks/useMessages.js';
import { useTyping } from '../../hooks/useTyping.js';
import { messageService } from '../../services/message.service.js';
import { conversationService } from '../../services/conversation.service.js';
import { formatLastSeen } from '../../utils/formatters.js';
import { isSameDay } from 'date-fns';
import toast from 'react-hot-toast';

const ChatPanel = ({ onInfoClick }) => {
  const { id: conversationId } = useParams();
  const { user } = useAuth();
  const { onlineUsers, emit } = useSocket();
  const { activeConversation, setActiveConversation, setRightPanelOpen, clearUnread } = useChat();
  const { messages, loading, hasMore, loadMore, sendMessage, setMessages } = useMessages(conversationId);
  const { typingUsers } = useTyping(conversationId);

  const [replyTo, setReplyTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, message: null });
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [conversation, setConversation] = useState(activeConversation);
  const bottomRef = useRef(null);
  const topRef = useRef(null);
  const containerRef = useRef(null);
  const prevScrollHeight = useRef(0);

  // Fetch conversation if not in context
  useEffect(() => {
    if (!activeConversation || activeConversation._id !== conversationId) {
      conversationService.getOne(conversationId)
        .then(({ data }) => {
          setConversation(data.data.conversation);
          setActiveConversation(data.data.conversation);
        })
        .catch(() => {});
    } else {
      setConversation(activeConversation);
    }
  }, [conversationId]);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  // Preserve scroll position when older messages load
  useEffect(() => {
    if (containerRef.current && prevScrollHeight.current) {
      containerRef.current.scrollTop =
        containerRef.current.scrollHeight - prevScrollHeight.current;
      prevScrollHeight.current = 0;
    }
  }, [messages]);

  // Clear unread count when viewing conversation
  useEffect(() => {
    if (conversationId) {
      clearUnread(conversationId);
    }
  }, [conversationId, clearUnread]);

  // Join socket room
  useEffect(() => {
    if (conversationId) {
      emit('conversation:join', { conversationId });
      return () => emit('conversation:leave', { conversationId });
    }
  }, [conversationId, emit]);

  const handleLoadMore = useCallback(() => {
    if (containerRef.current) {
      prevScrollHeight.current = containerRef.current.scrollHeight;
    }
    loadMore();
  }, [loadMore]);

  const handleScroll = useCallback(() => {
    if (containerRef.current?.scrollTop < 100 && hasMore && !loading) {
      handleLoadMore();
    }
  }, [hasMore, loading, handleLoadMore]);

  const handleSendMessage = async (formData) => {
    await sendMessage(formData);
  };

  const handleEdit = async (content) => {
    if (!editingMessage) return;
    try {
      const { data } = await messageService.editMessage(editingMessage._id, content);
      setMessages((prev) =>
        prev.map((m) => (m._id === editingMessage._id ? data.data.message : m))
      );
      emit('message:edit', { messageId: editingMessage._id, content });
      setEditingMessage(null);
    } catch {
      toast.error('Failed to edit message');
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.message) return;
    setDeleteLoading(true);
    try {
      await messageService.deleteMessage(deleteDialog.message._id, 'everyone');
      emit('message:delete', { messageId: deleteDialog.message._id, deleteFor: 'everyone' });
      setMessages((prev) =>
        prev.map((m) =>
          m._id === deleteDialog.message._id
            ? { ...m, isDeleted: true, content: '', attachments: [] }
            : m
        )
      );
      setDeleteDialog({ open: false, message: null });
    } catch {
      toast.error('Failed to delete message');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleReact = async (messageId, emoji) => {
    emit('message:reaction', { messageId, emoji });
  };

  const handleStar = async (messageId) => {
    try {
      await messageService.starMessage(messageId);
      toast.success('Updated');
    } catch {
      toast.error('Failed');
    }
  };

  const isGroup = conversation?.type === 'group';
  const other = !isGroup
    ? conversation?.participants?.find((p) => p._id !== user._id)
    : null;
  const name = isGroup ? conversation?.groupName : other?.displayName;
  const avatar = isGroup ? conversation?.groupAvatar : other?.avatar;
  const isOnline = !isGroup && other && onlineUsers.has(other._id?.toString());

  const getSubtitle = () => {
    if (!conversation) return '';
    if (isGroup) {
      const count = conversation.participants?.length || 0;
      return `${count} member${count !== 1 ? 's' : ''}`;
    }
    if (isOnline) return 'Online';
    if (other?.lastSeen) return `Last seen ${formatLastSeen(other.lastSeen)}`;
    return '';
  };

  // Group messages by date and sender for display
  const renderMessages = () => {
    const items = [];
    let lastDate = null;
    let lastSenderId = null;

    messages.forEach((msg, idx) => {
      const msgDate = new Date(msg.createdAt);
      const showDate = !lastDate || !isSameDay(lastDate, msgDate);
      if (showDate) {
        items.push(<DateSeparator key={`sep-${msg._id}`} date={msg.createdAt} />);
        lastDate = msgDate;
        lastSenderId = null;
      }

      const isOwn = msg.sender?._id === user._id || msg.sender === user._id;
      const showAvatar = !isOwn && msg.sender?._id !== lastSenderId;
      lastSenderId = msg.sender?._id || msg.sender;

      items.push(
        <MessageBubble
          key={msg._id}
          message={msg}
          isOwn={isOwn}
          showAvatar={showAvatar}
          onReply={setReplyTo}
          onEdit={setEditingMessage}
          onDelete={(m) => setDeleteDialog({ open: true, message: m })}
          onStar={handleStar}
          onReact={handleReact}
          onForward={() => {}}
        />
      );
    });

    return items;
  };

  if (!conversationId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-dark-bg">
        <div className="w-20 h-20 bg-brand-primary/10 rounded-full flex items-center justify-center mb-4">
          <svg viewBox="0 0 48 48" className="w-10 h-10 text-brand-primary fill-current">
            <path d="M24 4C12.954 4 4 12.954 4 24c0 3.405.86 6.608 2.37 9.408L4 44l10.76-2.317A19.9 19.9 0 0024 44c11.046 0 20-8.954 20-20S35.046 4 24 4z"/>
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-text-primary mb-2">ChatBuddy</h2>
        <p className="text-text-secondary text-sm">Select a conversation to start messaging</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-dark-bg">
      {/* Header */}
      <div className="panel-header justify-between flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setRightPanelOpen(true)}>
          <Avatar src={avatar} name={name} size="md" online={isOnline} />
          <div>
            <p className="font-semibold text-text-primary text-sm">{name || '...'}</p>
            <p className="text-xs text-brand-primary">{getSubtitle()}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-dark-hover transition-colors" title="Search in chat">
            <Search size={19} />
          </button>
          <button className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-dark-hover transition-colors" title="Voice call (coming soon)">
            <Phone size={19} />
          </button>
          <button className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-dark-hover transition-colors" title="Video call (coming soon)">
            <Video size={19} />
          </button>
          <button
            className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-dark-hover transition-colors"
            onClick={() => setRightPanelOpen((p) => !p)}
            title="Info panel"
          >
            <Info size={19} />
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-4 py-2"
        onScroll={handleScroll}
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.03) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      >
        {hasMore && (
          <div className="flex justify-center py-2">
            <button
              onClick={handleLoadMore}
              className="text-xs text-brand-primary hover:underline"
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load older messages'}
            </button>
          </div>
        )}

        {loading && messages.length === 0 ? (
          <MessageListSkeleton />
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16">
            <div className="w-16 h-16 rounded-full bg-dark-panel flex items-center justify-center mb-3">
              <Avatar src={avatar} name={name} size="lg" />
            </div>
            <p className="text-text-secondary text-sm">Say hello to {name}!</p>
          </div>
        ) : (
          <>
            {renderMessages()}
            <TypingIndicator typingUsers={typingUsers} />
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <MessageComposer
        conversationId={conversationId}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        onSendMessage={handleSendMessage}
      />

      {/* Delete confirm dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, message: null })}
        onConfirm={handleDelete}
        title="Delete Message"
        message="Delete this message for everyone? This cannot be undone."
        confirmText="Delete"
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
};

export default ChatPanel;
