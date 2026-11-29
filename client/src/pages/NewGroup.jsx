import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowLeft, X, Camera, Users } from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { userService } from '../services/user.service.js';
import { conversationService } from '../services/conversation.service.js';
import { useChat } from '../context/ChatContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import toast from 'react-hot-toast';

const NewGroup = () => {
  const [step, setStep] = useState(1); // 1: select members, 2: group info
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [creating, setCreating] = useState(false);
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

  const toggleSelect = (user) => {
    setSelected((prev) => {
      const exists = prev.find((u) => u._id === user._id);
      return exists ? prev.filter((u) => u._id !== user._id) : [...prev, user];
    });
  };

  const handleCreate = async () => {
    if (!groupName.trim()) { toast.error('Group name is required'); return; }
    if (selected.length < 1) { toast.error('Select at least one member'); return; }
    setCreating(true);
    try {
      const formData = new FormData();
      formData.append('groupName', groupName.trim());
      if (groupDesc) formData.append('groupDescription', groupDesc.trim());
      selected.forEach((u) => formData.append('members', u._id));
      if (avatar) formData.append('groupAvatar', avatar);

      const { data } = await conversationService.createGroup(formData);
      const conv = data.data.conversation;
      addConversation(conv);
      setActiveConversation(conv);
      toast.success('Group created!');
      navigate(`/chat/${conv._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg flex flex-col max-w-lg mx-auto pt-8 px-4">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => step === 1 ? navigate(-1) : setStep(1)} className="p-2 rounded-xl hover:bg-dark-hover text-text-secondary">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-semibold text-text-primary">
          {step === 1 ? 'Add Members' : 'Group Info'}
        </h1>
      </div>

      {step === 1 ? (
        <>
          {/* Selected chips */}
          {selected.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {selected.map((u) => (
                <div key={u._id} className="flex items-center gap-1.5 bg-brand-primary/20 border border-brand-primary/40 rounded-full px-3 py-1">
                  <Avatar src={u.avatar} name={u.displayName} size="xs" />
                  <span className="text-xs text-text-primary">{u.displayName.split(' ')[0]}</span>
                  <button onClick={() => toggleSelect(u)} className="text-text-secondary hover:text-text-primary ml-0.5">
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search users..." className="input-field pl-10" autoFocus />
          </div>

          <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden flex-1 mb-4">
            {loading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : users.length === 0 ? (
              <div className="text-center py-8 text-text-secondary text-sm">
                {query ? 'No users found' : 'Search for members to add'}
              </div>
            ) : (
              users.map((u) => {
                const isSelected = selected.some((s) => s._id === u._id);
                return (
                  <button
                    key={u._id}
                    onClick={() => toggleSelect(u)}
                    className="flex items-center gap-3 w-full px-4 py-3 hover:bg-dark-hover transition-colors border-b border-dark-border/50 last:border-0"
                  >
                    <Avatar src={u.avatar} name={u.displayName} size="md" />
                    <div className="flex-1 text-left">
                      <p className="text-text-primary text-sm font-medium">{u.displayName}</p>
                      <p className="text-text-secondary text-xs">@{u.username}</p>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-brand-primary border-brand-primary' : 'border-dark-border'}`}>
                      {isSelected && <svg viewBox="0 0 12 12" className="w-3 h-3 text-white fill-current"><path d="M10 3L5 8.5 2 5.5"/></svg>}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <button
            onClick={() => setStep(2)}
            disabled={selected.length === 0}
            className="btn-primary w-full"
          >
            Next ({selected.length} selected)
          </button>
        </>
      ) : (
        <>
          {/* Group avatar */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative">
              {avatar ? (
                <img src={URL.createObjectURL(avatar)} className="w-24 h-24 rounded-full object-cover" alt="Group" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-dark-panel border-2 border-dark-border flex items-center justify-center">
                  <Users size={32} className="text-text-secondary" />
                </div>
              )}
              <label className="absolute bottom-0 right-0 w-8 h-8 bg-brand-primary rounded-full flex items-center justify-center cursor-pointer hover:bg-brand-primaryDark transition-colors">
                <Camera size={16} className="text-white" />
                <input type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files[0])} className="hidden" />
              </label>
            </div>
          </div>

          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-xs text-text-secondary mb-1.5">Group Name *</label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name"
                className="input-field"
                autoFocus
                maxLength={100}
              />
            </div>
            <div>
              <label className="block text-xs text-text-secondary mb-1.5">Description (optional)</label>
              <textarea
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder="What is this group about?"
                className="input-field resize-none"
                rows={3}
                maxLength={500}
              />
            </div>
          </div>

          {/* Selected members preview */}
          <div className="mb-6">
            <p className="text-xs text-text-secondary mb-2">{selected.length} members</p>
            <div className="flex flex-wrap gap-2">
              {selected.map((u) => (
                <div key={u._id} className="flex items-center gap-1.5 bg-dark-panel border border-dark-border rounded-full px-3 py-1">
                  <Avatar src={u.avatar} name={u.displayName} size="xs" />
                  <span className="text-xs text-text-primary">{u.displayName.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>

          <button onClick={handleCreate} disabled={creating || !groupName.trim()} className="btn-primary w-full">
            {creating ? 'Creating...' : 'Create Group'}
          </button>
        </>
      )}
    </div>
  );
};

export default NewGroup;
