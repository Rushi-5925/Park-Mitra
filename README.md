
# ParkMitra — AI-Powered Smart Parking Management System

<p align="center">
  <strong>Intelligent Parking. Seamless Booking. Smarter Mobility.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-blue?logo=react" alt="React">
  <img src="https://img.shields.io/badge/Node.js-Backend-green?logo=node.js" alt="Node.js">
  <img src="https://img.shields.io/badge/Python-AI%2FML-yellow?logo=python" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-AI_Service-teal?logo=fastapi" alt="FastAPI">
  <img src="https://img.shields.io/badge/AWS-EC2-orange?logo=amazonaws" alt="AWS">
  <img src="https://img.shields.io/badge/Database-SQLite-blue" alt="SQLite">
</p>

## 🚀 Project Overview

ParkMitra is a full-stack, AI-powered smart parking reservation and management system designed for colleges, shopping malls, hospitals, offices and other organizations.

The platform simplifies parking operations through online reservations, real-time parking availability, QR-based entry and exit verification, AI-powered parking predictions, dynamic pricing and automated number plate recognition.

This project combines modern web technologies, machine learning and cloud deployment to provide a smarter parking management experience.

## 🎥 Project Demo

Watch the end-to-end demonstration of ParkMitra – AI-Powered Smart Parking Management System.

