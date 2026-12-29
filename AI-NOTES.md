# AI Notes — Mistakes Caught & Code Trust Review

## Three Things the AI Got Wrong or I Changed

1. **Reference frontend used a browser-only `localStorage` mock and threw `404` under `npm --prefix`**
   - **How I noticed:** Reviewing `src/lib/store.ts` showed all orders, users, and menu items lived in `localStorage` (`orderboard:v1`) instead of a real backend/database. After starting the app from the root folder with `npm --prefix`, `/` and `/login` returned `HTTP 404`.
   - **What I did:** Replaced `src/lib/store.ts` with a real JWT-authenticated REST client talking to Spring Boot (`http://localhost:8080`), updated all 6 screens to handle `async` mutations against MySQL 8.0, aligned demo accounts to the seeded backend users, cleaned up vendor template branding/files, and launched Vite from inside `frontend/` (`HTTP 200` on all routes).

2. **Initial UI, Tailwind v4, and Vite 8 config issues**
   - **How I noticed:** In the first frontend draft, modal validation errors (`actionError`) rendered behind the Radix dialog overlay instead of inside it, and `DialogOverlay` referenced missing `tailwindcss-animate` classes. After moving to the Vite 8 frontend, the dev server logged a deprecation warning for `vite-tsconfig-paths`.
   - **What I did:** Moved error alerts inside modals so server rejections are immediately visible, replaced missing animation classes in the initial draft, and in the final `frontend/vite.config.ts` removed `vite-tsconfig-paths` in favor of Vite 8's native `resolve: { tsconfigPaths: true }` (also removing it from `package.json`).

3. **Build & test runner traps caught before relying on green status**
   - **How I noticed:** Local checks detected OpenJDK 17 (alongside JDK 25 on PATH), Maven/npm/Git failing inside the restricted sandbox (`ClassNotFoundException` on `plexus-classworlds`, HTTP `403` proxy blocks), and the first `mvn test` run reporting `BUILD SUCCESS` with **no** `target/surefire-reports` output generated. Also, duplicate menu item inserts needed explicit `409 Conflict` handling instead of `500`.
   - **What I did:** Pinned the backend to Java 17 + Spring Boot 3.4.5 + MySQL 8.0, added `DataIntegrityViolationException` handling in `GlobalExceptionHandler`, ran Maven explicitly with `-Dtest=OrderServiceRulesTest test` (`7/7` passed), and executed 27 live HTTP/CRUD/Security/Rule checks plus a Spring Boot restart persistence check against MySQL 8.0.

## One Part of the Code I Trust Least (and Why)

**`frontend/src/lib/store.ts` client-side order hydration + `OrderMapper.isLate` timezone / `application.properties` fallback secret:**
- On initial load, `fetchAll()` fetches `/api/orders` summaries and then fires **one `GET /api/orders/{id}` per order** (`N+1` requests) to hydrate items and notes — fast for 10 seeded orders, but inefficient if the table grows to hundreds of orders.
- On the backend, `OrderMapper.isLate` compares `Instant.now()` (UTC) against `order.getPlacedAt()`. If anyone edits `placed_at` manually inside **MySQL Workbench** using local IST time (`+05:30`) instead of UTC, the elapsed minutes will be wrong by 5h 30m.
- `application.properties` also contains a dev-only fallback `app.jwt.secret` so local startup works without manual env setup; that **must** be overridden via `JWT_SECRET` before any public production deployment.
