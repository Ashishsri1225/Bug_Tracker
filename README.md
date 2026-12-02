# BugTrace

**Find. Track. Fix. Ship.**

BugTrace is a production-quality MERN stack bug tracking and issue management platform inspired by Linear and Jira. It provides project-scoped Role-Based Access Control (RBAC), full issue lifecycle workflows, screenshot attachments, chronological activity logs, real-time notifications, and MongoDB-backed Recharts analytics.

---

## Tech Stack

- **Frontend:** React 18 (Vite), React Router DOM, Axios, Context API, Recharts, Lucide React, CSS3 (Dark-first design system)
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, CORS
- **Database:** MongoDB Atlas

---

## Folder Structure

```text
BugTrace/
├── server/                 # Express + Mongoose API
│   ├── config/             # DB, CORS, Multer upload config
│   ├── controllers/        # Route business logic
│   ├── middleware/         # JWT auth, RBAC, centralized error handler
│   ├── models/             # User, Project, Issue, Comment, Activity, Notification
│   ├── routes/             # REST endpoints
│   ├── services/           # Activity & notification helpers
│   ├── utils/              # ApiError, asyncHandler, validators
│   ├── tests/              # Integration tests (node:test + supertest + mongodb-memory-server)
│   └── .env.example
└── client/                 # React + Vite SPA
    ├── src/
    │   ├── assets/         # Dark-first CSS design tokens
    │   ├── components/     # Reusable UI, layout, project, and issue components
    │   ├── context/        # AuthContext, ToastContext, NotificationContext
    │   ├── hooks/          # useDebounce
    │   ├── layouts/        # AppLayout, AuthLayout
    │   ├── pages/          # Dashboard, Projects, Issues, Analytics, Activity, Profile
    │   ├── services/       # Centralized Axios client & domain API modules
    │   └── utils/          # Constants & formatters
    ├── vercel.json
    └── .env.example
```

---

## Local Installation

### 1. Backend Setup

```bash
cd server
cp .env.example .env
# Edit .env with your MONGO_URI and JWT_SECRET
npm install
npm run dev
```

Run backend integration tests:

```bash
cd server
npm test
```

### 2. Frontend Setup

```bash
cd client
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

---

## API Documentation

All private routes require `Authorization: Bearer <token>`.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `POST /api/auth/logout` — Log out
- `GET /api/auth/me` — Get current authenticated user
- `PUT /api/auth/profile` — Update profile & password
- `GET /api/auth/users?q=` — Search registered users

### Dashboard & Analytics
- `GET /api/dashboard` — KPIs, status/priority distributions, project progress, recent issues & activity
- `GET /api/analytics?projectId=&days=30` — Status, priority, severity, created/resolved trends, developer workload, and project resolution progress

### Projects & Team RBAC (`/api/projects`)
- `GET /api/projects` — List projects accessible to the user
- `POST /api/projects` — Create a project (creator becomes `Admin`)
- `GET /api/projects/:id` — Project details, stats, recent issues, and activity
- `PUT /api/projects/:id` — Update/archive project (`Admin`, `Project Manager`)
- `DELETE /api/projects/:id` — Delete project (`Admin`)
- `POST /api/projects/:id/members` — Add member with role (`Admin`, `Project Manager`)
- `PATCH /api/projects/:id/members/:memberId` — Update member role (`Admin`, `Project Manager`)
- `DELETE /api/projects/:id/members/:memberId` — Remove member (`Admin`, `Project Manager`)

### Issues (`/api/issues`)
- `GET /api/issues` — Global search, multi-filter (`project`, `status`, `priority`, `severity`, `assignee`, `reporter`, `label`, `dateFrom`, `dateTo`), sorting, and pagination
- `POST /api/issues` — Create issue (supports `multipart/form-data` up to 5 screenshots)
- `GET /api/issues/:id` — Get issue by ID or `issueKey` with comments & activity
- `PUT / PATCH /api/issues/:id` — Update issue fields, status, priority, severity, or assignee
- `POST /api/issues/:id/attachments` — Upload additional screenshots
- `DELETE /api/issues/:id` — Delete issue (`Admin`, `Project Manager`, or `Reporter` while `Open`)

### Comments, Activity & Notifications
- `GET /api/comments/issue/:issueId` — List issue comments chronologically
- `POST /api/comments/issue/:issueId` — Add comment
- `PUT /api/comments/:commentId` — Edit personal comment
- `DELETE /api/comments/:commentId` — Delete personal comment (or `Admin`/`Project Manager`)
- `GET /api/activities` — Chronological activity log (`projectId`, `issueId`, `page`, `limit`)
- `GET /api/notifications` — List user notifications & unread count
- `PATCH /api/notifications/:id/read` — Mark notification read
- `PATCH /api/notifications/read-all` — Mark all notifications read

---

## Deployment Guide

### Database (MongoDB Atlas)
1. Create a cluster on MongoDB Atlas and create a database user.
2. Allow network access (`0.0.0.0/0` for Render or specific Render outbound IPs).
3. Copy the SRV connection string into `MONGO_URI`.

### Backend (Render)
1. Create a **Web Service** pointing to `server/` (Root Directory: `server`).
2. **Build Command:** `npm install`
3. **Start Command:** `npm start`
4. **Environment Variables:** `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://your-app.vercel.app`, `NODE_ENV=production`.

### Frontend (Vercel)
1. Import the repository into Vercel with Root Directory set to `client`.
2. **Build Command:** `npm run build`
3. **Output Directory:** `dist`
4. **Environment Variable:** `VITE_API_URL=https://your-render-api.onrender.com/api`