[![Watch Demo](https://img.shields.io/badge/Watch-Project%20Demo-red?style=for-the-badge&logo=google-drive&logoColor=white)](https://drive.google.com/file/d/1bhfK_msTl6ZL2YfawQhyB5mpw82DejfI/view?usp=sharing)

## ✨ Key Features

### 👤 Visitor / User
- Search organizations and available parking lots.
- Check real-time parking slot availability.
- Reserve parking for a selected time range.
- View booking history and booking status.
- Generate QR-based parking passes.
- View price estimates and simulated payments.
- Access AI-powered parking predictions.
- Interact with the Smart Parking Assistant.

### 🛠️ Organization Admin
- Register and configure parking organizations.
- Manage parking lots, slots, users and watchmen.
- Monitor live parking availability.
- Manage and track bookings.
- Configure parking rates and dynamic pricing limits.
- View analytics and overstay records.
- Monitor parking operations through the admin dashboard.

### 🚗 Watchman Dashboard
- Scan visitor QR parking passes.
- Upload or capture vehicle number plate images.
- Verify booking information.
- Confirm vehicle entry and exit.
- Assist walk-in visitors.
- Review OCR suggestions before confirming gate actions.

## 🤖 AI-Powered Features

| Feature | Description |
|---|---|
| Parking Availability Prediction | Random Forest regression predicts parking occupancy and available spaces. |
| Intelligent Parking Recommendation | Recommends suitable parking time slots using predicted availability. |
| Smart Parking Assistant | Intent-based conversational assistant using organization and forecast data. |
| Dynamic Pricing | Adjusts estimated parking prices using predicted demand and configurable pricing limits. |
| ANPR | Automatic Number Plate Recognition using EasyOCR and OpenCV. |

### Machine Learning Implementation

The parking prediction system uses a Random Forest regression model trained on synthetic parking data.

Input features include:
- Organization category
- Hour of the day
- Day of the week
- Weekend indicator
- Month

The prediction model estimates occupancy and available parking spaces.

**Important implementation notes:**
- Prediction and dynamic pricing share the same Random Forest model.
- Recommendations and pricing are rule-based features using model outputs.
- ANPR uses pretrained OCR rather than a separately trained number plate model.
- OCR suggestions must be verified by the watchman.
- Prediction accuracy on real-world parking data has not yet been established.

## 🧰 Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Tailwind CSS, Recharts |
| Backend | Node.js, Express.js |
| Database | SQLite |
| Authentication | JWT, bcrypt |
| API | REST APIs |
| AI Service | Python, FastAPI, Uvicorn |
| Machine Learning | scikit-learn, pandas, NumPy, joblib |
| Computer Vision | EasyOCR, OpenCV, PyTorch |
| Gate Verification | QR Codes, Browser Camera |
| Cloud Infrastructure | AWS EC2, EBS |
| Web Server | Nginx |
| Process Management | systemd |
| Security | HTTPS |

## 🏗️ System Architecture

```mermaid
flowchart TD
    U[Visitor / Admin / Watchman] --> F[React Frontend]
    F --> B[Node.js / Express Backend]
    B --> D[(SQLite Database)]
    B --> A[Python / FastAPI AI Service]
    A --> M[Random Forest Model]
    A --> O[EasyOCR / OpenCV]
    B --> P[Booking and Payment Workflows]
    B --> Q[QR Verification]
    B --> R[Dynamic Pricing]
```

### Architecture Explanation

1. React provides the user interface for visitors, admins and watchmen.
2. Express handles authentication, bookings and parking operations.
3. SQLite stores application and booking information.
4. FastAPI provides machine learning predictions and ANPR functionality.
5. The frontend communicates with backend REST APIs.
6. AWS EC2 hosts the deployed application infrastructure.

## 📁 Project Structure

```text
Park-Mitra/
│
├── ai-service/
│   ├── main.py
│   ├── anpr.py
│   ├── generate_dataset.py
│   ├── train_model_v2.py
│   └── requirements.txt
│
├── backend/
│   ├── config/
│   ├── database/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── utils/
│
├── frontend/
│   ├── public/
│   └── src/
│
├── docs/
│   └── FILE-MAP.md
│
├── screenshots/
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

For more information about source files, see [docs/FILE-MAP.md](docs/FILE-MAP.md).

## 💻 Local Installation and Setup

### Prerequisites

Install the following tools:

- Node.js
- npm
- Python 3
- Git
- VS Code (recommended)

### Step 1: Clone the Repository

```powershell
git clone https://github.com/Rushi-5925/Park-Mitra.git
cd Park-Mitra
```

### Step 2: Install Dependencies

```powershell
npm ci
npm --prefix frontend ci
```

### Step 3: Configure Environment Variables

Create a local environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required values in `.env`:

```dotenv
PORT=5000
NODE_ENV=development
JWT_SECRET=replace_with_a_strong_random_secret
FRONTEND_URL=http://localhost:3000
DATABASE_PATH=./parkmitra.db
AI_SERVICE_URL=http://127.0.0.1:8000
```

Use the exact variable names expected by your local `.env.example` and backend configuration. Never commit real credentials, secrets or private database files.

For frontend API configuration, use `frontend/.env.local` if required:

```dotenv
REACT_APP_API_BASE_URL=http://localhost:5000/api
```

### Step 4: Set Up the AI Service

Open a separate PowerShell terminal:

```powershell
cd ai-service

python -m venv venv

.\venv\Scripts\Activate.ps1

python -m pip install -r requirements.txt

python -m pip check
```

Generate the synthetic dataset and train the prediction model:

```powershell
python generate_dataset.py

python train_model_v2.py
```

Initialize OCR dependencies if required:

```powershell
python -c "import easyocr; easyocr.Reader(['en'], gpu=False); print('OCR ready')"
```

Start the AI service:

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### Step 5: Start the Backend

Open another terminal in the project root:

```powershell
npm run dev
```

### Step 6: Start the Frontend

Open another terminal in the project root:

```powershell
npm run client
```

### Step 7: Access the Application

| Service | Local URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend Health | http://localhost:5000/api/health |
| AI API Documentation | http://127.0.0.1:8000/docs |

### Step 8: Build the Frontend

```powershell
npm --prefix frontend run build
```

The production frontend build is generated in:

```text
frontend/build/
```

**Note:** For local demonstration, register a test organization through the application. The project also provides `npm run setup-db` for intentionally seeded demo data. Do not run seed or reset scripts against an existing production database.

## 🔄 Application Workflow

1. Register an organization and configure its parking capacity.
2. Configure parking slots, operating hours and pricing.
3. Register as a visitor and search for parking.
4. Select a parking lot and preferred time range.
5. Check slot availability and receive a price quote.
6. Complete the simulated payment.
7. Generate and access the QR parking pass.
8. The watchman scans the QR code or checks the vehicle number.
9. Confirm vehicle entry and exit.
10. Admin monitors booking status, parking availability and analytics.

## ☁️ AWS Cloud Deployment

ParkMitra has been deployed on AWS EC2.

### Deployment Technologies

| Component | Technology |
|---|---|
| Cloud Provider | Amazon Web Services |
| Compute | EC2 |
| Operating System | Ubuntu 24.04 LTS |
| Web Server | Nginx |
| Secure Communication | HTTPS |
| Process Management | systemd |
| Persistent Storage | EBS |

### Deployment Architecture

```text
                 Internet
                    |
                    v
               HTTPS / Nginx
                    |
                    v
              React Frontend
                    |
                    v
            Node.js / Express
                    |
             +------+------+
             |             |
             v             v
        SQLite DB      FastAPI AI
                           |
                    +------+------+
                    |             |
                    v             v
               Random Forest   EasyOCR
```

### Deployment Security

- Use HTTPS for secure communication.
- Keep backend and AI service ports private.
- Store credentials in environment variables.
- Use strong authentication secrets.
- Maintain database backups.
- Avoid exposing AWS credentials or private keys.

Live availability and SSL configuration should be verified before sharing the deployment publicly.

## 📸 Project Screenshots

### 1. Homepage & Organization Registration

| Homepage | Organization Registration |
|---|---|
| ![Homepage](screenshots/01-homepage.png) | ![Organization Registration](screenshots/02-organization-registration.png) |

### 2. Admin & Parking Management

| Admin Dashboard | Parking Slot Management |
|---|---|
| ![Admin Dashboard](screenshots/03-admin-dashboard.png) | ![Parking Management](screenshots/04-parking-slot-management.png) |

### 3. User Dashboard & Booking

| User Dashboard | Parking Booking |
|---|---|
| ![User Dashboard](screenshots/05-user-dashboard.png) | ![Parking Booking](screenshots/06-parking-booking.png) |

### 4. Booking Confirmation

![Booking Confirmation](screenshots/07-booking-confirmation.png)

### 5. AI-Powered Features

| AI Parking Prediction | Smart Parking Assistant |
|---|---|
| ![AI Prediction](screenshots/08-ai-parking-prediction.png) | ![AI Assistant](screenshots/09-smart-parking-assistant.png) |

### 6. Dynamic Pricing

![Dynamic Pricing](screenshots/10-dynamic-pricing.png)

### 7. Watchman Dashboard & ANPR

| Watchman Dashboard | Vehicle Recognition |
|---|---|
| ![Watchman Dashboard](screenshots/11-watchman-dashboard.png) | ![ANPR Scanner](screenshots/12-qr-scanner.png) |

### 8. Payment History

![Payment History](screenshots/13-payment-history.png)

### 9. AWS Deployment

![AWS Deployment](screenshots/14-aws-deployment.png)

## 🧪 Testing and Verification

The following areas have been exercised during development:

- Visitor registration and booking workflows.
- Admin parking and booking management.
- Watchman QR verification.
- Parking availability synchronization.
- AI prediction and recommendation features.
- ANPR image recognition.
- Frontend production build.
- Python dependency verification.

### Known Limitations

- Machine learning predictions use synthetic training data.
- Real-world prediction accuracy requires further evaluation.
- Payments are simulated and do not perform real financial transactions.
- OCR results require human verification.
- Camera access requires a secure browser context.
- Production backups, security review and broader end-to-end testing should be maintained.

## 🤝 Contributing

Contributions and suggestions are welcome.

### How to Contribute

1. Fork this repository.
2. Create a feature branch.
3. Make your changes.
4. Test your changes locally.
5. Commit and push your branch.
6. Open a Pull Request describing your improvements.

Example:

```bash
git checkout -b feature/your-feature-name

git add .

git commit -m "Add your feature"

git push origin feature/your-feature-name
```

Please keep changes focused and avoid committing secrets, generated model files, private databases or personal information.

## 🔮 Future Enhancements

- Improve prediction accuracy using real parking datasets.
- Integrate a real payment gateway.
- Add automated backend and AI service testing.
- Implement GitHub Actions for continuous integration.
- Improve camera-based number plate recognition.
- Add advanced parking analytics.
- Improve cloud monitoring and automated backups.
- Expand the application for multi-location parking management.

## 👨‍💻 Maintainer

**Rushikesh Pedapure**

Computer Engineering Student

GitHub: [Rushi-5925](https://github.com/Rushi-5925)

## 🙏 Acknowledgements

This repository is a fork of the original [Park-Mitra project](https://github.com/Hoshang-Warfade/Park-Mitra).

Credit goes to the original developers for the base application.

This fork extends the original project with AI-assisted parking predictions, intelligent recommendations, conversational assistance, dynamic pricing, ANPR, booking lifecycle improvements and additional documentation.

---

<p align="center">
  <strong>ParkMitra — Making Parking Smarter with AI and Technology.</strong>
</p>
