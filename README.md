# TeamFlow – Mobile Team & Project Management App

**TeamFlow** is an Android-based team and project management application designed to help teams organize projects, distribute tasks, monitor progress, coordinate team activities, and manage their time effectively.

The application provides a centralized platform where team owners, leaders, and members can collaborate and track their responsibilities. It combines project management, task allocation, team communication, calendar scheduling, workload management, and time tracking in one application.

TeamFlow is built using React, TypeScript, Capacitor, Node.js, Express, Prisma ORM, and PostgreSQL. The Android application communicates with a remotely hosted backend API, which stores and manages application data in a PostgreSQL database.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Objectives](#objectives)
3. [Key Features](#key-features)
4. [User Roles](#user-roles)
5. [Application Architecture](#application-architecture)
6. [Technology Stack](#technology-stack)
7. [Database Design](#database-design)
8. [Authentication and Security](#authentication-and-security)
9. [Android Application](#android-application)
10. [Live Deployment](#live-deployment)
11. [Installation and Setup](#installation-and-setup)
12. [Environment Configuration](#environment-configuration)
13. [Building the Android APK](#building-the-android-apk)
14. [Testing](#testing)
15. [Current Limitations and Future Improvements](#current-limitations-and-future-improvements)
16. [Project Structure](#project-structure)
17. [Contributors](#contributors)
18. [License](#license)

---

## 1. Project Overview

Managing a team project involves several activities, including assigning responsibilities, monitoring deadlines, coordinating communication, and ensuring that every member understands their tasks.

When these activities are handled through separate applications or manual methods, important information can become difficult to manage.

TeamFlow addresses this problem by providing a centralized team management platform.

Users can:

- Create and manage teams.
- Organize projects.
- Assign tasks to team members.
- Monitor task progress.
- Review submitted tasks.
- Schedule important events.
- Monitor team workload.
- Track time spent on tasks.
- Communicate through team chat.

The Android application provides mobile access to these features through a Capacitor-based application connected to a centralized backend.

## 2. Objectives

The main objectives of TeamFlow are:

1. **Improve task allocation:** Distribute work among team members according to their responsibilities.
2. **Improve time management:** Help teams organize deadlines and monitor time spent on activities.
3. **Increase accountability:** Allow team leaders to monitor assigned tasks and review completed work.
4. **Centralize project information:** Keep project details, tasks, schedules, and team information in one place.
5. **Improve communication:** Provide an integrated communication channel for team members.
6. **Monitor workload:** Help teams understand the distribution of work among members.
7. **Provide mobile accessibility:** Make team management available through an Android application.

## 3. Key Features

### 3.1 User Authentication

TeamFlow includes an authentication system that allows users to securely access their accounts.

Features include:

- User registration.
- User login.
- Authenticated user profile.
- Access token authentication.
- Refresh token support.
- Logout functionality.
- Password hashing.
- Password reset infrastructure.

Users must authenticate before accessing protected application features.

### 3.2 Dashboard

The dashboard provides a centralized overview of team and project activities.

It allows users to access important application information without navigating through multiple sections.

Dashboard information includes relevant project, task, and team data.

### 3.3 Team Management

Team management allows users to organize people into collaborative teams.

Features include:

- Team creation.
- Team information management.
- Team member listing.
- Member invitations.
- Team membership management.
- Role-based team organization.

Team owners and authorized leaders can manage team activities according to their permissions.

### 3.4 Project Management

Projects provide a structured way to organize related tasks and activities.

Users can:

- Create projects.
- View project information.
- Update project details.
- Assign project priorities.
- Define project start and end dates.
- Monitor project status.
- Organize tasks under projects.

Supported project statuses:

| Status | Description |
|---|---|
| PLANNED | Project is planned but has not started. |
| ACTIVE | Project is currently active. |
| ON_HOLD | Project has temporarily been paused. |
| COMPLETED | Project has been completed. |
| ARCHIVED | Project has been archived. |

Project priorities help teams distinguish between different levels of importance.

### 3.5 Task Management

Task management is one of the core features of TeamFlow.

Tasks represent individual responsibilities within a project.

Features include:

- Task creation.
- Task assignment.
- Task updates.
- Task descriptions.
- Task status management.
- Task priority management.
- Due date management.
- Task progress monitoring.

Members can view their assigned responsibilities and update their task progress.

### 3.6 Task Review and Approval

TeamFlow includes a task review workflow that allows team leaders to review submitted work.

The general workflow is:

1. A leader assigns a task to a member.
2. The member works on the task.
3. The member updates its progress.
4. The member submits the task for review.
5. The leader reviews the submission.
6. The leader approves or rejects the submission.

The workflow supports better accountability and helps leaders monitor the completion of assigned work.

### 3.7 Calendar and Event Management

The calendar module helps teams organize important dates and activities.

Features include:

- Calendar event creation.
- Event management.
- Event scheduling.
- Viewing scheduled activities.
- Organizing project-related events.

This helps teams coordinate meetings, deadlines, and other important activities.

### 3.8 Workload Management

Workload management provides information about how responsibilities are distributed among team members.

It helps teams:

- Monitor member workload.
- Understand task distribution.
- Identify members with significant assigned responsibilities.
- Improve task allocation decisions.

This supports more balanced work distribution.

### 3.9 Time Tracking

The time-tracking module allows users to record time spent on work activities.

Time records can help teams understand how much effort is being spent on projects and tasks.

This information supports:

- Work-hour monitoring.
- Project effort tracking.
- Time management.
- Productivity analysis.

### 3.10 Team Chat

TeamFlow includes an integrated team communication module.

Features include:

- Sending team messages.
- Receiving messages.
- Real-time communication through Socket.IO.
- Message read receipts.

The chat module helps team members coordinate without depending entirely on external communication applications.

---

## 4. User Roles

TeamFlow uses role-based access control to organize team responsibilities.

The main team roles are:

| Role | Responsibilities |
|---|---|
| OWNER | Owns the team and manages major team-level operations. |
| ADMIN | Handles administrative team operations. |
| LEADER | Coordinates projects, assigns work, and reviews submitted tasks. |
| MEMBER | Works on assigned tasks and updates task progress. |

Each role has different permissions depending on its responsibilities.

The application also uses a global user role for broader application-level authorization.

---

## 5. Application Architecture

TeamFlow follows a client-server architecture.

The Android application communicates with a backend API. The backend handles authentication, business logic, authorization, and database operations.

### Architecture Diagram

```mermaid
flowchart TD
    A["Android Mobile Application"] --> B["Capacitor WebView"]
    B --> C["React + TypeScript Frontend"]
    C --> D["HTTPS REST API"]
    C --> E["Socket.IO Connection"]
    D --> F["Node.js + Express Backend"]
    E --> F
    F --> G["Prisma ORM"]
    G --> H["Neon PostgreSQL Database"]
```

### Frontend

The frontend is responsible for:

- Displaying application screens.
- Handling user interactions.
- Managing frontend state.
- Communicating with backend APIs.
- Displaying project and task information.
- Providing mobile-friendly navigation.

### Backend

The backend is responsible for:

- Authentication and authorization.
- Managing teams and memberships.
- Managing projects and tasks.
- Handling calendar events.
- Recording time entries.
- Managing workload information.
- Handling chat and real-time communication.
- Communicating with the database.

### Database

PostgreSQL stores application data centrally.

Prisma ORM provides structured database access and manages database schema migrations.

---

## 6. Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| TypeScript | Frontend and backend development |
| Vite | Frontend development and production builds |
| Capacitor | Packaging the web application as an Android app |
| HTML5 and CSS | Application structure and styling |
| Node.js | Backend runtime |
| Express.js | REST API framework |
| Prisma ORM | Database access and schema management |
| PostgreSQL | Relational database |
| Neon | Managed PostgreSQL hosting |
| Socket.IO | Real-time team communication |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Git and GitHub | Version control and source code hosting |
| Azure App Service | Backend hosting |
| Vercel | Frontend hosting |
| Android Studio | Android development and APK generation |

---

## 7. Database Design

TeamFlow uses PostgreSQL as its relational database.

The database contains models for the main application modules.

| Model | Purpose |
|---|---|
| User | Stores user account information. |
| Team | Stores team information. |
| TeamMember | Connects users with teams and their roles. |
| TeamInvitation | Stores team invitation records. |
| Project | Stores project information. |
| Task | Stores task details and assignments. |
| TaskReview | Stores task review history. |
| CalendarEvent | Stores scheduled events. |
| TimeEntry | Stores time-tracking records. |
| TeamMessage | Stores team chat messages. |
| TeamMessageRead | Tracks message read receipts. |
| RefreshToken | Supports session refresh and token management. |

The database uses relationships between users, teams, projects, and tasks to maintain data consistency.

Prisma migrations are used to manage database schema changes.

### Database Hosting

The production database is hosted on Neon PostgreSQL.

The backend connects to Neon using a database connection string stored in the server's environment configuration.

Database credentials are not included in the source code.

---

## 8. Authentication and Security

Security is an important part of TeamFlow.

The backend implements several security mechanisms:

- Password hashing using bcryptjs.
- JWT-based access authentication.
- Refresh token support.
- Protected API routes.
- Role-based authorization.
- Request validation.
- CORS configuration.
- HTTP security headers through Helmet.
- API rate limiting.
- Environment-based secret management.

### Authentication Flow

1. A user submits login credentials.
2. The backend validates the credentials.
3. The backend verifies the stored password hash.
4. Authentication tokens are issued.
5. The frontend uses the access token for protected API requests.
6. Refresh token functionality supports session renewal.

Sensitive information such as database passwords, JWT secrets, and deployment credentials must be stored in environment variables or deployment secrets.

Never commit actual credentials to GitHub.

---

## 9. Android Application

TeamFlow is packaged for Android using Capacitor.

Capacitor allows the React frontend to run inside an Android WebView while retaining access to native Android functionality when required.

### Android Configuration

| Property | Value |
|---|---|
| Application Name | TeamFlow |
| Application ID | `com.teamflow.app` |
| Platform | Android |
| Framework | Capacitor |
| Web Directory | `dist` |
| Build Type | Debug APK |

### Mobile-Specific Configuration

The Android application includes:

- Fullscreen immersive display.
- Hidden Android system navigation bars while immersive mode is active.
- WebView overscroll suppression.
- Mobile-friendly application rendering.
- HTTPS communication with the hosted backend.

The application uses the same backend and centralized database as the web frontend.

### Online Requirement

The current application requires an internet connection for server-dependent operations.

Previously loaded information is not currently supported by a complete offline-first synchronization system.

Offline database caching and automatic synchronization are planned for a future development phase.

---

## 10. Live Deployment

TeamFlow uses separate hosting services for its frontend, backend, and database.

| Component | Hosting Service |
|---|---|
| Frontend | Vercel |
| Backend | Azure App Service |
| Database | Neon PostgreSQL |
| Source Code | GitHub |

### Production Services

**Frontend**

https://team-flow-sepia-xi.vercel.app/

**Backend API**

https://teamflow-backend-mbn-d9fwg7c5cbffddae.southeastasia-01.azurewebsites.net/

**Health Check**

https://teamflow-backend-mbn-d9fwg7c5cbffddae.southeastasia-01.azurewebsites.net/api/v1/health

The health endpoint can be used to verify that the backend is running and connected to the database.

Expected response:

```json
{
  "success": true,
  "message": "TeamFlow API is running",
  "database": "connected"
}
```

The production frontend communicates with the backend using HTTPS.

---

## 11. Installation and Setup

### Prerequisites

Install the following software before setting up the project:

- Node.js
- npm
- Git
- PostgreSQL or an accessible PostgreSQL database
- Android Studio
- Android SDK
- Java Development Kit compatible with the Android Gradle project

### Clone the Repository

```bash
git clone https://github.com/MuhammadKhann/TeamFlow.git
```

Move into the project directory:

```bash
cd TeamFlow
```

### Backend Setup

Move into the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the backend directory and configure the required environment variables.

Generate the Prisma client:

```bash
npx prisma generate --config prisma7.config.ts
```

Apply database migrations:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Build the backend:

```bash
npm run build
```

Start the backend in development mode:

```bash
npm run dev
```

Start the compiled backend:

```bash
npm start
```

The backend uses port `5000` by default unless another port is configured.

### Frontend Setup

Open another terminal and move into the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend API URL using an environment file.

For local development:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Start the frontend development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

---

## 12. Environment Configuration

### Backend Environment Variables

The backend requires environment variables for database connectivity, authentication, and frontend communication.

Example configuration:

```env
DATABASE_URL=your_postgresql_connection_string

PORT=5000

NODE_ENV=development

JWT_ACCESS_SECRET=your_secure_random_secret

FRONTEND_URL=http://localhost:5173
```

Email-related environment variables may also be configured for password-reset functionality.

Do not use example values as production credentials.

### Frontend Environment Variables

The frontend uses:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

For production, use the deployed Azure API URL:

```env
VITE_API_URL=https://teamflow-backend-mbn-d9fwg7c5cbffddae.southeastasia-01.azurewebsites.net/api/v1
```

The `VITE_` prefix makes this value available to the frontend browser bundle. It must never contain passwords or private credentials.

---

## 13. Building the Android APK

The Android project is already configured with Capacitor.

### Step 1: Configure the Production API

Inside the frontend directory, create or update `.env.production`:

```env
VITE_API_URL=https://teamflow-backend-mbn-d9fwg7c5cbffddae.southeastasia-01.azurewebsites.net/api/v1
```

### Step 2: Build the Frontend

```powershell
cd frontend
npm run build
```

### Step 3: Synchronize Capacitor

```powershell
npx cap sync android
```

### Step 4: Build the Debug APK

```powershell
cd android
.\gradlew.bat assembleDebug
```

A successful build should display:

```text
BUILD SUCCESSFUL
```

### Step 5: Locate the APK

The generated APK is located at:

```text
frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

The APK can be transferred to an Android device and installed for testing.

### Rebuilding After Frontend Changes

Whenever frontend code or production environment variables change, rebuild the frontend and synchronize Capacitor before generating another APK.

```powershell
cd frontend
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

---

## 14. Testing

TeamFlow has been tested across authentication, team management, project operations, and the deployed application.

Testing areas include:

| Test Area | Purpose |
|---|---|
| Authentication | Verify login and authenticated access. |
| Team Management | Verify team and member information. |
| Role Management | Verify role-based access. |
| Projects | Verify project creation and management. |
| Tasks | Verify task creation and progress updates. |
| Task Reviews | Verify review and approval workflow. |
| Calendar | Verify event management. |
| Time Tracking | Verify time entry functionality. |
| Workload | Verify workload information. |
| Team Chat | Verify messaging functionality. |
| API Health | Verify backend and database connectivity. |
| Android Build | Verify APK generation and installation. |

The production deployment has been verified to load the application, authenticate users, and retrieve application data.

Individual feature tests should be completed on the final Android APK before a production release.

---

## 15. Current Limitations and Future Improvements

TeamFlow currently operates using an online backend and centralized database.

The following improvements are potential future development areas.

### Offline-First Support

- Local database using IndexedDB or an equivalent storage layer.
- Cached projects, tasks, and calendar information.
- Offline task creation and editing.
- Queued changes.
- Automatic synchronization when internet connectivity returns.
- Conflict resolution for simultaneous changes.

### Additional Improvements

- Push notifications.
- Advanced project analytics.
- More detailed productivity reports.
- Improved workload visualization.
- Enhanced calendar notifications.
- More advanced team collaboration features.
- Signed release APK and Play Store preparation.

These items should be considered future improvements rather than existing capabilities.

---

## 16. Project Structure

The repository is organized into frontend and backend applications.

```text
TeamFlow/
│
├── frontend/
│   ├── android/
│   │   ├── app/
│   │   └── gradle/
│   │
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   ├── assets/
│   │   └── ...
│   │
│   ├── public/
│   ├── dist/
│   ├── capacitor.config.json
│   ├── package.json
│   └── .env.production
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── calendar/
│   │   │   ├── chat/
│   │   │   ├── projects/
│   │   │   ├── tasks/
│   │   │   ├── teams/
│   │   │   ├── time-tracking/
│   │   │   └── workload/
│   │   │
│   │   └── server.ts
│   │
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   │
│   ├── prisma7.config.ts
│   ├── neon.ts
│   ├── package.json
│   └── tsconfig.json
│
├── .github/
│   └── workflows/
│       └── main.yml
│
└── README.md
```

*Note: This is a simplified representation of the repository structure. Some supporting files and folders have been omitted.*

---

## 17. Contributors

**Project:** TeamFlow – Mobile Team & Project Management App

**Developer:** Muhammad bin Nasir

**GitHub:**  
https://github.com/MuhammadKhann

**Repository:**  
https://github.com/MuhammadKhann/TeamFlow

---

## 18. License

This project was developed as an academic project for the Introduction to Management course.

All rights and permissions should be determined by the project contributors. No open-source license is implied unless a license file is added to the repository.

---

## Conclusion

TeamFlow provides an integrated approach to managing team projects, tasks, responsibilities, schedules, and communication.

By combining a mobile application with a centralized backend and relational database, the system makes project information accessible to team members while supporting collaboration and accountability.

The application demonstrates how software can support practical management concepts such as planning, organizing, task allocation, coordination, time management, and performance monitoring.

**TeamFlow – Plan Together. Work Smarter. Achieve More.**
