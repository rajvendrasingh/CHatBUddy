import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MessageSquare, Users, Archive, Star, Bell, Settings, LogOut,
  Search, Plus, Moon, Sun, Shield,
} from 'lucide-react';
import Avatar from '../ui/Avatar.jsx';
import ConversationItem from '../chat/ConversationItem.jsx';
import { ConversationListSkeleton } from '../ui/SkeletonList.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useChat } from '../../context/ChatContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { conversationService } from '../../services/conversation.service.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import toast from 'react-hot-toast';

const NAV_ITEMS = [
  { icon: MessageSquare, label: 'Chats', key: 'chats' },
  { icon: Users, label: 'Groups', key: 'groups' },
  { icon: Archive, label: 'Archived', key: 'archived' },
  { icon: Star, label: 'Starred', key: 'starred' },
  { icon: Bell, label: 'Notifications', key: 'notifications' },
];

const Sidebar = () => {
  const [activeTab, setActiveTab] = useState('chats');
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const debouncedSearch = useDebounce(searchText, 300);

  const { user, logout } = useAuth();
  const { toggleTheme, theme } = useTheme();
  const { conversations, setConversations, activeConversation, setActiveConversation, addConversation, updateLastMessage, incrementUnread } = useChat();
  const { on, off } = useSocket();
  const navigate = useNavigate();

  const fetchConversations = async (archived = false) => {
    setLoading(true);
    try {
      const { data } = await conversationService.getAll(archived);
      setConversations(data.data.conversations);
    } catch {
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations(activeTab === 'archived');
  }, [activeTab]);

  // Listen for new messages to update conversation list
  useEffect(() => {
    const handleNewMessage = ({ message }) => {
      const convId = message.conversation?._id || message.conversation;
      updateLastMessage(convId, message);

      if (!activeConversation || activeConversation._id !== convId) {
        if (message.sender?._id !== user._id && message.sender !== user._id) {
          incrementUnread(convId);
        }
      }
    };

    on('message:new', handleNewMessage);
    return () => off('message:new', handleNewMessage);
  }, [on, off, activeConversation, user._id, updateLastMessage, incrementUnread]);

  const handleSelectConversation = (conversation) => {
    setActiveConversation(conversation);
    navigate(`/chat/${conversation._id}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const filteredConversations = conversations.filter((c) => {
    if (!debouncedSearch) return true;
    const q = debouncedSearch.toLowerCase();
    if (c.type === 'group') return c.groupName?.toLowerCase().includes(q);
    const other = c.participants?.find((p) => p._id !== user._id);
    return (
      other?.displayName?.toLowerCase().includes(q) ||
      other?.username?.toLowerCase().includes(q)
    );
  });

  const displayedConversations = activeTab === 'groups'
    ? filteredConversations.filter((c) => c.type === 'group')
    : filteredConversations;

  return (
    <div className="flex h-full">
      {/* Icon rail */}
      <div className="w-16 bg-dark-sidebar flex flex-col items-center py-4 gap-2 border-r border-dark-border">
        {/* Logo */}
        <div
          className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center mb-2 cursor-pointer"
          onClick={() => navigate('/chat')}
        >
          <MessageSquare size={20} className="text-white" />
        </div>

        <div className="flex-1 flex flex-col gap-1 mt-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                setActiveTab(item.key);
                if (item.key === 'starred') navigate('/starred');
                else if (item.key === 'notifications') navigate('/notifications');
              }}
              title={item.label}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                activeTab === item.key
                  ? 'bg-brand-primary text-white'
                  : 'text-text-secondary hover:bg-dark-hover hover:text-text-primary'
              }`}
            >
              <item.icon size={20} />
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1">
          {user?.role === 'admin' && (
            <button
              onClick={() => navigate('/admin')}
              title="Admin"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-text-secondary hover:bg-dark-hover hover:text-brand-primary transition-colors"
            >
              <Shield size={20} />
            </button>
          )}
          <button
            onClick={toggleTheme}
            title="Toggle theme"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-text-secondary hover:bg-dark-hover hover:text-text-primary transition-colors"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button
            onClick={() => navigate('/settings')}
            title="Settings"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-text-secondary hover:bg-dark-hover hover:text-text-primary transition-colors"
          >
            <Settings size={20} />
          </button>
          <button
            onClick={() => navigate('/profile')}
            title="Profile"
          >
            <Avatar src={user?.avatar} name={user?.displayName} size="sm" />
          </button>
        </div>
      </div>

      {/* Conversation list panel */}
      <div className="w-80 bg-dark-sidebar flex flex-col border-r border-dark-border">
        {/* Header */}
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-lg font-semibold text-text-primary">
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </h1>
            <div className="flex gap-1">
              {activeTab === 'chats' && (
                <button
                  onClick={() => navigate('/new-chat')}
                  className="p-1.5 rounded-lg text-text-secondary hover:text-brand-primary hover:bg-dark-hover transition-colors"
                  title="New chat"
                >
                  <Plus size={18} />
                </button>
              )}
              {activeTab === 'groups' && (
                <button
                  onClick={() => navigate('/new-group')}
                  className="p-1.5 rounded-lg text-text-secondary hover:text-brand-primary hover:bg-dark-hover transition-colors"
                  title="Create group"
                >
                  <Plus size={18} />
                </button>
              )}
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search conversations..."
              className="w-full bg-dark-input text-sm text-text-primary placeholder-text-secondary rounded-xl pl-9 pr-3 py-2.5 outline-none focus:ring-1 focus:ring-brand-primary/50"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <ConversationListSkeleton />
          ) : displayedConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="w-14 h-14 rounded-full bg-dark-panel flex items-center justify-center mb-3">
                <MessageSquare size={24} className="text-text-secondary" />
              </div>
              <p className="text-text-secondary text-sm">
                {debouncedSearch ? 'No conversations found' : 'No conversations yet'}
              </p>
              {!debouncedSearch && (
                <button
                  onClick={() => navigate('/new-chat')}
                  className="mt-3 text-brand-primary text-sm hover:underline"
                >
                  Start a new chat
                </button>
              )}
            </div>
          ) : (
            displayedConversations.map((conv) => (
              <ConversationItem
                key={conv._id}
                conversation={conv}
                isActive={activeConversation?._id === conv._id}
                onClick={() => handleSelectConversation(conv)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
