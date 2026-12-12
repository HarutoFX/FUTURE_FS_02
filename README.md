# Client Lead Management System (Mini CRM)

Full-stack MERN (MongoDB, Express.js, React.js, Node.js) Client Lead Management System built for **Future Interns — Full Stack Web Development (Task 02)**.

## Project Structure

- `server/` — Node.js + Express.js + Mongoose REST API
- `client/` — React + Vite + Tailwind CSS Admin Dashboard *(Phase 4)*

## Phase 1 Setup (Backend Foundation)

1. Navigate to `server/`:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
   *(On Windows PowerShell with restricted script execution, use `npm.cmd install`.)*
3. Copy `.env.example` to `.env` and fill in your MongoDB Atlas `MONGODB_URI`, `JWT_SECRET`, and admin seed credentials.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Seed an admin account (once `MONGODB_URI`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` are set in `server/.env`):
   ```bash
   npm run seed:admin
   ```
