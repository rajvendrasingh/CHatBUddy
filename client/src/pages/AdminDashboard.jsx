import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, MessageSquare, TrendingUp, ArrowLeft, Shield, Ban, Trash2, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { adminService } from '../services/admin.service.js';
import { formatConversationTime } from '../utils/formatters.js';
import toast from 'react-hot-toast';

const StatCard = ({ icon: Icon, label, value, color = 'brand' }) => {
  const colors = {
    brand: 'bg-brand-primary/20 text-brand-primary',
    blue: 'bg-blue-500/20 text-blue-400',
    purple: 'bg-purple-500/20 text-purple-400',
    orange: 'bg-orange-500/20 text-orange-400',
  };
  return (
    <div className="bg-dark-panel/50 border border-dark-border rounded-2xl p-5">
      <div className={`w-10 h-10 rounded-xl ${colors[color]} flex items-center justify-center mb-3`}>
        <Icon size={20} />
      </div>
      <p className="text-2xl font-bold text-text-primary">{value?.toLocaleString() ?? '—'}</p>
      <p className="text-text-secondary text-sm mt-1">{label}</p>
    </div>
  );
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [confirmDialog, setConfirmDialog] = useState({ open: false, user: null, action: null });
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    adminService.getStats()
      .then(({ data }) => setStats(data.data))
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setUsersLoading(true);
    adminService.getUsers({ search, page, limit: 15 })
      .then(({ data }) => {
        setUsers(data.data);
        setPagination(data.pagination);
      })
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setUsersLoading(false));
  }, [search, page]);

  const handleConfirm = async () => {
    const { user: u, action } = confirmDialog;
    setActionLoading(true);
    try {
      if (action === 'toggle') {
        await adminService.toggleUserActive(u._id);
        setUsers((prev) => prev.map((x) => x._id === u._id ? { ...x, isActive: !x.isActive } : x));
        toast.success(`User ${u.isActive ? 'deactivated' : 'activated'}`);
      } else if (action === 'delete') {
        await adminService.deleteUser(u._id);
        setUsers((prev) => prev.filter((x) => x._id !== u._id));
        toast.success('User removed');
      }
      setConfirmDialog({ open: false, user: null, action: null });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg">
      <div className="max-w-6xl mx-auto pt-8 px-4 pb-16">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate('/chat')} className="p-2 rounded-xl hover:bg-dark-hover text-text-secondary">
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            <Shield size={22} className="text-brand-primary" />
            <h1 className="text-xl font-semibold text-text-primary">Admin Dashboard</h1>
          </div>
        </div>

        {/* Stats grid */}
        {loading ? (
          <div className="flex justify-center py-8"><Spinner size="lg" /></div>
        ) : stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            <StatCard icon={Users} label="Total Users" value={stats.stats.totalUsers} color="brand" />
            <StatCard icon={Users} label="Active Users" value={stats.stats.activeUsers} color="blue" />
            <StatCard icon={MessageSquare} label="Conversations" value={stats.stats.totalConversations} color="purple" />
            <StatCard icon={MessageSquare} label="Messages" value={stats.stats.totalMessages} color="orange" />
            <StatCard icon={TrendingUp} label="New Today" value={stats.stats.newUsersToday} color="brand" />
            <StatCard icon={Users} label="Online Now" value={stats.stats.onlineUsers} color="blue" />
          </div>
        )}

        {/* User management */}
        <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-dark-border">
            <h2 className="font-semibold text-text-primary">Users</h2>
            <div className="relative w-56">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search users..."
                className="input-field py-2 pl-9 text-sm"
              />
            </div>
          </div>

          {usersLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-dark-border">
                      {['User', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h) => (
                        <th key={h} className="text-left text-xs text-text-secondary uppercase tracking-wider px-4 py-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-border/50">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-dark-hover/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar src={u.avatar} name={u.displayName} size="sm" online={u.isOnline} />
                            <div>
                              <p className="text-sm text-text-primary font-medium">{u.displayName}</p>
                              <p className="text-xs text-text-secondary">@{u.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-text-secondary">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-brand-primary/20 text-brand-primary' : 'bg-dark-hover text-text-secondary'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${u.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-text-secondary">{formatConversationTime(u.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            {u.role !== 'admin' && (
                              <>
                                <button
                                  onClick={() => setConfirmDialog({ open: true, user: u, action: 'toggle' })}
                                  className="p-1.5 rounded-lg text-text-secondary hover:text-orange-400 hover:bg-orange-500/10 transition-colors"
                                  title={u.isActive ? 'Deactivate' : 'Activate'}
                                >
                                  <Ban size={14} />
                                </button>
                                <button
                                  onClick={() => setConfirmDialog({ open: true, user: u, action: 'delete' })}
                                  className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                  title="Delete"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-dark-border">
                  <p className="text-xs text-text-secondary">
                    {pagination.total} total users
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-1 rounded text-text-secondary hover:text-text-primary disabled:opacity-30"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className="text-sm text-text-secondary">{page} / {pagination.pages}</span>
                    <button
                      onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                      disabled={page >= pagination.pages}
                      className="p-1 rounded text-text-secondary hover:text-text-primary disabled:opacity-30"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, user: null, action: null })}
        onConfirm={handleConfirm}
        title={confirmDialog.action === 'delete' ? 'Delete User' : confirmDialog.user?.isActive ? 'Deactivate User' : 'Activate User'}
        message={
          confirmDialog.action === 'delete'
            ? `Permanently remove ${confirmDialog.user?.displayName}'s account?`
            : `${confirmDialog.user?.isActive ? 'Deactivate' : 'Activate'} account for ${confirmDialog.user?.displayName}?`
        }
        confirmText={confirmDialog.action === 'delete' ? 'Delete' : confirmDialog.user?.isActive ? 'Deactivate' : 'Activate'}
        variant={confirmDialog.action === 'delete' ? 'danger' : 'primary'}
        loading={actionLoading}
      />
    </div>
  );
};

export default AdminDashboard;
