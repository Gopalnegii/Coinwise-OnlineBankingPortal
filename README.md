# Coinwise — Online Banking Portal

Coinwise is a full-stack online banking portal featuring role-based access control (**Super Admin**, **Bank Officer**, and **Customer**), JWT authentication, atomic internal fund transfers, and transaction audit history.

## Live Demo

- **Frontend (Vercel):** https://coinwise-online-banking-portal.vercel.app
- **Backend API (Render):** https://coinwise-server.onrender.com
- **Swagger UI:** https://coinwise-server.onrender.com/swagger-ui.html

> **Note:** The backend is hosted on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up.

---

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.3.5, Spring Security (JWT + BCrypt), Spring Data JPA / Hibernate, OpenAPI (Swagger UI)
- **Database:** PostgreSQL (with automatic idempotent schema & seed initialization)
- **Frontend:** React 18, TypeScript, Vite, React Router DOM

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
Copy `coinwise-backend/.env.example` to `coinwise-backend/.env`, update `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`, then run:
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

## Deploying on Render

You can deploy using the included `render.yaml` Blueprint (**New + → Blueprint**) or manually in order:

1. **PostgreSQL (`coinwise-db`):** Create a Free PostgreSQL instance.
2. **Backend (`coinwise-backend`):**
   - Root Directory: `coinwise-backend`
   - Runtime: `Docker`
   - Health Check Path: `/v3/api-docs`
   - Environment Variables: `SPRING_PROFILES_ACTIVE=prod`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION=86400000`, `CORS_ALLOWED_ORIGINS`, `SUPERADMIN_USERNAME`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`, `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `MAILJET_SENDER_EMAIL`, `MAILJET_SENDER_NAME`, `FRONTEND_URL`
3. **Frontend (`coinwise-frontend`):**
   - Root Directory: `coinwise-frontend`
   - Build Command: `npm ci && npm run build`
   - Publish Directory: `dist`
   - Environment Variable: `VITE_API_BASE_URL=https://<your-backend-url>/api`
   - Rewrite Rule: `/*` → `/index.html`

---

## Demo Credentials (Seed Data)

| Role | Username | Password |
|---|---|---|
| Bank Officer | `officer1` | `Officer@123` |
| Customer | `john.doe` | `Customer@123` |
| Customer | `jane.smith` | `Customer@123` |
| Customer | `mike.wilson` | `Customer@123` |
