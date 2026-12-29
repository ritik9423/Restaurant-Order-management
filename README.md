# Restaurant Order Board

Mobile-friendly restaurant order management app for tracking orders from **Placed → Preparing → Ready → Handed over**, with all workflow and role rules enforced strictly by the Spring Boot backend and persisted in MySQL 8.0.

- **Owner:** Ritik Kumar
- **Branch:** `interview-ritik`
- **Public Link (Frontend):** https://frontend-3rhj.vercel.app/login *(deployed on Vercel; backend API & MySQL 8.0 run locally on `http://localhost:8080` for the live demo — configurable via `VITE_API_BASE_URL`)*

## Tech Stack
- **Frontend (`frontend/`):** React 19, Vite 8 (`resolve.tsconfigPaths: true`), TanStack Start & TanStack Router, TypeScript, Tailwind CSS v4, shadcn/ui (Radix primitives), Motion (`motion`), Sonner, Lucide Icons
- **Backend (`backend/`):** Java 17, Spring Boot 3.4.5, Spring Security (BCrypt + stateless HS256 JWT Bearer), Spring Data JPA (Hibernate), **Flyway** (`V1__init_schema.sql`), Lombok, Bean Validation, Springdoc OpenAPI / Swagger UI (`2.8.6`)
- **Database:** MySQL 8.0 (`restaurant_order_db` — inspect tables and data in **MySQL Workbench**)

## Screens Implemented
1. **Login / Sign up** (`/login`, `/signup`) — Sign in as Manager or Counter Staff (tap-to-fill demo accounts) or create a new Counter Staff account (`POST /api/auth/register`, BCrypt hashed, duplicate email → `409`, role forced to `COUNTER_STAFF` server-side).
2. **Dashboard** (`/`) — Live order counts by status (`Placed`, `Preparing`, `Ready`, `Handed over`), late order alert card, open orders by type, and open order value.
3. **Order List** (`/orders`) — Search by customer name, filter by status, order type, and `Late only`; late orders highlighted and sorted to the top.
4. **New Order** (`/orders/new`) — Customer name, phone, order type (`Dine-in`/`Takeaway`/`Delivery`), pick menu items or add custom off-menu items, live total.
5. **Order Detail** (`/orders/:id`) — Animated 4-step progress stepper, one-step advance button, handover dialog requiring recipient name, Manager edit total dialog, add & view notes with author name and timestamp.
6. **Menu (Bonus)** (`/menu`) — Manager adds menu items and sees how often each item has been ordered (ranked bar chart).

## Demo Test Logins (Made-Up Seed Data)
Seeded idempotently on backend startup (`DataSeeder.java`).

| Role | Name | Email | Password |
|---|---|---|---|
| Manager | Ananya Sharma | `manager@orderboard.local` | `Manager@123` |
| Counter Staff 1 | Rohan Verma | `staff1@orderboard.local` | `Staff@123` |
| Counter Staff 2 | Priya Nair | `staff2@orderboard.local` | `Staff@123` |

## Backend-Enforced Rules
All `/api/**` routes except `/api/auth/login`, `/api/health`, and Swagger UI require a valid JWT (`401 Unauthorized`).

1. **Sequential Status (`409 Conflict`):** `PLACED → PREPARING → READY → HANDED_OVER` only. Skipping steps, moving backward, or modifying after handover is rejected.
2. **Recipient Required (`400 Bad Request`):** Moving to `HANDED_OVER` requires a non-blank `receivedBy` name.
3. **Manager-Only Actions (`403 Forbidden`):** Only `MANAGER` can start `PREPARING`, edit `totalAmount`, or add menu items.
4. **Late Thresholds (computed server-side):** Not `READY` and not `HANDED_OVER` past limit from `placed_at`:
   - `DINE_IN`: 20 minutes
   - `TAKEAWAY`: 30 minutes
   - `DELIVERY`: 45 minutes

## Steps to Run Locally

### 1. Database (MySQL 8.0 / MySQL Workbench)
Ensure MySQL 8.0 is running on port `3306`. `restaurant_order_db` is auto-created (`createDatabaseIfNotExist=true`), or create it manually in MySQL Workbench:
```sql
CREATE DATABASE IF NOT EXISTS restaurant_order_db;
```

### 2. Backend (Spring Boot)
Optional: copy `backend/src/main/resources/application-local.properties.example` to `backend/src/main/resources/application-local.properties` (gitignored) and set your local MySQL password if not blank.
```bash
cd backend
mvn spring-boot:run
```
- **API Base URL:** `http://localhost:8080`
- **Health Check:** `http://localhost:8080/api/health`
- **Swagger UI (JWT Authorize):** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`

### 3. Frontend (React 19 + Vite 8)
```bash
cd frontend
npm install
npm run dev -- --port 5173 --host 127.0.0.1
```
Open **`http://127.0.0.1:5173/login`** (or `http://localhost:5173/login`).  
To point at a hosted backend URL, set `VITE_API_BASE_URL` in `frontend/.env` (see `frontend/.env.example`).

## Verification Summary
- **Backend rule unit tests:** `mvn -f backend/pom.xml -Dtest=OrderServiceRulesTest test` → **`7/7` passed**.
- **Live API, CRUD, Spring Security & Rule-Break audit:** **`27/27` passed**, including persistence across Spring Boot restart (see `TESTS.md`).
- **Frontend routes:** `/`, `/login`, `/orders`, `/orders/new`, `/menu` all return **`HTTP 200`**.

## What Is Unfinished / Notes
- **Backend & DB deployment note:** Frontend is live on Vercel (`https://frontend-3rhj.vercel.app/login`). Hosting the MySQL 8.0 backend on a completely free tier (without entering card details) hit platform limits: **Aiven** has discontinued its free MySQL plan, **Render** does not include a built-in free managed MySQL database (requiring an external host such as TiDB Cloud Starter), and the available **AWS** RDS cluster was Aurora PostgreSQL rather than MySQL (with no new card-backed instance created per task rules). The full Spring Boot + Flyway + MySQL 8.0 backend is verified locally (`31` tests, Swagger UI) and includes a production `backend/Dockerfile` plus an optional `postgres` profile ready for cloud hosting.
- **`DELETE` endpoints:** Intentionally omitted to preserve order audit integrity and stay within the 5+1 screen scope.
- **`frontend/package-lock.json`:** Still holds a lock entry from the earlier install before `vite.config.ts` was simplified; refreshing with `npm install` cleans it up.
- **Out of scope:** Online payments, SMS/email/WhatsApp alerts, maps/driver tracking, KOT printing, inventory, signup/password reset, WebSockets.
