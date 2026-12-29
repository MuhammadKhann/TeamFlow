# TeamFlow

TeamFlow is a team and project management application built with React, TypeScript, Express, Prisma and PostgreSQL.

## Requirements
- Node.js 22.12+ (Node 22 LTS recommended)
- npm 10+
- PostgreSQL 15+

## Backend setup
1. Open `backend` and copy `.env.example` to `.env`.
2. Set `DATABASE_URL` and a long random `JWT_ACCESS_SECRET`.
3. Create the PostgreSQL database named `teamflow` (or change the database name in `DATABASE_URL`).
4. Install dependencies, generate Prisma Client and sync the schema:
   ```bash
   npm install
   npm run db:generate
   npm run db:push
   ```
5. Start the API:
   ```bash
   npm run dev
   ```
6. Verify `http://localhost:5000/api/v1/health`.

## Frontend setup
1. Open `frontend` and copy `.env.example` to `.env`.
2. Install and start:
   ```bash
   npm install
   npm run dev
   ```
3. Open the Vite URL (normally `http://localhost:5173`).

## Production builds
Run `npm run build` in both `backend` and `frontend`. Start the backend with `npm start`; serve the frontend `dist` directory using a static web server or reverse proxy.

## Features
- Registration, login, logout, access-token refresh, forgot/reset password (SMTP required)
- Multiple workspaces, team roles, direct member creation, secure invitation tokens and invitation acceptance
- Project and task creation, editing, deletion, assignment, statuses, priorities and task review workflow
- Calendar event creation, editing and deletion
- Team workload, weekly capacity editing and reassignment recommendations
- Personal time tracking
- Real-time team chat, message editing/deletion and read receipts

## Invitation workflow
A team manager creates an invitation from Team Management. The API returns a one-time invitation token because email delivery is not configured by default. Share the token securely. The invited person must register or sign in with the invited email, then enter the token in Team Management.

## Password reset
Set valid SMTP settings in `backend/.env`. Without SMTP, the password-reset endpoint returns a configuration error and no email is sent.

## Security notes
- Never commit `.env`, database credentials or private tokens.
- Change the example JWT secret before running outside localhost.
- Configure `FRONTEND_URL` to the exact trusted frontend origin(s).
- Access and refresh tokens are stored in browser local storage in this student project; use secure, HTTP-only cookies for a public production deployment.

See [TESTING.md](TESTING.md) for the manual verification checklist.
