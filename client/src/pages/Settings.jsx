import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Moon, Sun, Bell, Lock, Shield, Eye, LogOut, ChevronRight, Monitor } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { userService } from '../services/user.service.js';
import toast from 'react-hot-toast';

const SettingRow = ({ icon: Icon, label, value, onClick, danger = false }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-3 w-full px-4 py-3.5 hover:bg-dark-hover transition-colors rounded-xl ${danger ? 'text-red-400' : 'text-text-primary'}`}
  >
    <Icon size={18} className={danger ? 'text-red-400' : 'text-text-secondary'} />
    <span className="flex-1 text-left text-sm">{label}</span>
    {value && <span className="text-xs text-text-secondary">{value}</span>}
    <ChevronRight size={16} className="text-text-secondary" />
  </button>
);

const Toggle = ({ checked, onChange }) => (
  <button
    onClick={() => onChange(!checked)}
    className={`w-11 h-6 rounded-full transition-colors ${checked ? 'bg-brand-primary' : 'bg-dark-hover'} relative flex-shrink-0`}
  >
    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
  </button>
);

const Settings = () => {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [showPwdForm, setShowPwdForm] = useState(false);

  const privacySettings = user?.privacySettings || {};
  const notifSettings = user?.notificationSettings || {};

  const handlePrivacyChange = async (key, value) => {
    try {
      await userService.updatePrivacy({ [key]: value });
      updateUser({ privacySettings: { ...privacySettings, [key]: value } });
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleNotifChange = async (key, value) => {
    try {
      await userService.updateNotifications({ [key]: value });
      updateUser({ notificationSettings: { ...notifSettings, [key]: value } });
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!oldPwd || !newPwd) return;
    setChangingPwd(true);
    try {
      await userService.changePassword({ currentPassword: oldPwd, newPassword: newPwd });
      toast.success('Password changed!');
      setOldPwd('');
      setNewPwd('');
      setShowPwdForm(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPwd(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-dark-bg">
      <div className="max-w-lg mx-auto pt-8 px-4 pb-16">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-dark-hover text-text-secondary">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-semibold text-text-primary">Settings</h1>
        </div>

        {/* Theme */}
        <section className="mb-6">
          <h2 className="text-xs text-text-secondary uppercase tracking-wider px-4 mb-2">Appearance</h2>
          <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3.5">
              {theme === 'dark' ? <Moon size={18} className="text-text-secondary" /> : theme === 'light' ? <Sun size={18} className="text-text-secondary" /> : <Monitor size={18} className="text-text-secondary" />}
              <span className="flex-1 text-sm text-text-primary">Theme</span>
              <div className="flex gap-1">
                {['dark', 'light', 'system'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTheme(t)}
                    className={`px-3 py-1 rounded-lg text-xs capitalize transition-colors ${theme === t ? 'bg-brand-primary text-white' : 'bg-dark-hover text-text-secondary hover:text-text-primary'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Notifications */}
        <section className="mb-6">
          <h2 className="text-xs text-text-secondary uppercase tracking-wider px-4 mb-2">Notifications</h2>
          <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden divide-y divide-dark-border/50">
            {[
              { key: 'messageNotifications', label: 'Message Notifications', icon: Bell },
              { key: 'groupNotifications', label: 'Group Notifications', icon: Bell },
              { key: 'sound', label: 'Sound', icon: Bell },
            ].map(({ key, label, icon: Icon }) => (
              <div key={key} className="flex items-center gap-3 px-4 py-3.5">
                <Icon size={18} className="text-text-secondary" />
                <span className="flex-1 text-sm text-text-primary">{label}</span>
                <Toggle checked={!!notifSettings[key]} onChange={(v) => handleNotifChange(key, v)} />
              </div>
            ))}
          </div>
        </section>

        {/* Privacy */}
        <section className="mb-6">
          <h2 className="text-xs text-text-secondary uppercase tracking-wider px-4 mb-2">Privacy</h2>
          <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden divide-y divide-dark-border/50">
            <div className="flex items-center gap-3 px-4 py-3.5">
              <Eye size={18} className="text-text-secondary" />
              <span className="flex-1 text-sm text-text-primary">Read Receipts</span>
              <Toggle checked={!!privacySettings.readReceipts} onChange={(v) => handlePrivacyChange('readReceipts', v)} />
            </div>
            <div className="flex items-center gap-3 px-4 py-3.5">
              <Eye size={18} className="text-text-secondary" />
              <span className="flex-1 text-sm text-text-primary">Show Online Status</span>
              <Toggle checked={!!privacySettings.onlineStatus} onChange={(v) => handlePrivacyChange('onlineStatus', v)} />
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="mb-6">
          <h2 className="text-xs text-text-secondary uppercase tracking-wider px-4 mb-2">Security</h2>
          <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden">
            <button
              onClick={() => setShowPwdForm((p) => !p)}
              className="flex items-center gap-3 w-full px-4 py-3.5 hover:bg-dark-hover transition-colors"
            >
              <Lock size={18} className="text-text-secondary" />
              <span className="flex-1 text-left text-sm text-text-primary">Change Password</span>
              <ChevronRight size={16} className="text-text-secondary" />
            </button>
            {showPwdForm && (
              <form onSubmit={handleChangePassword} className="px-4 pb-4 space-y-3">
                <input
                  type="password"
                  value={oldPwd}
                  onChange={(e) => setOldPwd(e.target.value)}
                  placeholder="Current password"
                  className="input-field"
                />
                <input
                  type="password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="input-field"
                />
                <button type="submit" disabled={changingPwd} className="btn-primary w-full">
                  {changingPwd ? 'Changing...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </section>

        {/* Danger zone */}
        <section>
          <div className="bg-dark-panel/50 border border-dark-border rounded-2xl overflow-hidden">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3.5 hover:bg-red-500/10 transition-colors text-red-400"
            >
              <LogOut size={18} />
              <span className="text-sm">Sign Out</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Settings;
