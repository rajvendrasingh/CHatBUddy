import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { MoreVertical, Reply, Edit2, Trash2, Star, Copy, Share2, Check, CheckCheck, Download } from 'lucide-react';
import Avatar from '../ui/Avatar.jsx';
import { formatMessageTime, formatFileSize } from '../../utils/formatters.js';
import { useAuth } from '../../context/AuthContext.jsx';

const ReactionBar = ({ reactions, onReact }) => {
  const { user } = useAuth();
  if (!reactions || reactions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {reactions.map((r) => {
        const count = r.users?.length || 0;
        const hasReacted = r.users?.some((u) => u === user._id || u?._id === user._id);
        return (
          <button
            key={r.emoji}
            onClick={() => onReact(r.emoji)}
            className={`flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs transition-colors ${
              hasReacted
                ? 'bg-brand-primary/20 border border-brand-primary/40'
                : 'bg-dark-hover border border-dark-border'
            }`}
          >
            <span>{r.emoji}</span>
            <span className="text-text-secondary">{count}</span>
          </button>
        );
      })}
    </div>
  );
};

const EmojiPicker = ({ onSelect }) => {
  const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '👏'];
  return (
    <div className="absolute bottom-full mb-1 left-0 bg-dark-panel border border-dark-border rounded-xl px-2 py-1 flex gap-1 shadow-dropdown z-20">
      {QUICK_EMOJIS.map((e) => (
        <button key={e} onClick={() => onSelect(e)} className="text-lg hover:scale-125 transition-transform p-0.5">
          {e}
        </button>
      ))}
    </div>
  );
};

