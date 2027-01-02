# LessTaxi HR & Attendance Management System

A full-stack mini HR and attendance management web application built for the **LessTaxi Software Engineer Trainee Technical Assignment**. It enables administrators to manage employee accounts and review monthly attendance reports, while employees can securely log in and record multiple daily work sessions.

---

## Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, REST APIs
- **Database:** MongoDB Atlas with Mongoose ODM
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcrypt` password hashing, role-based access control (RBAC) middleware, environment variables

---

## Features

### 1. Authentication & Role-Based Access
- Secure login for both **Administrators** and **Employees**
- Admin-only employee account creation with auto-generated temporary passwords (or optional manual input)
- Mandatory password change flow (`mustChangePassword`) on an employee's first login
- Passwords securely hashed with `bcrypt` before saving to MongoDB
- JWT-based session handling (`lesstaxi_auth` stored in `localStorage` with Axios interceptors)
- Protected routes and API endpoints enforcing role permissions (`admin` vs. `employee`)
- Logout functionality

### 2. Employee Management (Admin)
- Add, view, edit, and deactivate/reactivate employee records
- Search employee list by name
- Employee profiles displaying: Employee ID, Full Name, Email, Phone Number, Department, Designation, and Status
- One-time display of generated temporary passwords upon account creation

### 3. Attendance Tracking (Employee)
- Check in and check out with **server-side timestamps**
- Support for **multiple work sessions** on the same day (e.g., morning and evening shifts)
- Validation preventing invalid actions (cannot check in while already checked in, cannot check out without an active session)
- Real-time view of today's activity and total hours worked
- Full personal attendance history sorted newest first

### 4. Attendance Reports (Admin)
- Filter reports by selecting an employee and a month (`YYYY-MM`)
- Daily breakdown of all work sessions with check-in, check-out, and daily total hours
- Total monthly working hours summary for the selected employee

---

## Project Structure

```text
less-taxi-hr-system/
├── backend/              # Express.js API server
│   ├── routes/           # Auth, employees, and attendance routes
│   ├── models/           # Mongoose schemas (User, Attendance)
│   ├── middleware/       # JWT auth & role-based authorization middleware
│   ├── seedAdmin.js      # Script to seed the initial Admin account
│   └── server.js         # Entry point
├── frontend/             # Next.js (App Router) web application
│   └── src/
│       ├── app/          # Pages (login, change-password, admin, employee)
│       ├── components/   # Reusable UI components (Sidebar, layouts, modals)
│       ├── context/      # AuthContext state management
│       ├── lib/          # Axios instance & utilities
│       └── services/     # API service helpers
└── README.md
```

---

## Environment Variables

Do **not** commit real secret values or `.env` files to GitHub. Create the following files locally using the variable names below:

### Backend (`backend/.env`)
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret_key
```

### Frontend (`frontend/.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## Getting Started (Run Locally)

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas cluster (or local MongoDB instance)
- Git

### 1. Clone the repository
```bash
git clone https://github.com/IsuruParindya/less-taxi-hr-system
cd less-taxi-hr-system
```

### 2. Setup and run the Backend
```bash
cd backend
npm install
```
Create a `.env` file in `backend/` with the variables listed above, then seed the admin account and start the server:
```bash
node seedAdmin.js
npm run dev
```
The backend API will run at `http://localhost:5000/api`.

### 3. Setup and run the Frontend
Open a second terminal:
```bash
cd frontend
npm install
```
Create a `.env.local` file in `frontend/` with `NEXT_PUBLIC_API_URL=http://localhost:5000/api`, then start the Next.js development server:
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Test Credentials

> **Note:** Replace the employee credentials below with a real test account you created in your deployed/local database before submitting.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@lesstaxi.com` | `Admin1234` |
| **Employee** | `kavindi.jayasinghe@lesstaxi.com` | `Kavindi123#` |
| **Employee** | `mihashi.ranasinghe@lesstaxi.com` | `Mihashi123#` |

---

## Key API Endpoints

### Auth
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT + user profile |
| `POST` | `/api/auth/change-password` | Authenticated | Change password (clears `mustChangePassword`) |
| `GET` | `/api/auth/me` | Authenticated | Get currently logged-in user details |

### Employees (Admin only)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/employees` | List employees (supports `?search=name`) |
| `GET` | `/api/employees/:id` | Get a single employee by ID |
| `POST` | `/api/employees` | Create employee and generate temporary password |
| `PUT` | `/api/employees/:id` | Update employee details |
| `PATCH` | `/api/employees/:id/status` | Activate or deactivate an employee |

### Attendance
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/attendance/check-in` | Employee | Start a new work session |
| `POST` | `/api/attendance/check-out` | Employee | End the active work session |
| `GET` | `/api/attendance/today` | Employee | Get today's sessions and total hours |
| `GET` | `/api/attendance/history` | Employee | Get full personal attendance history |
| `GET` | `/api/attendance/report` | Admin | Monthly report (`?employeeId=&month=YYYY-MM`) |

---

## Live Deployment

- **Frontend (Vercel):** https://less-taxi-hr-system.vercel.app
- **Backend (SnapDeploy):** https://less-taxi-hr-system-d0389.containers.snapdeploy.app/api
- **Health Check:** https://less-taxi-hr-system-d0389.containers.snapdeploy.app/api/health

> **Note:** The backend runs on a free-tier container that sleeps after inactivity. If the first login request shows a Network Error, please open the `/api/health` link above for ~60 seconds to wake the container up, then try again.