# Coinwise — Online Banking Portal

Coinwise is a full-stack online banking portal built with **Java 21 / Spring Boot 3**, **PostgreSQL**, and **React 18 / TypeScript**. It features strict role-based access control (**Super Admin**, **Bank Officer**, and **Customer**), JWT authentication, Mailjet email verification (OTP & password recovery), atomic internal fund transfers, and formal PDF bank statements.

## Live Demo

- **Frontend (Vercel):** https://coinwise-online-banking-portal.vercel.app
- **Backend API (Render):** https://coinwise-server.onrender.com
- **Swagger UI:** https://coinwise-server.onrender.com/swagger-ui.html

> **Note:** The backend runs on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up (the login page silently pings the server on load).

---

## Key Features

### Security & Authentication
- **JWT + BCrypt Auth** with role-based route protection (`CUSTOMER`, `BANK_OFFICER`, `SUPER_ADMIN`).
- **In-memory Rate Limiting** on login and forgot-password endpoints (`429 Too Many Requests`).
- **Forgot & Reset Password** via **Mailjet HTTP API v3.1** with SHA-256 hashed, single-use, 30-minute links and dead-end-proof retry/recovery handling.
- **CORS Hardening** with origin normalization and `Idempotency-Key` support.

### Officer-Led Onboarding & KYC
- **No Public Self-Service Signup:** Only authenticated Bank Officers can onboard customers, preventing impersonation and self-declared balances.
- **Guided 3-Step Onboarding Wizard:**
  1. **Personal & Email Verification:** 18+ age validation and mandatory **6-digit Email OTP verification** via Mailjet (resets if the email is edited).
  2. **KYC Collection:** Collects both **PAN** (regex validated) and **Aadhaar** (12 digits + **Verhoeff checksum**), storing **only masked last 4 digits** (`XXXXXX1234` / `XXXX-XXXX-1234`). KYC always starts as **`PENDING`** until a Bank Officer explicitly verifies physical documents.
  3. **Account Setup & Deposit Verification:** Optional opening balance (`₹0.00` default) with mandatory cash-received confirmation checkbox when `> 0`.
- **Auto-Generated Password + Welcome Email:** Officers never see customer passwords; Coinwise generates a random BCrypt password and emails a 24-hour **Set Your Password** link via Mailjet (with a **Resend Link** action in the table).
- **Lifecycle Controls:** Freeze, unfreeze, or permanently close accounts, verify KYC, edit customer profiles, and filter by account status (`ALL`, `ACTIVE`, `INACTIVE`, `CLOSED`, `NO ACCOUNT`).

### Banking & Statements
- **Verified Recipient Lookup:** Displays the recipient's masked name and checks account status before authorizing a transfer.
- **Transfer Email OTP:** Every outgoing transfer requires a 6-digit single-use Mailjet OTP (5-minute expiry, BCrypt-hashed, max 5 attempts).
- **Atomic Double-Spend Protection:** Deterministic `PESSIMISTIC_WRITE` row locking prevents deadlocks, paired with `Idempotency-Key` deduplication.
- **KYC Transfer Enforcement:** Outgoing transfers are blocked until the sender's KYC is marked **`VERIFIED`**.
- **Date-Range Filtering & PDF Statements:** Bank-style A4 portrait **Account Statements** (customers) and A4 landscape **Transaction Audit Reports** (officers/admins) generated with `jsPDF`.

### UI / UX
- Private-banking theme (**Heritage Pine**, **Warm Alabaster**, **Muted Brass**) with `Plus Jakarta Sans` + `JetBrains Mono` (tabular numerals).
- Light / dark mode toggle, responsive slide-over mobile drawer, skeleton loaders, toast notifications, transfer progress stepper, quick amount chips, and one-click demo autofill on login.

---

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.3.5, Spring Security (JWT + BCrypt), Spring Data JPA / Hibernate, Springdoc OpenAPI
- **Database:** PostgreSQL (idempotent auto-initialization via `schema-postgres.sql` & `data-postgres.sql`)
- **Email Service:** Mailjet Send API v3.1 (HTTP API — compatible with Render free tier)
- **Frontend:** React 18, TypeScript, Vite, React Router DOM, jsPDF & jspdf-autotable

---

## Project Structure

```text
Coinwise/
├── coinwise-backend/      # Spring Boot REST API + Dockerfile
├── coinwise-frontend/     # React + Vite + TypeScript SPA
├── database/              # PostgreSQL initialization guide
└── render.yaml            # Render Blueprint (PostgreSQL + Backend + Frontend)
```

---

## Local Development

### 1. Database (PostgreSQL)
Create an empty PostgreSQL database named `coinwise`. On startup, `coinwise-backend` automatically runs:
- `coinwise-backend/src/main/resources/schema-postgres.sql`
- `coinwise-backend/src/main/resources/data-postgres.sql`

### 2. Backend
Copy `coinwise-backend/.env.example` to `coinwise-backend/.env`, fill in your PostgreSQL and Mailjet credentials, then run:
```bash
cd coinwise-backend
mvn spring-boot:run
```
- API Base URL: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Frontend
```bash
cd coinwise-frontend
npm install
npm run dev
```
- Frontend URL: `http://localhost:4200`

---

## Deployment (Render + Vercel)

### Backend + PostgreSQL (Render)
1. **PostgreSQL:** Create a Free PostgreSQL instance on Render (or use **Neon** / **Supabase** for long-term free hosting without Render's 30-day expiry).
2. **Web Service (`coinwise-backend`):**
   - Root Directory: `coinwise-backend`
   - Language/Runtime: `Docker`
   - Health Check Path: `/v3/api-docs`
   - Environment Variables:
     - `SPRING_PROFILES_ACTIVE=prod`
     - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`
     - `JWT_SECRET`, `JWT_EXPIRATION=86400000`
     - `CORS_ALLOWED_ORIGINS` (exact `https://...` frontend URL, no trailing slash)
     - `FRONTEND_URL` (used for password reset & welcome links)
     - `SUPERADMIN_USERNAME`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` (one-time bootstrap)
     - `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `MAILJET_SENDER_EMAIL`, `MAILJET_SENDER_NAME`

### Frontend (Vercel)
- Root Directory: `coinwise-frontend`
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable: `VITE_API_BASE_URL=https://<your-render-backend-url>/api`

---

## Demo Credentials (Seed Data)

| Role | Username | Email | Password |
|---|---|---|---|
| Bank Officer | `officer1` | `officer1@coinwise.com` | `Officer@123` |
| Customer | `john.doe` | `john.doe@email.com` | `Customer@123` |
| Customer | `jane.smith` | `jane.smith@email.com` | `Customer@123` |
| Customer | `mike.wilson` | `mike.wilson@email.com` | `Customer@123` |

*(Note: Seeded customer emails are placeholders; to test Mailjet OTP/reset emails, onboard a new customer with a real email address.)*