const MessageBubble = ({
  message,
  isOwn,
  showAvatar = true,
  onReply,
  onEdit,
  onDelete,
  onStar,
  onReact,
  onForward,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const menuRef = useRef(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content || '');
    setMenuOpen(false);
  };

  const isDeleted = message.isDeleted;
  const isStarred = message.isStarred?.some(
    (u) => u === message.sender?._id || u?._id === message.sender?._id
  );

  const renderStatus = () => {
    if (!isOwn) return null;
    const isRead = message.readBy?.some(
      (r) => r.user !== message.sender?._id && r.user?._id !== message.sender?._id
    );
    if (isRead) return <CheckCheck size={14} className="text-brand-primary" />;
    const isDelivered = message.deliveredTo?.length > 0;
    if (isDelivered) return <CheckCheck size={14} className="text-text-secondary" />;
    return <Check size={14} className="text-text-secondary" />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`group flex gap-2 mb-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {!isOwn && showAvatar && (
        <Avatar
          src={message.sender?.avatar}
          name={message.sender?.displayName}
          size="sm"
          className="self-end mb-1"
        />
      )}
      {!isOwn && !showAvatar && <div className="w-9 flex-shrink-0" />}

      <div className={`relative max-w-[70%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Reply preview */}
        {message.replyTo && !isDeleted && (
          <div className={`text-xs mb-1 px-3 py-2 rounded-lg border-l-4 border-brand-primary ${
            isOwn ? 'bg-dark-msgOut/70' : 'bg-dark-panel'
          } max-w-full truncate`}>
            <p className="text-brand-primary font-medium text-xs mb-0.5">
              {message.replyTo.sender?.displayName || 'Unknown'}
            </p>
            <p className="text-text-secondary truncate">{message.replyTo.content || '📎 Attachment'}</p>
          </div>
        )}

        {/* Forwarded label */}
        {message.forwardedFrom && !isDeleted && (
          <p className={`text-xs text-text-secondary italic mb-1 ${isOwn ? 'text-right' : 'text-left'}`}>
            ↪ Forwarded
          </p>
        )}

        <div className="relative">
          {/* Context menu trigger */}
          {!isDeleted && (
            <div className={`absolute top-1 ${isOwn ? '-left-8' : '-right-8'} hidden group-hover:flex items-center gap-1 z-10`}>
              <button
                onClick={() => setEmojiPickerOpen((p) => !p)}
                className="p-1 rounded-full bg-dark-panel text-text-secondary hover:text-text-primary text-sm"
                title="React"
              >
                😊
              </button>
              <button
                onClick={() => setMenuOpen((p) => !p)}
                className="p-1 rounded-full bg-dark-panel text-text-secondary hover:text-text-primary"
              >
                <MoreVertical size={14} />
              </button>
            </div>
          )}

          {/* Emoji picker */}
          {emojiPickerOpen && (
            <div className={`absolute z-20 ${isOwn ? 'right-0' : 'left-0'} bottom-full`}>
              <EmojiPicker
                onSelect={(emoji) => {
                  onReact(message._id, emoji);
                  setEmojiPickerOpen(false);
                }}
              />
            </div>
          )}

          {/* Context menu */}
          {menuOpen && (
            <div
              ref={menuRef}
              className={`absolute z-20 ${isOwn ? 'right-full mr-2' : 'left-full ml-2'} top-0 bg-dark-panel border border-dark-border rounded-xl shadow-dropdown min-w-[160px] overflow-hidden`}
            >
              {[
                { icon: Reply, label: 'Reply', action: () => { onReply(message); setMenuOpen(false); } },
                !isOwn && { icon: Share2, label: 'Forward', action: () => { onForward(message); setMenuOpen(false); } },
                isOwn && message.messageType === 'text' && { icon: Edit2, label: 'Edit', action: () => { onEdit(message); setMenuOpen(false); } },
                { icon: Copy, label: 'Copy', action: handleCopy },
                { icon: Star, label: isStarred ? 'Unstar' : 'Star', action: () => { onStar(message._id); setMenuOpen(false); } },
                isOwn && { icon: Trash2, label: 'Delete', action: () => { onDelete(message); setMenuOpen(false); }, danger: true },
              ].filter(Boolean).map((item) => (
                <button
                  key={item.label}
                  onClick={item.action}
                  className={`flex items-center gap-3 w-full px-4 py-2.5 text-sm hover:bg-dark-hover transition-colors ${
                    item.danger ? 'text-red-400' : 'text-text-primary'
                  }`}
                >
                  <item.icon size={15} />
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {/* Bubble */}
          <div className={`${isOwn ? 'chat-bubble-out' : 'chat-bubble-in'} px-3 py-2 max-w-full`}>
            {isDeleted ? (
              <p className="text-text-secondary italic text-sm">🚫 This message was deleted</p>
            ) : (
              <>
                {/* Image attachment */}
                {message.attachments?.map((att, idx) => (
                  <div key={idx} className="mb-2">
                    {att.type === 'image' ? (
                      <img
                        src={att.url}
                        alt={att.filename || 'Image'}
                        className="max-w-full rounded-lg max-h-72 object-cover cursor-pointer"
                        onClick={() => window.open(att.url, '_blank')}
                      />
                    ) : (
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-3 p-3 bg-dark-bg/40 rounded-lg hover:bg-dark-bg/60 transition-colors"
                      >
                        <div className="p-2 bg-brand-primary/20 rounded-lg">
                          <Download size={18} className="text-brand-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-text-primary truncate">{att.filename || 'Document'}</p>
                          <p className="text-xs text-text-secondary">{att.size ? formatFileSize(att.size) : ''}</p>
                        </div>
                      </a>
                    )}
                  </div>
                ))}

                {/* Text content */}
                {message.content && (
                  <p className="text-sm break-words leading-relaxed whitespace-pre-wrap">
                    {message.content}
                  </p>
                )}
              </>
            )}

            {/* Footer: time + status */}
            <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
              {message.isEdited && !isDeleted && (
                <span className="text-[10px] text-text-secondary italic">edited</span>
              )}
              <span className="text-[10px] text-text-secondary">
                {formatMessageTime(message.createdAt)}
              </span>
              {renderStatus()}
            </div>
          </div>
        </div>

        {/* Reactions */}
        <ReactionBar reactions={message.reactions} onReact={(emoji) => onReact(message._id, emoji)} />
      </div>
    </motion.div>
  );
};

export default MessageBubble;
