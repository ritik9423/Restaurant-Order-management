# Tests — Restaurant Order Board

Verified results from automated JUnit tests, frontend build, and live end-to-end HTTP checks against **Spring Boot 3.4.5 (`http://localhost:8080`) + MySQL 8.0 (`restaurant_order_db`)**.

## Live Backend API, CRUD, Security & Rule-Break Checks (26/26 PASS)

| # | Category | Request / Action | Expected | Actual Result | Status |
|---|---|---|---|---|---|
| 1 | Health | `GET /api/health` | `200` | `HTTP 200` (`status: ok`) | **PASS** |
| 2 | Spring Security | `GET /api/orders` (no token, verified via `curl -i`) | `401` JSON | `HTTP 401 \| {"error":"Authentication required.","status":401,...}` | **PASS** |
| 3 | Spring Security | `GET /api/orders` (invalid JWT `Bearer invalid.jwt.token`) | `401` | `HTTP 401` | **PASS** |
| 4 | Spring Security | `POST /api/auth/login` (wrong password) | `401` JSON | `HTTP 401 \| {"error":"Invalid email or password.","status":401,...}` | **PASS** |
| 5 | Validation | `POST /api/auth/login` (invalid email + blank password) | `400` JSON | `HTTP 400 \| "Enter a valid email address. Password is required."` | **PASS** |
| 6 | CORS | `OPTIONS /api/orders` (`Origin: http://127.0.0.1:5173`) | `Allow-Origin` header | Returned `Access-Control-Allow-Origin: http://127.0.0.1:5173` | **PASS** |
| 7 | Auth | `POST /api/auth/login` (Manager & Counter Staff) | `200` + JWT | Both issued valid HS256 JWT Bearer tokens | **PASS** |
| 8 | Auth | `GET /api/auth/me` (Manager JWT) | `200` | `Ananya Sharma (MANAGER)` | **PASS** |
| 9 | Read | `GET /api/dashboard` | Status + late counts | `placed=2, preparing=3, ready=2, handedOver=2, late=4, total=9` *(rolled from 3 → 4 late dynamically as time passed)* | **PASS** |
| 10 | Filter | `GET /api/orders?status=PREPARING&orderType=DELIVERY` | Filtered list | Returned `1` matching order | **PASS** |
| 11 | **Rule 4 — Search + Late** | `GET /api/orders?search=Aarav` | Late Dine-in order | `id=1, isLate=true, elapsed=48m/20m` | **PASS** |
| 12 | Error Handling | `GET /api/orders/99999` | `404` JSON | `HTTP 404 \| "Order #99999 not found."` | **PASS** |
| 13 | Menu Bonus | `GET /api/menu` | Items + order count | Returns menu items with server-aggregated `orderCount` | **PASS** |
| 14 | **Rule 3 — Staff Menu** | `POST /api/menu` (Staff JWT) | `403` JSON | `HTTP 403 \| "Access denied. Only a Manager can perform this action."` | **PASS** |
| 15 | Conflict | `POST /api/menu` (duplicate `Butter Chicken Bowl`) | `409` JSON | `HTTP 409 \| "Menu item 'Butter Chicken Bowl' already exists."` | **PASS** |
| 16 | CRUD Create | `POST /api/orders` (Staff JWT) | `201` | Created order `#10`, `status=PLACED`, `total=340.00`, `isLate=false` | **PASS** |
| 17 | Validation | `POST /api/orders` (empty `items: []`) | `400` JSON | `HTTP 400 \| "At least one item is required."` | **PASS** |
| 18 | **Rule 1 — Skip** | `PATCH /api/orders/10/status` (`PLACED → READY`) | `409` JSON | `HTTP 409 \| "Invalid status transition from PLACED to READY. Allowed next step: PREPARING."` | **PASS** |
| 19 | **Rule 3 — Staff Prep** | `PATCH /api/orders/10/status` (`PLACED → PREPARING`, Staff JWT) | `403` JSON | `HTTP 403 \| "Only a Manager can start preparing an order."` | **PASS** |
| 20 | **Rule 3 — Staff Total** | `PATCH /api/orders/10/total` (Staff JWT) | `403` JSON | `HTTP 403 \| "Access denied. Only a Manager can perform this action."` | **PASS** |
| 21 | CRUD Update | `PATCH /api/orders/10/total` (`399.50`, Manager JWT) | `200` | `totalAmount=399.50` | **PASS** |
| 22 | CRUD Note | `POST /api/orders/10/notes` (Staff JWT) | `201` | Saved note with `authorName=Rohan Verma`, `authorRole=COUNTER_STAFF`, UTC `createdAt` | **PASS** |
| 23 | CRUD Status | `PLACED → PREPARING` (Manager) | `200` | Moved to `PREPARING` | **PASS** |
| 24 | **Rule 1 — Backward** | `PREPARING → PLACED` | `409` JSON | `HTTP 409 \| "Invalid status transition from PREPARING to PLACED. Allowed next step: READY."` | **PASS** |
| 25 | CRUD Status | `PREPARING → READY` (Staff) | `200` | Moved to `READY` | **PASS** |
| 26 | **Rule 2 — Handover** | `READY → HANDED_OVER` with blank `receivedBy: "   "`, then valid `"E2E Recipient"`, then repeat transition | `400`, then `200`, then `409` | Blank rejected (`400`), valid succeeded (`HANDED_OVER`, `receivedBy=E2E Recipient`), post-handover change rejected (`409`) | **PASS** |
| 27 | Menu Bonus Sync | `GET /api/menu` after creating order `#10` | `orderCount` +1 | `Butter Chicken Bowl` `orderCount`: `4 → 5` | **PASS** |

## Unit & Frontend Route Checks

| # | Check | Command / Target | Result | Status |
|---|---|---|---|---|
| 28 | JUnit rule unit suite | `mvn -f backend/pom.xml -Dtest=OrderServiceRulesTest test` | `Tests run: 7, Failures: 0, Errors: 0, Skipped: 0` | **PASS** |
| 29 | Frontend SSR routes | `GET /`, `/login`, `/signup`, `/orders`, `/orders/new`, `/menu` (`127.0.0.1:5173`) | All returned `HTTP 200` | **PASS** |
| 30 | Signup validation & duplicate | `POST /api/auth/register` (blank, short password, duplicate email) | `400`, `400`, `409` JSON errors | **PASS** |
| 31 | Signup privilege guard | `POST /api/auth/register` sending `"role":"MANAGER"` | `201 Created`, forced `role: COUNTER_STAFF` + JWT | **PASS** |

*Note:* Test order `#10` (`E2E Test Customer`, `HANDED_OVER`) remains visible in MySQL (`restaurant_order_db`) as a live verification record.

## Manual Checks Left for Demo
- Visually inspect all 6 screens in browser at desktop and `360×800` phone width.
- Confirm persistence after restarting Spring Boot (`mvn -f backend/pom.xml spring-boot:run`) and checking tables in **MySQL Workbench**.
