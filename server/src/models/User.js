import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const privacySettingsSchema = new mongoose.Schema({
  lastSeen: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' },
  profilePhoto: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' },
  about: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' },
  readReceipts: { type: Boolean, default: true },
  onlineStatus: { type: Boolean, default: true },
}, { _id: false });

const notificationSettingsSchema = new mongoose.Schema({
  messageNotifications: { type: Boolean, default: true },
  groupNotifications: { type: Boolean, default: true },
  sound: { type: Boolean, default: true },
}, { _id: false });

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    lowercase: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [30, 'Username must be less than 30 characters'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers and underscores'],
  },
  displayName: {
    type: String,
    required: [true, 'Display name is required'],
    trim: true,
    minlength: [2, 'Display name must be at least 2 characters'],
    maxlength: [50, 'Display name must be less than 50 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true,
    select: false,
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required'],
    select: false,
  },
  avatar: {
    type: String,
    default: null,
  },
  avatarPublicId: {
    type: String,
    default: null,
  },
  about: {
    type: String,
    default: 'Hey there! I am using ChatBuddy.',
    maxlength: [139, 'About must be less than 139 characters'],
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  isOnline: {
    type: Boolean,
    default: false,
  },
  lastSeen: {
    type: Date,
    default: Date.now,
  },
  blockedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  privacySettings: {
    type: privacySettingsSchema,
    default: () => ({}),
  },
  notificationSettings: {
    type: notificationSettingsSchema,
    default: () => ({}),
  },
  theme: {
    type: String,
    enum: ['dark', 'light', 'system'],
    default: 'dark',
  },
  passwordResetToken: {
    type: String,
    select: false,
  },
  passwordResetExpires: {
    type: Date,
    select: false,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function (doc, ret) {
      delete ret.passwordHash;
      delete ret.__v;
      return ret;
    },
  },
});

// Indexes (username and email already have unique: true so no duplicate index needed)
userSchema.index({ isOnline: 1 });
userSchema.index({ displayName: 'text', username: 'text', email: 'text' });

// Pre-save hook to hash password
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  next();
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Method to check if user is blocked by another user
userSchema.methods.isBlockedBy = function (userId) {
  return this.blockedUsers.some((id) => id.toString() === userId.toString());
};

const User = mongoose.model('User', userSchema);
export default User;
