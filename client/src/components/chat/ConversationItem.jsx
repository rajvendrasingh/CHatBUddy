import { memo } from 'react';
import Avatar from '../ui/Avatar.jsx';
import { formatConversationTime, truncate } from '../../utils/formatters.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Check, CheckCheck, Image, FileText } from 'lucide-react';

const ConversationItem = memo(({ conversation, isActive, onClick }) => {
  const { user } = useAuth();
  const { onlineUsers } = useSocket();

  const isGroup = conversation.type === 'group';
  const other = isGroup
    ? null
    : conversation.participants?.find((p) => p._id !== user._id && p._id?.toString() !== user._id?.toString());

  const name = isGroup ? conversation.groupName : other?.displayName || 'Unknown';
  const avatar = isGroup ? conversation.groupAvatar : other?.avatar;
  const isOnline = !isGroup && other && onlineUsers.has(other._id?.toString() || other._id);

  const lastMsg = conversation.lastMessage;
  const isOwn = lastMsg?.sender?._id === user._id || lastMsg?.sender === user._id;

  const getLastMessagePreview = () => {
    if (!lastMsg) return 'Start a conversation';
    if (lastMsg.isDeleted) return '🚫 This message was deleted';
    if (lastMsg.messageType === 'image') return '📷 Photo';
    if (lastMsg.messageType === 'document') return '📄 Document';
    const prefix = isGroup && !isOwn ? `${lastMsg.sender?.displayName?.split(' ')[0]}: ` : '';
    return prefix + truncate(lastMsg.content || '', 40);
  };

  const getDeliveryIcon = () => {
    if (!lastMsg || !isOwn) return null;
    const isRead = lastMsg.readBy?.some(
      (r) => r.user !== user._id && r.user?._id !== user._id
    );
    if (isRead) return <CheckCheck size={14} className="text-brand-primary flex-shrink-0" />;
    return <Check size={14} className="text-text-secondary flex-shrink-0" />;
  };

  return (
    <div
      onClick={onClick}
      className={`sidebar-item ${isActive ? 'active' : ''} border-b border-dark-border/30 cursor-pointer`}
    >
      <Avatar src={avatar} name={name} size="md" online={isOnline} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <span className="font-medium text-sm text-text-primary truncate">{name}</span>
          <span className="text-xs text-text-secondary flex-shrink-0 ml-2">
            {formatConversationTime(lastMsg?.createdAt || conversation.updatedAt)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 min-w-0">
            {getDeliveryIcon()}
            <p className="text-xs text-text-secondary truncate">{getLastMessagePreview()}</p>
          </div>
          {conversation.unreadCount > 0 && (
            <span className="unread-badge ml-2">{conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}</span>
          )}
        </div>
      </div>
    </div>
  );
});

export default ConversationItem;
