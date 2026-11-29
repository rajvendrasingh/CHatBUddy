import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowLeft, Users } from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { userService } from '../services/user.service.js';
import { conversationService } from '../services/conversation.service.js';
import { useChat } from '../context/ChatContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import toast from 'react-hot-toast';

const NewChat = () => {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(null);
  const debouncedQuery = useDebounce(query, 350);
  const { addConversation, setActiveConversation } = useChat();
  const navigate = useNavigate();

  useEffect(() => {
    if (!debouncedQuery.trim()) { setUsers([]); return; }
    setLoading(true);
    userService.search(debouncedQuery)
      .then(({ data }) => setUsers(data.data))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  const handleSelect = async (user) => {
    setCreating(user._id);
    try {
      const { data } = await conversationService.getOrCreatePrivate(user._id);
      const conv = data.data.conversation;
      addConversation(conv);
      setActiveConversation(conv);
      navigate(`/chat/${conv._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to open conversation');
    } finally {
      setCreating(null);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg flex flex-col max-w-lg mx-auto pt-8 px-4">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-dark-hover text-text-secondary hover:text-text-primary transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-semibold text-text-primary">New Chat</h1>
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users by name, username or email..."
          className="input-field pl-10"
          autoFocus
        />
      </div>

      <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : users.length === 0 && query ? (
          <div className="text-center py-8 text-text-secondary text-sm">No users found</div>
        ) : users.length === 0 ? (
          <div className="text-center py-8 text-text-secondary text-sm flex flex-col items-center gap-2">
            <Users size={32} className="text-dark-hover" />
            <p>Search for people to chat with</p>
          </div>
        ) : (
          users.map((u) => (
            <button
              key={u._id}
              onClick={() => handleSelect(u)}
              disabled={!!creating}
              className="flex items-center gap-3 w-full px-4 py-3 hover:bg-dark-hover transition-colors border-b border-dark-border/50 last:border-0"
            >
              <Avatar src={u.avatar} name={u.displayName} size="md" online={u.isOnline} />
              <div className="flex-1 text-left min-w-0">
                <p className="text-text-primary font-medium text-sm">{u.displayName}</p>
                <p className="text-text-secondary text-xs">@{u.username}</p>
              </div>
              {creating === u._id && <Spinner size="sm" />}
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default NewChat;
