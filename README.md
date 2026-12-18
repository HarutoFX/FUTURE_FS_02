# PulseCRM — Client Lead Management System

A full-stack MERN application for capturing, organizing, tracking, and managing customer enquiries through a centralized CRM dashboard.

<p align="center">
  <a href="https://future-fs-02-mini-crm-1v2j.onrender.com/"><strong>Live Demo →</strong></a>
</p>

**Developed for:** Future Interns — Full Stack Web Development Internship  
**Task:** 02 — Client Lead Management System  
**Project:** FUTURE_FS_02  
**Deployment:** Render

---

## Overview

PulseCRM is a web-based Client Lead Management System built to simplify how businesses handle incoming customer enquiries.

It provides a dedicated administrative workspace where leads can be monitored, organized, contacted, and converted. Alongside lead management, the application includes analytics, follow-up scheduling, timestamped notes, and secure administrator authentication.

The system combines a responsive React frontend with a Node.js and Express backend, backed by MongoDB Atlas.

## Live Application

**[Launch PulseCRM](https://future-fs-02-mini-crm-1v2j.onrender.com/)**

Explore the deployed application and its CRM dashboard.

---

## Features

### Dashboard & Analytics
- Real-time KPI cards for total, new, contacted, and converted leads.
- Automatic conversion rate calculation.
- Lead distribution by acquisition source using Recharts.
- Recent lead activity.
- Upcoming and overdue follow-up alerts.

### Lead Management
- Centralized lead listing and management.
- Debounced search functionality.
- Status and source filtering.
- Sorting and pagination.
- Inline lead status updates:
  `New → Contacted → Converted`
- Confirmation-protected lead deletion.

### Lead Details & Follow-ups
- Detailed customer contact information.
- Lifecycle timestamps: `createdAt`, `updatedAt`, `lastContactedAt`, and `convertedAt`.
- Timestamped notes with create and delete functionality.
- Scheduled follow-ups with completion tracking.
- Visual overdue follow-up indicators.

### Public Lead Capture
- Dedicated `/contact` page.
- Validated customer enquiry form.
- Automatic lead creation with `New` status.

### Authentication & Security
- Dedicated administrator login.
- JWT-based authentication using HttpOnly cookies.
- Password hashing with bcrypt.
- Login rate limiting.
- CSRF Origin/Referer enforcement.
- Security headers through Helmet.
- Input validation and sanitization.

### Responsive Interface
- Responsive desktop, laptop, tablet, and mobile layouts.
- Collapsible navigation drawer.
- Mobile-friendly lead cards.
- Dedicated administrative interface.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript (ES Modules) |
| Styling | Tailwind CSS |
| Routing | React Router |
| UI & Icons | Lucide React |
| Charts | Recharts |
| HTTP Client | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JSON Web Token, bcryptjs |
| Security | Helmet, CORS, Cookie Parser, Express Rate Limit, Express Validator |
| Testing | Node.js Test Runner, Supertest, Playwright |
| Code Quality | ESLint |
| Deployment | Render |

---

## Application Structure

```text
FUTURE_FS_02/
├── docs/
│   └── screenshots/
├── client/
│   ├── e2e/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       └── utils/
├── server/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── seeds/
│       ├── utils/
│       └── validators/
├── .gitignore
├── README.md
└── render.yaml
```

---

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd FUTURE_FS_02
```

### 2. Install Dependencies

Install backend dependencies:

```bash
cd server
npm install
```

Install frontend dependencies:

```bash
cd ../client
npm install
```

**Windows PowerShell note:** If script execution restrictions prevent running npm, use `npm.cmd` instead.

### 3. Configure Environment Variables

Create `server/.env` using `server/.env.example` as a reference.

Configure the following variables:

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment |
| `PORT` | Backend API port (default: `5000`) |
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_TEST_URI` | Isolated database URI for integration tests |
| `JWT_SECRET` | Random authentication secret (32+ characters) |
| `JWT_EXPIRES_IN` | JWT lifetime (default: `7d`) |
| `COOKIE_NAME` | Authentication cookie name |
| `CLIENT_ORIGIN` | Frontend origin (default: `http://localhost:5173`) |
| `ADMIN_NAME` | Administrator name for initial seeding |
| `ADMIN_EMAIL` | Administrator email for initial seeding |
| `ADMIN_PASSWORD` | Administrator password for initial seeding |

Optionally, create `client/.env` using `client/.env.example`.

For local development, leave `VITE_API_URL` blank to use the Vite `/api` proxy.

**Security:** Never commit `.env` files, database credentials, JWT secrets, or administrator passwords to GitHub.

### 4. Seed the Administrator

After configuring the backend environment variables and MongoDB connection:

```bash
cd server
npm run seed:admin
```

### 5. Start the Development Servers

Run the backend in one terminal:

```bash
cd server
npm run dev
```

Run the frontend in another terminal:

```bash
cd client
npm run dev
```

Open the local frontend address provided by Vite.

---

## Testing & Code Quality

PulseCRM includes backend unit and security tests, isolated MongoDB integration tests, and frontend end-to-end tests.

### Backend

```bash
cd server

npm run lint
npm test
npm run test:integration
```

The integration test suite requires a separately configured `MONGODB_TEST_URI`.

### Frontend

```bash
cd client

npm run lint
npm run build
npm run test:e2e
```

The end-to-end tests use Playwright.

---

## API Reference

All endpoints are prefixed with `/api`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Server and database health |
| POST | `/auth/login` | Public | Administrator login |
| POST | `/auth/logout` | Admin | Logout and clear authentication cookie |
| GET | `/auth/me` | Admin | Current administrator profile |
| POST | `/leads` | Public | Submit a customer enquiry |
| GET | `/leads` | Admin | Search, filter, sort, and paginate leads |
| GET | `/leads/:id` | Admin | Retrieve lead details |
| PATCH | `/leads/:id` | Admin | Update lead information and status |
| DELETE | `/leads/:id` | Admin | Delete a lead |
| POST | `/leads/:id/notes` | Admin | Create a timestamped note |
| DELETE | `/leads/:id/notes/:noteId` | Admin | Delete a note |
| POST | `/leads/:id/follow-ups` | Admin | Schedule a follow-up |
| PATCH | `/leads/:id/follow-ups/:followUpId` | Admin | Update follow-up completion |
| GET | `/analytics/summary` | Admin | Retrieve dashboard analytics |

---

## Screenshots

The repository includes application screenshots under `docs/screenshots/`.

| Application View | Screenshot |
|---|---|
| Desktop Dashboard | `dashboard-desktop.png` |
| Mobile Dashboard | `dashboard-mobile.png` |
| Desktop Leads Table | `leads-desktop.png` |
| Mobile Leads View | `leads-mobile.png` |
| Public Contact Form | `contact-desktop.png` |

---

## Deployment

PulseCRM is deployed on **Render** as a single web service.

The deployment uses `render.yaml` to configure the Express backend and serve the production-built React application from `client/dist`.

### Render Configuration

**Build Command**

```bash
cd client && npm ci --include=dev && npm run build && cd ../server && npm ci --omit=dev
```

**Start Command**

```bash
cd server && npm start
```

**Health Check Path**

```text
/api/health
```

### Required Environment Variables

| Variable | Production Configuration |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secure random secret (32+ characters) |
| `COOKIE_NAME` | `crm_token` |
| `COOKIE_SAME_SITE` | `lax` |
| `JWT_EXPIRES_IN` | `7d` |
| `SERVE_CLIENT` | `true` |
| `CLIENT_ORIGIN` | Optional; defaults to Render's `RENDER_EXTERNAL_URL` |

MongoDB Atlas network access must allow connections from the deployed Render service.

---

## Future Enhancements

Potential directions for extending PulseCRM include:

- Advanced reporting and lead analytics.
- Lead assignment and team collaboration.
- Automated follow-up notifications.
- Exportable lead reports.
- Customer communication history.

---

## Internship Information

| Detail | Information |
|---|---|
| Organization | Future Interns |
| Internship Track | Full Stack Web Development |
| Task | Task 02 |
| Project Name | Client Lead Management System |
| Application Name | PulseCRM |
| Project ID | FUTURE_FS_02 |

---

**Built with React, Node.js, Express.js, and MongoDB.**

*Developed as part of the Future Interns Full Stack Web Development Internship.*
