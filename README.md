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
| GOOGLE_CLIENT_ID | for Google sign-in | Google OAuth web client ID |

For local Google sign-in, copy `client/.env.example` to `client/.env` and set
`VITE_GOOGLE_CLIENT_ID` to the same web client ID.

### Google sign-in setup

Create a Google OAuth 2.0 Client ID for a Web application in Google Cloud Console.
Add `http://localhost:5173` and your production frontend origin (for example,
`https://chatbuddy1.netlify.app`) as authorized JavaScript origins. No redirect URI
or client secret is used by this sign-in flow.

Set the client ID in both places:

- `GOOGLE_CLIENT_ID` in the backend environment
- `VITE_GOOGLE_CLIENT_ID` in the frontend environment (Netlify build environment
  for production)

The backend verifies Google's ID token before creating or signing in a user.
Google sign-in does not silently link to an existing password account; use that
account's email and password to sign in.

---

## Features Implemented

- ✅ Register / Login / Logout, including Google sign-in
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

### Frontend on Render

Create a Render Static Site from this repository with branch `main`, root directory
`client`, build command `npm install && npm run build`, and publish directory `dist`.
Add a rewrite from `/*` to `/index.html` with status `200` so client-side routes work
when opened directly.

Set these build environment variables on the static site:

| Variable | Example | Description |
|---|---|---|
| `VITE_API_URL` | `https://chatbuddy-1-tcr0.onrender.com/api/v1` | Backend API base URL |
| `VITE_SOCKET_URL` | `https://chatbuddy-1-tcr0.onrender.com` | Backend Socket.IO URL |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth web client ID | Enables the Google sign-in button |

### Frontend on Netlify

The root `netlify.toml` configures Netlify to build the Vite app from `client/` and
rewrite client-side routes to `index.html`. Connect this repository to Netlify; the
build settings are read from that file.

Set these environment variables in the Netlify site settings before deploying:

| Variable | Example | Description |
|---|---|---|
| `VITE_API_URL` | `https://api.example.com/api/v1` | Backend API base URL |
| `VITE_SOCKET_URL` | `https://api.example.com` | Backend Socket.IO URL |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth web client ID | Enables the Google sign-in button |

These are public frontend configuration values, not secrets.

### Backend

This Express + Socket.IO backend must run on a Node.js host that supports persistent
WebSocket connections. Set its production environment variables (`MONGODB_URI`,
JWT secrets, Cloudinary credentials, `GOOGLE_CLIENT_ID`, `NODE_ENV=production`) there.
Set `CLIENT_URL` to the comma-separated, exact origins of the frontends you use, such
as `https://chatbuddy1.netlify.app,https://chatbuddy-2-veem.onrender.com`.

Production cookies default to `SameSite=None; Secure` so separate frontend and API
domains can authenticate. The backend allows configured `CLIENT_URL` origins plus
`https://chatbuddy1.netlify.app` and rejects state-changing requests from other
browser origins. Browsers may restrict third-party cookies; same-site custom domains
(for example, `chat.example.com` and `api.example.com`) are preferred. Set
`COOKIE_SAME_SITE=strict` when using those custom domains.
