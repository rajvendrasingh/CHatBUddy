import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { messageService } from '../services/message.service.js';
import { formatConversationTime } from '../utils/formatters.js';

const StarredMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    messageService.getStarredMessages()
      .then(({ data }) => setMessages(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-dark-bg">
      <div className="max-w-2xl mx-auto pt-8 px-4">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-dark-hover text-text-secondary">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-semibold text-text-primary flex items-center gap-2">
            <Star size={20} className="text-brand-primary" />
            Starred Messages
          </h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Star size={48} className="text-dark-hover mb-4" />
            <p className="text-text-secondary">No starred messages yet</p>
            <p className="text-text-secondary text-sm mt-1">Star messages to quickly find them here</p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg._id}
                onClick={() => navigate(`/chat/${msg.conversation?._id || msg.conversation}`)}
                className="bg-dark-panel/50 border border-dark-border rounded-2xl p-4 cursor-pointer hover:bg-dark-panel transition-colors"
              >
                <div className="flex items-center gap-3 mb-2">
                  <Avatar src={msg.sender?.avatar} name={msg.sender?.displayName} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-text-primary">{msg.sender?.displayName}</p>
                    <p className="text-xs text-text-secondary">
                      {msg.conversation?.type === 'group' ? msg.conversation.groupName : 'Direct Message'}
                    </p>
                  </div>
                  <span className="ml-auto text-xs text-text-secondary">{formatConversationTime(msg.createdAt)}</span>
                </div>
                <p className="text-sm text-text-primary leading-relaxed">
                  {msg.isDeleted ? '🚫 This message was deleted' : msg.content || '📎 Attachment'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StarredMessages;
