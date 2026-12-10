# ParkMitra — AI-Powered Smart Parking Management System

ParkMitra is a full-stack parking reservation and management application for colleges, shopping malls, hospitals, offices and other organizations. This extended fork combines online reservations, live parking availability, QR-based gate verification and machine-learning-assisted parking decisions.

> **Project status:** Academic prototype deployed on AWS EC2 with HTTPS. Full security and end-to-end camera testing remain pending. Payments are simulated; the forecasting model is trained on synthetic data.

## Live demo

**Website:** [ParkMitra](https://16.179.162.217)

Hosted on AWS EC2 with Ubuntu 24.04 LTS, Nginx, Let’s Encrypt HTTPS and systemd-managed services. Availability depends on hosting credits and the current public IP address.

## Features

| Visitor / Member | Organization Admin | Watchman |
| --- | --- | --- |
| Search organizations and parking lots | Register and configure organizations | Scan visitor QR parking passes |
| Check availability for a selected time range | Manage lots, members and watchmen | Scan or upload vehicle number plate images |
| Reserve parking and view booking history | Monitor live availability and bookings | Verify matching bookings and confirm entry/exit |
| View price quotes and simulated payments | Configure base rates and dynamic pricing limits | Assist walk-in visitors and handle gate operations |
| Access AI forecasts and parking assistant | View analytics and overstay records | Verify OCR suggestions before confirming |

## AI capabilities

| Feature | Implementation |
| --- | --- |
| Parking availability prediction | Random Forest regression estimates occupancy and available spaces using organization category, hour, weekday, weekend indicator and month. |
| Intelligent parking recommendation | Ranks forecast time slots using predicted availability, selected time and organization operating hours. |
| Parking assistant | English, intent-based conversational interface using existing organization data and forecast APIs. No paid LLM API is required. |
| Dynamic pricing | Uses predicted demand and configurable pricing bounds to quote visitor rates. Admins can disable it; confirmed booking prices are retained. |
| Automatic number plate recognition (ANPR) | EasyOCR and OpenCV provide camera/upload recognition, a 10-second automatic scanning window and candidate booking matching. Watchmen verify detected numbers before gate actions. |

The prediction and pricing features share the same Random Forest model. Recommendations and pricing rules use model outputs; they are not separately trained models. The ANPR feature uses pretrained OCR. OCR results can be incorrect, and scanning speed depends on hardware and image quality.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Tailwind CSS, Recharts |
| Backend | Node.js, Express, REST APIs |
| Database | SQLite |
| Authentication | JWT, bcrypt, role-based access |
| AI service | Python, FastAPI, Uvicorn |
| Machine learning | scikit-learn, pandas, NumPy, joblib |
| Computer vision | EasyOCR, OpenCV, PyTorch |
| Gate verification | QR codes and browser camera access |
| Deployment | AWS EC2, Nginx, HTTPS, systemd, EBS |

## Architecture

```mermaid
flowchart TD
    U[Visitor / Admin / Watchman] --> R[React frontend]
    R --> E[Node.js / Express API]
    E --> D[(SQLite database)]
    E --> A[Python / FastAPI AI service]
    A --> M[Random Forest V2]
    A --> O[EasyOCR / OpenCV]
    E --> P[Booking, pricing and gate workflows]
```

On AWS, Nginx serves the React build over HTTPS and forwards API requests to Express. Express communicates with FastAPI privately over localhost. SQLite and model files are stored on EBS-backed storage.

## Repository structure

```text
Park-Mitra/
├── ai-service/
│   ├── main.py
│   ├── anpr.py
│   ├── generate_dataset.py
│   ├── train_model_v2.py
│   └── requirements.txt
├── backend/
│   ├── config/
│   ├── database/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── utils/
├── frontend/
│   ├── public/
│   └── src/
├── docs/
│   └── FILE-MAP.md
├── screenshots/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── server.js
```

See [the file map](docs/FILE-MAP.md) for feature-specific source paths and maintenance notes. Local environments, database files, generated datasets and model weights are intentionally excluded from Git.

## Local setup (Windows PowerShell)

### 1. Prerequisites and dependencies

The local development environment was verified with Node.js 22.23.2 and Python 3.13.15. Git and a camera-enabled browser are also recommended.

```powershell
git clone https://github.com/Rushi-5925/Park-Mitra.git
cd Park-Mitra
npm ci
npm --prefix frontend ci
```

### 2. Environment configuration

For a fresh checkout, copy the example file and edit the local configuration:

```powershell
Copy-Item .env.example .env
```

Example settings (replace the JWT secret with a strong random secret):

```dotenv
PORT=5000
NODE_ENV=development
JWT_SECRET=replace_with_a_strong_random_secret
FRONTEND_URL=http://localhost:3000
AI_SERVICE_URL=http://127.0.0.1:8000
DB_PATH=./parkmitra.db
```

`REACT_APP_API_BASE_URL=http://localhost:5000/api` may be set in `frontend/.env.local` if needed. Never commit actual secrets or existing private databases.

### 3. Prepare the AI service

In a separate PowerShell terminal, from the repository root:

```powershell
cd ai-service
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip check
python generate_dataset.py
python train_model_v2.py
```

The training scripts regenerate the synthetic dataset and Random Forest model locally. The EasyOCR detection and recognition weights can be downloaded before starting the server:

```powershell
python -c "import easyocr; easyocr.Reader(['en'], gpu=False); print('OCR ready')"
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 4. Start backend and frontend

In another terminal, from the project root:

```powershell
npm run dev
```

The backend initializes the database on startup. Register a test organization through the interface. For intentionally seeded local demo data, the project also provides `npm run setup-db`; do not run seed or reset scripts against an existing production database.

In a third terminal, from the project root:

```powershell
npm run client
```

| Service | Local URL |
| --- | --- |
| Web application | http://localhost:3000 |
| Backend health | http://localhost:5000/api/health |
| AI API documentation | http://127.0.0.1:8000/docs |

### 5. Build the frontend

```powershell
npm --prefix frontend run build
```

The local production build completed with non-blocking source-map, Browserslist and ESLint warnings. Build output is in `frontend/build/`.

## Application workflow

1. Register an organization and configure its category, operating hours, parking capacity and visitor base rate.
2. Register a visitor, select a parking lot and time range, check availability and review the quoted price.
3. Complete the simulated payment and view the QR parking pass.
4. Use a watchman account to scan the QR pass or recognize the vehicle number, verify the booking and confirm entry/exit.
5. Monitor booking status, live availability, overstay records and analytics in the admin dashboard.

## Verification and limitations

- Local visitor, admin and watchman workflows were exercised during development, including availability synchronization, AI features and gate scanning.
- Expired no-show bookings are handled separately from checked-in vehicles that overstay.
- Prediction training data are synthetic, not a representative production dataset. Real-world forecast accuracy has not been established.
- Payments are simulated; real payment settlement and refunds are outside this prototype's scope.
- OCR suggestions require physical plate verification. Camera access requires a secure context on deployed sites.
- The frontend build, Linux installation and backend/AI health checks completed successfully. Public camera access, end-to-end gate verification, dependency security review and backup/renewal testing remain pending.

## AWS deployment

| Component | Configuration |
| --- | --- |
| Compute | AWS EC2, t3.small, Ubuntu 24.04 LTS |
| Storage | EBS-backed SQLite database and AI model files |
| Reverse proxy | Nginx, React static build and API forwarding |
| HTTPS | Let's Encrypt IP certificate |
| Services | systemd-managed Express and FastAPI services |
| Internal networking | Backend and AI services bound to localhost |

The application is deployed and the website has been opened successfully over HTTPS. Automatic certificate renewal and Nginx reload, security updates, dependency review, backups and end-to-end camera testing still require verification. The public IP may change after an instance stop/start; hosting credits are limited.

## 📸 Project Screenshots

### Homepage & Organization Registration

| Homepage | Organization Registration |
|---|---|
| ![Homepage](screenshots/01-homepage.png) | ![Registration](screenshots/02-organization-registration.png) |

### Admin & Parking Management

| Admin Dashboard | Live Parking Status |
|---|---|
| ![Admin Dashboard](screenshots/03-admin-dashboard.png) | ![Parking Status](screenshots/04-parking-slot-management.png) |

### User Dashboard & Booking

| User Dashboard | Parking Booking |
|---|---|
| ![User Dashboard](screenshots/05-user-dashboard.png) | ![Booking](screenshots/06-parking-booking.png) |

### Booking Confirmation

![Booking Confirmation](screenshots/07-booking-confirmation.png)

### AI-Powered Features

Forecasts use synthetic training data; the assistant is intent-based.

| AI Prediction & Forecast | Smart Parking Assistant |
|---|---|
| ![AI Prediction](screenshots/08-ai-parking-prediction.png) | ![AI Assistant](screenshots/09-smart-parking-assistant.png) |

### AI Dynamic Pricing

![Dynamic Pricing](screenshots/10-dynamic-pricing.png)

### Watchman & Vehicle Recognition

The ANPR screenshot shows the scanner interface, not a verified recognition result.

| Watchman Dashboard | ANPR Scanner |
|---|---|
| ![Watchman Dashboard](screenshots/11-watchman-dashboard.png) | ![ANPR Scanner](screenshots/12-qr-scanner.png) |

### Payment History

Simulated transactions for demonstration purposes.

![Payment History](screenshots/13-payment-history.png)

### AWS Cloud Deployment

![AWS Deployment](screenshots/14-aws-deployment.png)


## Maintainer and acknowledgements

**Rushikesh Pedapure** — Computer Engineering Student
GitHub: [Rushi-5925](https://github.com/Rushi-5925)

This repository is a fork of the original [Park-Mitra project](https://github.com/Hoshang-Warfade/Park-Mitra). Credit goes to the original developers for the base application. This fork extends it with AI-assisted prediction, recommendations, conversational assistance, dynamic pricing, ANPR, booking lifecycle and availability improvements, testing and documentation.
