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

### Frontend on Netlify

The root `netlify.toml` configures Netlify to build the Vite app from `client/` and
rewrite client-side routes to `index.html`. Connect this repository to Netlify; the
build settings are read from that file.

Set these environment variables in the Netlify site settings before deploying:

| Variable | Example | Description |
|---|---|---|
| `VITE_API_URL` | `https://api.example.com/api/v1` | Backend API base URL |
| `VITE_SOCKET_URL` | `https://api.example.com` | Backend Socket.IO URL |

These are public frontend configuration values, not secrets.

### Backend

Netlify hosts the static frontend; this Express + Socket.IO backend must run
separately on a Node.js host that supports persistent WebSocket connections. Set
its production environment variables (`MONGODB_URI`, JWT secrets, Cloudinary
credentials, `NODE_ENV=production`) there, and set `CLIENT_URL` to the Netlify
site's origin.

For authentication cookies to work with the production `SameSite=Strict` setting,
use a custom domain on the same site for both services (for example,
`chat.example.com` for Netlify and `api.example.com` for the backend). Then set
`VITE_API_URL` and `VITE_SOCKET_URL` to the backend's custom domain as shown above.
