import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['private', 'group'],
    required: true,
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  // Group fields
  groupName: {
    type: String,
    trim: true,
    maxlength: [100, 'Group name must be less than 100 characters'],
  },
  groupDescription: {
    type: String,
    trim: true,
    maxlength: [500, 'Group description must be less than 500 characters'],
  },
  groupAvatar: {
    type: String,
    default: null,
  },
  groupAvatarPublicId: {
    type: String,
    default: null,
  },
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null,
  },
  // Archived per user
  archivedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  // Muted per user
  mutedBy: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    until: { type: Date, default: null },
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true, transform: (doc, ret) => { delete ret.__v; return ret; } },
});

// Indexes
conversationSchema.index({ participants: 1 });
conversationSchema.index({ type: 1 });
conversationSchema.index({ updatedAt: -1 });
conversationSchema.index({ participants: 1, type: 1 });

// Validation: private conversations must have exactly 2 participants
conversationSchema.pre('validate', function (next) {
  if (this.type === 'private' && this.participants.length !== 2) {
    return next(new Error('Private conversations must have exactly 2 participants'));
  }
  if (this.type === 'group' && !this.groupName) {
    return next(new Error('Group name is required for group conversations'));
  }
  next();
});

const Conversation = mongoose.model('Conversation', conversationSchema);
export default Conversation;
