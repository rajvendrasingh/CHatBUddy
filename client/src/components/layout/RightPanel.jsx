import { X, Phone, Video, Ban, Star, Archive, Users, Image, FileText } from 'lucide-react';
import Avatar from '../ui/Avatar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useChat } from '../../context/ChatContext.jsx';
import { formatLastSeen } from '../../utils/formatters.js';
import { useSocket } from '../../context/SocketContext.jsx';

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 py-3 border-b border-dark-border/50">
    <Icon size={18} className="text-text-secondary mt-0.5 flex-shrink-0" />
    <div>
      <p className="text-xs text-text-secondary mb-0.5">{label}</p>
      <p className="text-sm text-text-primary">{value || '—'}</p>
    </div>
  </div>
);

const RightPanel = () => {
  const { user } = useAuth();
  const { activeConversation, setRightPanelOpen } = useChat();
  const { onlineUsers } = useSocket();

  if (!activeConversation) return null;

  const isGroup = activeConversation.type === 'group';
  const other = !isGroup
    ? activeConversation.participants?.find((p) => p._id !== user._id)
    : null;

  const name = isGroup ? activeConversation.groupName : other?.displayName;
  const avatar = isGroup ? activeConversation.groupAvatar : other?.avatar;
  const isOnline = !isGroup && other && onlineUsers.has(other._id?.toString());

  return (
    <div className="w-80 bg-dark-sidebar border-l border-dark-border flex flex-col h-full animate-slide-right">
      {/* Header */}
      <div className="panel-header justify-between flex-shrink-0">
        <h2 className="font-semibold text-text-primary">
          {isGroup ? 'Group Info' : 'Contact Info'}
        </h2>
        <button
          onClick={() => setRightPanelOpen(false)}
          className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-dark-hover transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Profile section */}
        <div className="flex flex-col items-center py-8 px-4 bg-dark-panel/30">
          <Avatar src={avatar} name={name} size="2xl" online={isOnline} />
          <h3 className="text-lg font-semibold text-text-primary mt-4">{name}</h3>
          {!isGroup && (
            <p className="text-sm text-brand-primary mt-1">
              {isOnline ? 'Online' : other?.lastSeen ? `Last seen ${formatLastSeen(other.lastSeen)}` : 'Offline'}
            </p>
          )}
          {isGroup && (
            <p className="text-sm text-text-secondary mt-1">
              {activeConversation.participants?.length} members
            </p>
          )}
        </div>

        {/* Info rows */}
        <div className="px-4 py-2">
          {!isGroup && (
            <>
              <InfoRow icon={() => <span className="text-xs">@</span>} label="Username" value={other?.username} />
              <InfoRow icon={() => <span className="text-xs">ℹ</span>} label="About" value={other?.about} />
            </>
          )}
          {isGroup && (
            <InfoRow icon={() => <span className="text-xs">ℹ</span>} label="Description" value={activeConversation.groupDescription || 'No description'} />
          )}
        </div>

        {/* Group members */}
        {isGroup && (
          <div className="px-4 py-2">
            <h4 className="text-xs text-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
              <Users size={12} />
              Members
            </h4>
            <div className="space-y-1">
              {activeConversation.participants?.map((p) => {
                const isAdmin = activeConversation.admins?.some(
                  (a) => a._id === p._id || a === p._id
                );
                const isOnlineMember = onlineUsers.has(p._id?.toString());
                return (
                  <div key={p._id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-dark-hover transition-colors">
                    <Avatar src={p.avatar} name={p.displayName} size="sm" online={isOnlineMember} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-text-primary truncate">
                        {p.displayName}
                        {p._id === user._id ? ' (You)' : ''}
                      </p>
                      <p className="text-xs text-text-secondary">@{p.username}</p>
                    </div>
                    {isAdmin && (
                      <span className="text-[10px] bg-brand-primary/20 text-brand-primary px-1.5 py-0.5 rounded">
                        Admin
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="px-4 py-4 space-y-1">
          <button className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-text-secondary hover:bg-dark-hover hover:text-text-primary transition-colors">
            <Archive size={16} />
            Archive Conversation
          </button>
          {!isGroup && (
            <button className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition-colors">
              <Ban size={16} />
              Block User
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default RightPanel;
