# ParkMitra — File Map

Reference for future maintenance. Paths are relative to the project root. Generated from the local tree; detailed descriptions are for known core files, other descriptions identify their role by folder.

## Feature map

| Feature | Main files |
| --- | --- |
| Parking prediction & recommendations | `ai-service/main.py`, `train_model_v2.py`, `frontend/src/components/AI/ParkingPrediction.jsx` |
| AI assistant | `frontend/src/components/AI/ParkingAssistant.jsx`, `frontend/src/App.js` |
| Dynamic pricing | `backend/utils/dynamicPricing.js`, `backend/routes/bookings.js`, `backend/routes/payments.js`, admin dashboard and booking form |
| ANPR and visitor QR | `ai-service/anpr.py`, `backend/routes/anpr.js`, `backend/routes/watchmen.js`, `frontend/src/components/Watchman/` |
| Booking availability and lifecycle | `backend/utils/parkingAvailability.js`, `backend/utils/bookingLifecycle.js`, `backend/models/Booking.js` |

## Source inventory

| File | Purpose |
| --- | --- |
| `.gitignore` | Git exclusions for private/generated files. |
| `README.md` | Project overview and setup documentation. |
| `ai-service/anpr.py` | EasyOCR preprocessing, number plate recognition and candidate generation. |
| `ai-service/generate_dataset.py` | Generate synthetic category-specific parking training data. |
| `ai-service/main.py` | FastAPI application; model loading, prediction/forecast and ANPR router. |
| `ai-service/requirements.txt` | Python dependencies for predictions and OCR. |
| `ai-service/train_model_v2.py` | Train Random Forest V2 model and evaluate synthetic-data performance. |
| `backend/calculate-penalties-job.js` | Scheduled overstay/penalty calculation. |
| `backend/config/auth.config.js` | Authentication configuration. |
| `backend/config/db.js` | SQLite connection, schema initialization and migrations. |
| `backend/database/check-tables.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/init-db.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/list-all-tables.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/migrate-to-parking-lots.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/migrations/001_add_parking_lots_table.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/add_confirmed_booking_status.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/add_overstay_columns.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/add_payment_type_column.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/add_watchmen_employee_id.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/fix_duplicate_slot_bookings.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/fix_overstay_constraint.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/run-add-confirmed-status.js` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/run-fix-duplicates.js` | Database migration; retain for schema history and upgrades. |
| `backend/database/migrations/update_payment_method_constraint.sql` | Database migration; retain for schema history and upgrades. |
| `backend/database/remove-duplicate-penalties.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/reset-password.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/run-migration.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/run-payment-type-migration.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/schema.sql` | Database table definitions and constraints. |
| `backend/database/seed-db.js` | Local development seed data (not a production credential source). |
| `backend/database/seed.sql` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/sync-all-slots.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/sync-org-slots.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/sync-slots-time-based.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/test-auto-activate.js` | Development/test helper; not a runtime feature. |
| `backend/database/test-db.js` | Development/test helper; not a runtime feature. |
| `backend/database/verify-tables.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/database/view-db.js` | Database setup, diagnostics or maintenance script; run only intentionally. |
| `backend/middleware/auth.js` | Backend request middleware or validation/security helper. |
| `backend/middleware/errorHandler.js` | Backend request middleware or validation/security helper. |
| `backend/middleware/logger.js` | Backend request middleware or validation/security helper. |
| `backend/middleware/rateLimiter.js` | Backend request middleware or validation/security helper. |
| `backend/middleware/securityHeaders.js` | Backend request middleware or validation/security helper. |
| `backend/middleware/test-auth.js` | Development/test helper; not a runtime feature. |
| `backend/middleware/test-errorHandler.js` | Development/test helper; not a runtime feature. |
| `backend/middleware/test-validation.js` | Development/test helper; not a runtime feature. |
| `backend/middleware/validation.js` | Backend request middleware or validation/security helper. |
| `backend/models/Booking.js` | Booking creation, lookup, state transitions and slot allocation. |
| `backend/models/Organization.js` | Organization registration, settings and statistics. |
| `backend/models/ParkingLot.js` | Parking lot capacity, allocation and statistics. |
| `backend/models/Payment.js` | Payment records and related database operations. |
| `backend/models/User.js` | User records and authentication-related persistence. |
| `backend/models/Watchman.js` | Watchman account and organization data. |
| `backend/models/test-Organization.js` | Development/test helper; not a runtime feature. |
| `backend/models/test-User.js` | Development/test helper; not a runtime feature. |
| `backend/routes/anpr.js` | ANPR recognition and organization-scoped booking matching. |
| `backend/routes/auth.js` | User, admin and organization authentication/registration endpoints. |
| `backend/routes/bookings.js` | Booking availability, creation, cancellation and lifecycle endpoints. |
| `backend/routes/informal-parking.js` | Project configuration or support file; consult source for details. |
| `backend/routes/organizations.js` | Organization list, dashboard, pricing and settings endpoints. |
| `backend/routes/parking-lots.js` | Parking lot management and availability endpoints. |
| `backend/routes/payments.js` | Payment endpoints and booking amount verification. |
| `backend/routes/watchmen.js` | Watchman dashboard, QR checks and gate operations. |
| `backend/utils/bookingLifecycle.js` | Booking state transitions, no-show and overstay handling. |
| `backend/utils/dateHelper.js` | Backend shared utility. |
| `backend/utils/dynamicPricing.js` | AI forecast-based pricing, admin limits and quote calculation. |
| `backend/utils/organizationDeletion.js` | Backend shared utility. |
| `backend/utils/parkingAvailability.js` | Shared time-based parking availability calculations. |
| `backend/utils/qrGenerator.js` | Backend shared utility. |
| `backend/utils/responseHelper.js` | Backend shared utility. |
| `backend/utils/validators.js` | Backend shared utility. |
| `fix-viit-counts.js` | Project configuration or support file; consult source for details. |
| `frontend/.eslintrc.json` | Project configuration or support file; consult source for details. |
| `frontend/package-lock.json` | Reproducible frontend npm dependency versions. |
| `frontend/package.json` | React dependencies and scripts. |
| `frontend/postcss.config.js` | Project configuration or support file; consult source for details. |
| `frontend/public/index.html` | Frontend public asset or browser configuration. |
| `frontend/public/manifest.json` | Frontend public asset or browser configuration. |
| `frontend/public/robots.txt` | Frontend public asset or browser configuration. |
| `frontend/public/service-worker.js` | Frontend public asset or browser configuration. |
| `frontend/public/test-helpers.js` | Development/test helper; not a runtime feature. |
| `frontend/src/App.css` | Frontend styling. |
| `frontend/src/App.js` | Application routes, protected views and assistant integration. |
| `frontend/src/App.test.js` | Development/test helper; not a runtime feature. |
| `frontend/src/components/AI/ParkingAssistant.jsx` | English parking assistant using existing backend/AI APIs. |
| `frontend/src/components/AI/ParkingPrediction.jsx` | Prediction charts, hourly forecast and smart recommendations. |
| `frontend/src/components/Admin/Analytics.jsx` | React component in Admin feature group. |
| `frontend/src/components/Admin/MemberManagement.jsx` | React component in Admin feature group. |
| `frontend/src/components/Admin/OrgAdminDashboard.jsx` | Organization dashboard, live occupancy, admin pricing controls. |
| `frontend/src/components/Auth/AdminLogin.jsx` | React component in Auth feature group. |
| `frontend/src/components/Auth/Login.jsx` | React component in Auth feature group. |
| `frontend/src/components/Auth/MemberLogin.jsx` | React component in Auth feature group. |
| `frontend/src/components/Auth/OrganizationRegister.jsx` | Organization registration, category and parking configuration. |
| `frontend/src/components/Auth/Register.jsx` | React component in Auth feature group. |
| `frontend/src/components/Booking/BookingDetails.jsx` | React component in Booking feature group. |
| `frontend/src/components/Booking/BookingForm.jsx` | Booking date/time, availability and dynamic price display. |
| `frontend/src/components/Booking/BookingList.jsx` | User booking history and status display. |
| `frontend/src/components/Booking/PayPenaltyAndRebook.jsx` | React component in Booking feature group. |
| `frontend/src/components/Booking/SlotSelector.jsx` | React component in Booking feature group. |
| `frontend/src/components/Common/DashboardRedirect.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/ErrorBoundary.css` | React component in Common feature group. |
| `frontend/src/components/Common/ErrorBoundary.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/ErrorMessage.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/Footer.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/LoadingSpinner.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/Navbar.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/NotFound.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/ProtectedRoute.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/ScrollToTop.jsx` | React component in Common feature group. |
| `frontend/src/components/Common/Sidebar.jsx` | React component in Common feature group. |
| `frontend/src/components/Dashboard/HelpSupport.jsx` | React component in Dashboard feature group. |
| `frontend/src/components/Dashboard/ParkingLotManagement.jsx` | React component in Dashboard feature group. |
| `frontend/src/components/Dashboard/Settings.jsx` | React component in Dashboard feature group. |
| `frontend/src/components/Dashboard/UserDashboard.jsx` | Visitor/member dashboard and booking navigation. |
| `frontend/src/components/InformalParking/LocationCard.jsx` | React component in InformalParking feature group. |
| `frontend/src/components/InformalParking/StreetParkingFinder.jsx` | React component in InformalParking feature group. |
| `frontend/src/components/Landing/LandingPage.jsx` | React component in Landing feature group. |
| `frontend/src/components/Payment/PaymentHistory.jsx` | React component in Payment feature group. |
| `frontend/src/components/Payment/PaymentSimulation.jsx` | Demo payment flow (not a real payment gateway). |
| `frontend/src/components/Payment/PaymentSuccess.jsx` | React component in Payment feature group. |
| `frontend/src/components/Profile/UserProfile.jsx` | React component in Profile feature group. |
| `frontend/src/components/QRCode/QRCodeDisplay.jsx` | Visitor booking QR pass display. |
| `frontend/src/components/Watchman/CashPayment.jsx` | React component in Watchman feature group. |
| `frontend/src/components/Watchman/GateQRScanner.jsx` | Visitor QR camera scanning and gate verification. |
| `frontend/src/components/Watchman/NumberPlateScanner.jsx` | Camera/upload ANPR, auto-scan, candidate verification. |
| `frontend/src/components/Watchman/WalkInAssistance.jsx` | React component in Watchman feature group. |
| `frontend/src/components/Watchman/WatchmanDashboard.jsx` | Active watchman UI and gate scanner navigation. |
| `frontend/src/context/AuthContext.js` | React shared state/context. |
| `frontend/src/context/BookingContext.js` | React shared state/context. |
| `frontend/src/index.css` | Frontend styling. |
| `frontend/src/index.js` | Project configuration or support file; consult source for details. |
| `frontend/src/reportWebVitals.js` | Project configuration or support file; consult source for details. |
| `frontend/src/services/api.js` | Shared HTTP client/API configuration. |
| `frontend/src/services/authService.js` | Frontend API service. |
| `frontend/src/services/bookingService.js` | Frontend booking API requests. |
| `frontend/src/services/informalParkingService.js` | Frontend API service. |
| `frontend/src/services/organizationService.js` | Organization API requests. |
| `frontend/src/services/parkingLotService.js` | Frontend API service. |
| `frontend/src/services/paymentService.js` | Frontend API service. |
| `frontend/src/services/watchmanAdminService.js` | Frontend API service. |
| `frontend/src/services/watchmanService.js` | Watchman API requests. |
| `frontend/src/setupTests.js` | Development/test helper; not a runtime feature. |
| `frontend/src/styles/Auth.css` | Frontend styling. |
| `frontend/src/styles/Booking.css` | Frontend styling. |
| `frontend/src/styles/Common.css` | Frontend styling. |
| `frontend/src/styles/Dashboard.css` | Frontend styling. |
| `frontend/src/utils/constants.js` | Frontend shared utility. |
| `frontend/src/utils/formatters.js` | Frontend shared utility. |
| `frontend/src/utils/validation.js` | Frontend shared utility. |
| `frontend/tailwind.config.js` | Project configuration or support file; consult source for details. |
| `package-lock.json` | Reproducible backend npm dependency versions. |
| `package.json` | Backend dependencies and npm commands. |
| `server.js` | Express entry point; API routes, CORS, lifecycle jobs, AI proxy. |

## Local/private/generated files (do not commit)

- `.env`: private runtime configuration; use `.env.example` for documentation.
- `parkmitra.db` and SQLite sidecars: local data, back up separately.
- `node_modules/`, `frontend/node_modules/`, `.venv/`, `ai-service/venv/`: installed dependencies.
- `ai-service/data/*.csv`, `ai-service/models/*.pkl`: generated synthetic dataset and trained model; regenerate before starting AI service on a fresh deployment.
- EasyOCR model cache: downloaded on initialization; configure persistent storage on deployment.

## Deployment notes

- Keep backend and AI services private behind the reverse proxy. Camera access on a deployed site needs HTTPS.
- Verify environment configuration, fresh database initialization, model generation and production build before deployment.
- Payment simulation is not a production payment gateway. OCR matches require physical verification.
- Archive backups are kept outside the repository; do not upload them.
