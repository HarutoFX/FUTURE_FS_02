# PulseCRM — Client Lead Management System (Mini CRM)

Full-stack MERN (MongoDB, Express.js, React.js, Node.js) Client Lead Management System built for **Future Interns — Full Stack Web Development (Task 02)**.

---

## Features

- **Public Lead Capture (`/contact`):** Validated contact form that submits inquiries directly into the CRM with `New` status.
- **Secure Admin Authentication (`/login`):** `HttpOnly` cookie-based JWT authentication, bcrypt password hashing, rate limiting, and CSRF Origin/Referer enforcement.
- **Analytics Overview (`/`):** Real-time KPI cards (Total, New, Contacted, Converted, Conversion Rate %), Recharts source breakdown chart, recent leads, and upcoming/overdue follow-up alerts.
- **Lead Management (`/leads`):** Debounced search, status/source filtering, sorting, pagination, inline status updates (`New` → `Contacted` → `Converted`), and confirmation-protected deletion.
- **Lead Details (`/leads/:id`):** Contact info, lifecycle timestamps (`createdAt`, `updatedAt`, `lastContactedAt`, `convertedAt`), timestamped notes (create/delete), and scheduled follow-ups (create/complete + overdue indicators).
- **Responsive SaaS UI:** Tailored for desktop, laptop, tablet, and mobile viewports with collapsible drawer navigation and mobile lead cards.

---

## Technology Stack

- **Frontend:** React 18, Vite, JavaScript (ES Modules), Tailwind CSS, React Router, Lucide React, Recharts, Axios
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `express-validator`
- **Database:** MongoDB Atlas
- **Testing & Quality:** Node built-in test runner (`node --test`), Supertest, Playwright, ESLint

---

## Folder Structure

```text
FUTURE_FS_02/
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/          # Responsive & E2E verification screenshots
├── client/                   # React + Vite + Tailwind frontend
│   ├── .env.example
│   ├── e2e/                  # Playwright E2E & responsive tests
│   ├── playwright.config.js
│   ├── package.json
│   └── src/
│       ├── api/              # Axios client & endpoint modules
│       ├── components/       # Reusable UI components
│       ├── context/          # AuthProvider & ToastProvider
│       ├── hooks/            # useAuth, useToast, useDebounce
│       ├── layouts/          # AdminLayout
│       ├── pages/            # Login, Dashboard, Leads, LeadDetail, ContactForm
│       └── utils/            # constants & formatters
└── server/                   # Node + Express + MongoDB backend
    ├── .env.example
    ├── package.json
    ├── tests/                # Unit, security, and isolated DB integration tests
    └── src/
        ├── config/           # env.js, db.js
        ├── controllers/      # auth, lead, analytics
        ├── middleware/       # auth, rateLimiter, sanitize, validate, error
        ├── models/           # Admin.js, Lead.js
        ├── routes/           # authRoutes, leadRoutes, analyticsRoutes
        ├── seeds/            # seedAdmin.js
        ├── utils/            # AppError, asyncHandler, cookieOptions
        └── validators/       # authValidator, leadValidator
```

---

## Installation & Setup

### 1. Install Dependencies

*(On Windows PowerShell with restricted script execution, use `npm.cmd` instead of `npm`.)*

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Environment Variables

Copy `server/.env.example` to `server/.env` and configure:

- `NODE_ENV` — `development` or `production`
- `PORT` — API port (default `5000`)
- `MONGODB_URI` — MongoDB Atlas connection string
- `MONGODB_TEST_URI` — Separate isolated MongoDB URI for `npm run test:integration`
- `JWT_SECRET` — Random secret (32+ characters)
- `JWT_EXPIRES_IN` — Token lifetime (default `7d`)
- `COOKIE_NAME` — Auth cookie name (default `crm_token`)
- `CLIENT_ORIGIN` — Frontend origin (default `http://localhost:5173`)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` — Credentials for `seed:admin`

Optionally copy `client/.env.example` to `client/.env` (leave `VITE_API_URL` blank in development to use Vite's `/api` proxy).

### 3. MongoDB Setup & Admin Seed

Once `server/.env` is configured with your MongoDB Atlas URI and admin seed credentials:

```bash
cd server
npm run seed:admin
```

---

## Development & Testing Commands

### Run Locally
```bash
# Terminal 1 (Backend)
cd server
npm run dev

# Terminal 2 (Frontend)
cd client
npm run dev
```

### Lint, Build & Tests
```bash
# Backend lint & unit/security tests
cd server
npm run lint
npm test

# Backend real MongoDB integration tests (requires MONGODB_TEST_URI)
npm run test:integration

# Frontend lint, production build & Playwright E2E tests
cd client
npm run lint
npm run build
npm run test:e2e
```

---

## API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & database health status |
| `POST` | `/api/auth/login` | Public | Admin login (sets `HttpOnly` JWT cookie) |
| `POST` | `/api/auth/logout` | Admin | Clears auth cookie |
| `GET` | `/api/auth/me` | Admin | Current authenticated admin profile |
| `POST` | `/api/leads` | Public | Submit contact form inquiry |
| `GET` | `/api/leads` | Admin | Search, filter, sort, and paginate leads |
| `GET` | `/api/leads/:id` | Admin | Fetch lead details, notes, and follow-ups |
| `PATCH` | `/api/leads/:id` | Admin | Update lead fields & status (`New` → `Contacted` → `Converted`) |
| `DELETE` | `/api/leads/:id` | Admin | Delete lead |
| `POST` | `/api/leads/:id/notes` | Admin | Add timestamped note |
| `DELETE` | `/api/leads/:id/notes/:noteId` | Admin | Delete note |
| `POST` | `/api/leads/:id/follow-ups` | Admin | Schedule follow-up |
| `PATCH` | `/api/leads/:id/follow-ups/:followUpId` | Admin | Toggle follow-up completion |
| `GET` | `/api/analytics/summary` | Admin | KPI totals, conversion rate, source breakdown, upcoming follow-ups |

---

## Screenshots

- [Desktop Dashboard](docs/screenshots/dashboard-desktop.png)
- [Mobile Dashboard](docs/screenshots/dashboard-mobile.png)
- [Desktop Leads Table](docs/screenshots/leads-desktop.png)
- [Mobile Leads View](docs/screenshots/leads-mobile.png)
- [Public Contact Form](docs/screenshots/contact-desktop.png)

---

## Deployment on Render (Single Web Service)

The project includes a [render.yaml](render.yaml) Blueprint that deploys the Express API and built React SPA (`client/dist`) from a single Render Web Service so `HttpOnly` JWT cookies work as first-party same-site cookies.

- **Build Command:** `cd client && npm ci --include=dev && npm run build && cd ../server && npm ci --omit=dev`
- **Start Command:** `cd server && npm start`
- **Health Check Path:** `/api/health`
- **Required Render Environment Variables:**
  - `NODE_ENV=production`
  - `MONGODB_URI` (your MongoDB Atlas `mini_crm` connection string)
  - `JWT_SECRET` (32+ char random secret)
  - `COOKIE_NAME=crm_token`
  - `COOKIE_SAME_SITE=lax`
  - `JWT_EXPIRES_IN=7d`
  - `SERVE_CLIENT=true`
  - `CLIENT_ORIGIN` (optional — automatically defaults to Render's `RENDER_EXTERNAL_URL`)
- **MongoDB Atlas Network Access:** Add Render's outbound IPs or `0.0.0.0/0` in **Atlas → Security → Network Access** so the deployed Render service can connect to `Cluster0`.

