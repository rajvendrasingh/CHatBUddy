import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('🌱 Seeding database...');

  // Clear existing data
  await User.deleteMany({});
  await Conversation.deleteMany({});
  await Message.deleteMany({});

  // Create admin
  const admin = await User.create({
    username: process.env.ADMIN_USERNAME || 'chatbuddy_admin',
    displayName: 'ChatBuddy Admin',
    email: process.env.ADMIN_EMAIL || 'admin@chatbuddy.app',
    passwordHash: process.env.ADMIN_PASSWORD || 'Admin@123456',
    role: 'admin',
    about: 'ChatBuddy Administrator',
  });

  // Create sample users
  const users = await User.create([
    {
      username: 'alice_smith',
      displayName: 'Alice Smith',
      email: 'alice@example.com',
      passwordHash: 'Test@123456',
      about: 'Hey! I love chatting 😊',
    },
    {
      username: 'bob_jones',
      displayName: 'Bob Jones',
      email: 'bob@example.com',
      passwordHash: 'Test@123456',
      about: 'Available for a quick chat!',
    },
    {
      username: 'carol_white',
      displayName: 'Carol White',
      email: 'carol@example.com',
      passwordHash: 'Test@123456',
      about: 'Busy but always responsive.',
    },
    {
      username: 'dave_brown',
      displayName: 'Dave Brown',
      email: 'dave@example.com',
      passwordHash: 'Test@123456',
      about: 'Full-stack developer 🚀',
    },
  ]);

  const [alice, bob, carol, dave] = users;

  // Create a private conversation
  const privateConv = await Conversation.create({
    type: 'private',
    participants: [alice._id, bob._id],
  });

  // Create messages in that conversation
  const msgs = await Message.create([
    {
      conversation: privateConv._id,
      sender: alice._id,
      content: 'Hey Bob! Welcome to ChatBuddy 👋',
      messageType: 'text',
    },
    {
      conversation: privateConv._id,
      sender: bob._id,
      content: 'Hi Alice! This app looks amazing 🔥',
      messageType: 'text',
    },
    {
      conversation: privateConv._id,
      sender: alice._id,
      content: 'Right? Real-time messaging is super smooth!',
      messageType: 'text',
    },
  ]);

  // Update lastMessage
  privateConv.lastMessage = msgs[msgs.length - 1]._id;
  await privateConv.save();

  // Create a group conversation
  const groupConv = await Conversation.create({
    type: 'group',
    groupName: 'Dev Team 🚀',
    groupDescription: 'ChatBuddy development team group',
    participants: [alice._id, bob._id, carol._id, dave._id],
    admins: [alice._id],
    createdBy: alice._id,
  });

  const groupMsgs = await Message.create([
    {
      conversation: groupConv._id,
      sender: alice._id,
      content: 'Welcome to the Dev Team group everyone! 🎉',
      messageType: 'text',
    },
    {
      conversation: groupConv._id,
      sender: dave._id,
      content: 'Thanks for adding me! Ready to build great things 💪',
      messageType: 'text',
    },
  ]);

  groupConv.lastMessage = groupMsgs[groupMsgs.length - 1]._id;
  await groupConv.save();

  console.log('\n✅ Seed complete!\n');
  console.log('👤 Admin:', admin.email, '/ password:', process.env.ADMIN_PASSWORD || 'Admin@123456');
  console.log('👥 Sample users (password: Test@123456):');
  users.forEach((u) => console.log(`   - ${u.email}`));
  console.log('\n');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
