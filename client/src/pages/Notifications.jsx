import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Check, CheckCheck } from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { notificationService } from '../services/notification.service.js';
import { formatConversationTime } from '../utils/formatters.js';
import toast from 'react-hot-toast';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchNotifications = () => {
    notificationService.getAll()
      .then(({ data }) => setNotifications(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchNotifications(); }, []);

  const handleMarkAllRead = async () => {
    await notificationService.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    toast.success('All marked as read');
  };

  const handleClick = async (notif) => {
    if (!notif.isRead) {
      await notificationService.markAsRead(notif._id);
      setNotifications((prev) => prev.map((n) => n._id === notif._id ? { ...n, isRead: true } : n));
    }
    if (notif.conversation) {
      navigate(`/chat/${notif.conversation._id || notif.conversation}`);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const typeLabel = {
    new_message: 'sent you a message',
    group_message: 'sent a group message',
    group_invite: 'added you to a group',
    mention: 'mentioned you',
    system: 'System notification',
  };

  return (
    <div className="min-h-screen bg-dark-bg">
      <div className="max-w-2xl mx-auto pt-8 px-4">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-dark-hover text-text-secondary">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-semibold text-text-primary flex items-center gap-2">
              <Bell size={20} className="text-brand-primary" />
              Notifications
              {unreadCount > 0 && (
                <span className="unread-badge text-xs">{unreadCount}</span>
              )}
            </h1>
          </div>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} className="text-brand-primary text-sm hover:underline flex items-center gap-1">
              <CheckCheck size={14} />
              Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Bell size={48} className="text-dark-hover mb-4" />
            <p className="text-text-secondary">No notifications</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notif) => (
              <div
                key={notif._id}
                onClick={() => handleClick(notif)}
                className={`flex items-start gap-3 p-4 rounded-2xl cursor-pointer transition-colors border ${
                  notif.isRead
                    ? 'bg-dark-panel/30 border-dark-border/50 hover:bg-dark-panel/50'
                    : 'bg-brand-primary/5 border-brand-primary/20 hover:bg-brand-primary/10'
                }`}
              >
                <Avatar src={notif.sender?.avatar} name={notif.sender?.displayName} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary">
                    <strong>{notif.sender?.displayName}</strong>{' '}
                    <span className="text-text-secondary">{typeLabel[notif.type]}</span>
                  </p>
                  {notif.content && (
                    <p className="text-xs text-text-secondary mt-0.5 truncate">{notif.content}</p>
                  )}
                  <p className="text-xs text-text-secondary mt-1">{formatConversationTime(notif.createdAt)}</p>
                </div>
                {!notif.isRead && <div className="w-2 h-2 rounded-full bg-brand-primary flex-shrink-0 mt-1.5" />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
