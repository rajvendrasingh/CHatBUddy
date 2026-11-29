# ChatBuddy — Premium Real-Time Messaging Platform

Full-stack MERN messaging app with Socket.IO real-time communication.

## Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Framer Motion, Socket.IO Client
- **Backend**: Node.js, Express, MongoDB, Mongoose, Socket.IO
- **Auth**: JWT (access + refresh tokens), bcrypt, HTTP-only cookies

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally (or MongoDB Atlas URI)
- Cloudinary account (for file uploads)

### 1. Backend

```bash
cd server
cp .env.example .env
# Fill in MONGODB_URI, Cloudinary credentials in .env
npm install
npm run dev        # starts on http://localhost:5000
```

### 2. Seed database (optional)

```bash
cd server
npm run seed
```

Creates admin + 4 sample users with conversations.

**Admin**: admin@chatbuddy.app / Admin@123456  
**Users**: alice@example.com, bob@example.com, carol@example.com, dave@example.com / Test@123456

### 3. Frontend

```bash
cd client
npm install
npm run dev        # starts on http://localhost:5173
```

---

## Environment Variables (server/.env)

| Variable | Required | Description |
|---|---|---|
| MONGODB_URI | ✅ | MongoDB connection string |
| JWT_ACCESS_SECRET | ✅ | Min 32 chars random string |
| JWT_REFRESH_SECRET | ✅ | Min 32 chars random string |
| CLOUDINARY_CLOUD_NAME | ✅ for uploads | Cloudinary cloud name |
| CLOUDINARY_API_KEY | ✅ for uploads | Cloudinary API key |
| CLOUDINARY_API_SECRET | ✅ for uploads | Cloudinary API secret |
| CLIENT_URL | ✅ | Frontend URL (default: http://localhost:5173) |

---

## Features Implemented

- ✅ Register / Login / Logout
- ✅ JWT access + refresh token rotation
- ✅ Forgot/Reset password
- ✅ Protected frontend routes
- ✅ One-to-one real-time messaging (Socket.IO)
- ✅ Group chat (create, manage members, admins)
- ✅ Message reactions, reply, edit, delete, star, forward
- ✅ File/image attachments (Cloudinary)
- ✅ Typing indicators
- ✅ Online/offline presence + last seen
- ✅ Read receipts (double tick)
- ✅ Unread counters
- ✅ Conversation search
- ✅ Message search (full-text)
- ✅ Starred messages page
- ✅ Archive conversations
- ✅ Notifications
- ✅ User profile + avatar upload
- ✅ Privacy settings
- ✅ Dark / Light theme
- ✅ Admin dashboard (stats, user management)
- ✅ Rate limiting, Helmet, CORS
- ✅ Block/unblock users
- ✅ Change password
- ✅ Pagination (messages cursor-based, users/notifications page-based)
- ✅ Loading skeletons, empty states, toast notifications

## Features Not Implemented (requires additional setup)

- Video / Audio calls (UI placeholder shown, WebRTC not wired)
- End-to-end encryption
- Push notifications (web push)

---

## API Base URL

`http://localhost:5000/api/v1`

Key routes:
- `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/refresh`
- `GET /users/search?q=`
- `GET /conversations`, `POST /conversations`
- `GET /messages/:conversationId`, `POST /messages`
- `GET /notifications`
- `GET /admin/stats` (admin only)

---

## Deployment

1. Set `NODE_ENV=production` in server `.env`
2. Set real `MONGODB_URI` (Atlas), `CLIENT_URL`, JWT secrets, Cloudinary creds
3. Build client: `cd client && npm run build` — serve `dist/` with nginx or a static host
4. Run server: `cd server && npm start`
