
# 🚗 ParkMitra – Smart Parking Management System

A full-stack web application designed to simplify parking
slot management, online reservations, and vehicle tracking.

## 📌 Project Overview

ParkMitra helps organizations manage parking spaces
efficiently and allows visitors to book parking slots
through an online platform.

## ✨ Key Features

- Organization registration and admin authentication
- Role-based access control
- Parking lot and slot management
- Online parking reservations
- Parking availability monitoring
- QR code-based parking passes
- Simulated payment processing
- Admin dashboard and analytics
- Member and watchman management
- Booking history and overstay monitoring

## 🛠️ Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | React.js, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | SQLite |
| Authentication | JWT, bcrypt |
| API | REST API |
| Development | VS Code, Git, GitHub |

## 🏗️ System Architecture

User → React Frontend → Express REST API → SQLite Database

## 🚀 Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Rushi-5925/Park-Mitra.git
cd Park-Mitra
```

### 2. Install backend dependencies

```bash
npm install
```

### 3. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

### 4. Configure environment variables

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the environment variables as required.
Never commit the .env file.

### 5. Initialize the database

```bash
npm run setup-db
```

### 6. Start the backend

```bash
npm run dev
```

### 7. Start the frontend

Open another terminal in the project directory:

```bash
npm run client
```

Frontend: http://localhost:3000

Backend: http://localhost:5000

## 🔐 Admin Account Setup

Use the Register Organization option to create a new
organization and its administrator account.

Configure parking lots and available slots from the
admin dashboard.

Existing seeded admin accounts may not work if their
corresponding user records are missing.

## 🧪 Local Testing Results

| Functionality | Status |
|---------------|--------|
| Database connectivity | Passed |
| Organization registration | Passed |
| Admin login | Passed |
| Parking slot configuration | Passed |
| Visitor registration | Passed |
| Parking reservation | Passed |
| Simulated payment | Passed |
| QR code generation | Passed |
| Admin booking synchronization | Passed |

### Demo Scenario

- Organization: VIIT Campus
- Total parking slots: 56
- Confirmed bookings: 1
- Simulated revenue: INR 20

## 🔒 Security Practices

- Password hashing using bcrypt
- JWT-based authentication
- Role-based authorization
- Environment variable configuration
- Local database excluded from Git tracking

## 📚 Learning and Contributions

- Configured the full-stack application locally.
- Investigated admin authentication issues.
- Tested organization registration and parking management.
- Verified the visitor booking workflow.
- Verified booking synchronization with the admin dashboard.
- Improved setup and troubleshooting documentation.

## 👨‍💻 Repository Maintainer

Rushikesh Pedapure

Computer Engineering Student

GitHub: https://github.com/Rushi-5925

## 🙏 Acknowledgements

This repository is a fork of the original Park-Mitra project.

Original repository:
https://github.com/Hoshang-Warfade/Park-Mitra

Credit goes to the original developers for the application.
This fork is used for learning, testing, documentation,
and further development.

## 📸 Project Screenshots

### 1. Homepage
![Homepage](screenshots/homepage.png)

### 2. Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.png)

### 3. Parking Lot Management
![Parking Lots](screenshots/parking-lots.png)

### 4. Admin Booking Management
![Admin Bookings](screenshots/admin-bookings.png)

### 5. Visitor Parking Booking
![Book Parking](screenshots/booking.png)

### 6. Visitor Booking History
![My Bookings](screenshots/my-bookings.png)

### 7. Booking Confirmation and QR Parking Pass
![QR Parking Pass](screenshots/qr-pass.png)
