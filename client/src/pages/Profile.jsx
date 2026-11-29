import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ArrowLeft, Save, Edit2, Trash2 } from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { userService } from '../services/user.service.js';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [about, setAbout] = useState(user?.about || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSave = async () => {
    if (!displayName.trim()) { toast.error('Display name is required'); return; }
    setSaving(true);
    try {
      const { data } = await userService.updateProfile({ displayName: displayName.trim(), about: about.trim() });
      updateUser({ displayName: displayName.trim(), about: about.trim() });
      toast.success('Profile updated!');
      setEditing(false);
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const { data } = await userService.updateAvatar(formData);
      updateUser({ avatar: data.data.avatar });
      toast.success('Avatar updated!');
    } catch {
      toast.error('Failed to upload avatar');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setUploading(true);
    try {
      await userService.removeAvatar();
      updateUser({ avatar: null });
      toast.success('Avatar removed');
    } catch {
      toast.error('Failed to remove avatar');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg">
      <div className="max-w-lg mx-auto pt-8 px-4">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-dark-hover text-text-secondary">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-semibold text-text-primary">Profile</h1>
        </div>

        {/* Avatar */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative">
            <Avatar src={user?.avatar} name={user?.displayName} size="2xl" />
            {uploading && (
              <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            <label className="absolute bottom-1 right-1 w-9 h-9 bg-brand-primary rounded-full flex items-center justify-center cursor-pointer hover:bg-brand-primaryDark transition-colors shadow-lg">
              <Camera size={18} className="text-white" />
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          </div>
          {user?.avatar && (
            <button onClick={handleRemoveAvatar} className="mt-2 text-xs text-red-400 hover:underline flex items-center gap-1">
              <Trash2 size={12} />
              Remove photo
            </button>
          )}
        </div>

        {/* Info */}
        <div className="bg-dark-panel/50 border border-dark-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">Profile Info</h2>
            <button
              onClick={() => editing ? handleSave() : setEditing(true)}
              className="flex items-center gap-1.5 text-brand-primary text-sm hover:underline"
              disabled={saving}
            >
              {editing ? <><Save size={14} />{saving ? 'Saving...' : 'Save'}</> : <><Edit2 size={14} />Edit</>}
            </button>
          </div>

          <div>
            <label className="block text-xs text-text-secondary mb-1">Display Name</label>
            {editing ? (
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="input-field"
                maxLength={50}
              />
            ) : (
              <p className="text-text-primary">{user?.displayName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs text-text-secondary mb-1">Username</label>
            <p className="text-text-primary">@{user?.username}</p>
          </div>

          <div>
            <label className="block text-xs text-text-secondary mb-1">Email</label>
            <p className="text-text-primary">{user?.email}</p>
          </div>

          <div>
            <label className="block text-xs text-text-secondary mb-1">About</label>
            {editing ? (
              <textarea
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                className="input-field resize-none"
                rows={3}
                maxLength={139}
              />
            ) : (
              <p className="text-text-primary">{user?.about || '—'}</p>
            )}
          </div>

          <div>
            <label className="block text-xs text-text-secondary mb-1">Member since</label>
            <p className="text-text-primary">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</p>
          </div>
        </div>

        <div className="mt-4 flex gap-3">
          <button onClick={() => navigate('/settings')} className="btn-secondary flex-1">Settings</button>
          <button onClick={() => navigate('/settings/security')} className="btn-secondary flex-1">Security</button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
