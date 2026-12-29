# PRD — Restaurant Order Board

**Owner:** Ritik Kumar | **Date:** 29 Dec 2026 | **Branch:** `interview-ritik`  


## 1. Users & Problem
Small restaurants track dine-in, takeaway, and delivery orders verbally or on paper slips. As orders pile up, steps get skipped, delays go unnoticed, orders are handed over without recording who received them, and order totals are edited without role control.

- **Manager:** Monitors order status and delays, approves preparation (`PLACED → PREPARING`), edits order total amounts, and manages menu items (bonus).
- **Counter Staff:** Creates new orders, marks preparing orders as `READY`, adds order notes, and hands orders over with the recipient's name.

**Goal:** A mobile-friendly web app where staff manage orders from `PLACED` to `HANDED_OVER` against a real backend and MySQL database, with all workflow and permission rules enforced on the server.

## 2. Tech Stack & Architecture
- **Frontend:** React 19, Vite, Tailwind CSS, shadcn/ui, Framer Motion (subtle transitions, animated status stepper, smooth dialogs/alerts), Lucide Icons.
- **Backend:** Java 17, Spring Boot, Spring Security (BCrypt hashed passwords + stateless JWT Bearer auth), Spring Data JPA (Hibernate), Lombok, Bean Validation.
- **Database:** MySQL 8.0 (managed and inspected using MySQL Workbench).
- **Deployment:** Frontend deployed to Vercel/Netlify (free tier) configured via `VITE_API_BASE_URL`. Spring Boot API and MySQL 8.0 run locally for the live demo (env-driven config allows switching to hosted backend/DB without code changes).
  - *Note:* Because only the frontend is deployed, the public URL requires a reachable backend URL to read/write data; if not hosted separately, full functionality is shown from local during the demo (documented honestly in `README.md`).

## 3. Screens (Mobile-First, ≥ 360px)
| # | Screen | Required | Functionality |
|---|---|---|---|
| 1 | **Login** (`/login`) | Yes | Sign in as Manager or Counter Staff; wrong credentials show a clear error. |
| 2 | **Dashboard** (`/`) | Yes | Counts of orders grouped by status (`Placed`, `Preparing`, `Ready`, `Handed over`) and count of late orders. |
| 3 | **Order List** (`/orders`) | Yes | Search by customer name, filter by status and order type, visually flag late orders with elapsed time. |
| 4 | **New Order** (`/orders/new`) | Yes | Create order with customer name, phone, order type, items, and total amount. |
| 5 | **Order Detail** (`/orders/:id`) | Yes | Advance status one step, enter recipient name on handover, Manager edits total amount, add/view notes with author name and timestamp. |
| 6 | **Menu** (`/menu`) | Bonus | Manager adds menu items and sees how often each item has been ordered (built only after screens 1–5 work cleanly). |

## 4. Data Tables (MySQL 8.0)
- **`users`**: `id` (PK), `name`, `email` (UNIQUE), `password_hash`, `role` (`MANAGER` | `COUNTER_STAFF`), `created_at`
- **`orders`**: `id` (PK), `customer_name`, `customer_phone`, `order_type` (`DINE_IN` | `TAKEAWAY` | `DELIVERY`), `status` (`PLACED` | `PREPARING` | `READY` | `HANDED_OVER`), `total_amount` (DECIMAL 10,2), `received_by` (nullable), `placed_at`, `updated_at`, `created_by_id` (FK → `users.id`)
- **`order_items`**: `id` (PK), `order_id` (FK → `orders.id`), `menu_item_id` (nullable FK → `menu_items.id`), `item_name`, `quantity`, `unit_price` (DECIMAL 10,2)
- **`order_notes`**: `id` (PK), `order_id` (FK → `orders.id`), `author_id` (FK → `users.id`), `body`, `created_at`
- **`menu_items`** *(bonus)*: `id` (PK), `name` (UNIQUE), `price` (DECIMAL 10,2), `created_at`

*Late status is never stored as a stale column; the backend computes `isLate`, `minutesElapsed`, and `limitMinutes` on every read.*

## 5. Rules Enforced by the Backend
All `/api/**` endpoints except `/api/auth/login` and `/api/health` require a valid JWT (`401 Unauthorized`). Errors return clear JSON `{ error, status, timestamp }`:

1. **Sequential Status (`409 Conflict`):** Orders move strictly one step forward: `PLACED → PREPARING → READY → HANDED_OVER`. Skipping steps or moving backward is rejected.
2. **Handover Recipient (`400 Bad Request`):** Changing status to `HANDED_OVER` requires a non-blank `receivedBy` name.
3. **Manager-Only Actions (`403 Forbidden`):** Only `MANAGER` can move an order to `PREPARING` or modify `totalAmount`. Counter Staff requests are rejected server-side (`@PreAuthorize` + service guard).
4. **Late Thresholds (computed server-side):** An order is **late** if its status is not `READY` and not `HANDED_OVER` within its limit from `placed_at`:
   - `DINE_IN`: 20 minutes
   - `TAKEAWAY`: 30 minutes
   - `DELIVERY`: 45 minutes

## 6. Seed Data (Made-Up Only)
Loaded idempotently via Spring `CommandLineRunner`:
- **Users:** 1 Manager + 2 Counter Staff (BCrypt hashed passwords; demo logins listed in `README.md`).
- **Orders:** ≥ 8 orders spanning all 4 statuses and all 3 order types, with at least 2 orders backdated past their time limit so late alerts show immediately.
- **Notes & Menu:** Sample notes with author/time and starter menu items.

## 7. How We Will Know It Works
- Wrong password returns `401` and displays an error message; unauthenticated API requests return `401`.
- Orders and notes survive browser refresh and backend restart (verified in MySQL Workbench).
- Direct API call skipping a step (`PLACED → READY`) returns `409 Conflict`.
- Direct API call to `HANDED_OVER` without `receivedBy` returns `400 Bad Request`.
- Direct API call as `COUNTER_STAFF` to start `PREPARING` or edit `totalAmount` returns `403 Forbidden`.
- Orders past 20m / 30m / 45m without reaching `READY` appear marked late on Dashboard and Order List.
- Search by customer name and filters by status/order type work on desktop and phone viewport (360px).
- Notes save and render with author name and timestamp.

## 8. Out of Scope (Leaving Out)
- Online payments, SMS/email/WhatsApp notifications, delivery maps/driver tracking, customer ordering UI.
- Kitchen ticket printing (KOT), inventory/stock tracking, multi-branch support, signup/password-reset flows, WebSockets (refresh/re-fetch is sufficient).
