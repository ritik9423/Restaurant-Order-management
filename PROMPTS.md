# Prompt Log — Restaurant Order Board

**Tool:** Antigravity  
**Model:** Gemini Helium (High)  
**Notes:** Prompts are presented chronologically in concise technical English (translated where originally issued in Hinglish). All secrets, credentials, and personal tokens are omitted. Failed attempts and resolutions are recorded honestly.

---

### 1. Define Requirements & Draft Initial One-Page PRD
- **Prompt:** Analyze the Restaurant Order Board technical brief (5 required screens, 1 Menu bonus, 4 server-enforced rules, persistent database, 90-minute build window on branch `interview-ritik`) and produce a one-page PRD before writing any code.
- **Outcome:** Drafted an initial one-page PRD proposing Next.js, PostgreSQL, and full-stack deployment.

### 2. Enforce Explicit Permission Gate Before File Changes
- **Prompt:** Review the proposal first; do not create files or modify repository state without explicit approval.
- **Outcome:** Switched to read-only review mode and requested confirmation before making changes.

### 3. Re-Architect Stack to Spring Boot + React 19 + MySQL
- **Prompt:** Update the architecture to React 19, Tailwind CSS, shadcn/ui, Framer Motion on the frontend, Java Spring Boot with Spring Security, Spring Data JPA, and Lombok on the backend, and MySQL (inspected via MySQL Workbench) as the database. Produce a tighter execution plan.
- **Outcome:** Replaced the initial stack with a `frontend/` + `backend/` monorepo, stateless JWT Bearer authentication with BCrypt password hashing, dynamic server-side late calculation, and a time-boxed implementation schedule.

### 4. Restrict Deployment Scope to Frontend Only
- **Prompt:** Configure deployment strictly for the frontend layer using an environment-based API base URL.
- **Outcome:** Updated the PRD to target Vercel/Netlify for the frontend via `VITE_API_BASE_URL` and documented honestly that a public URL still requires a reachable backend/database to read and write data.

### 5. Refine Plan & Verify Local Environment
- **Prompt:** Tighten the execution plan and validate prerequisites before coding.
- **Outcome:** Executed read-only diagnostics detecting OpenJDK 17 LTS, Node 24.13.1, Git 2.53.0, and MySQL 8.0 listening on port `3306`. **Failed check:** `mvn -version` failed inside the sandbox with `ClassNotFoundException: org.codehaus.plexus.classworlds.launcher.Launcher`.

### 6. Deliver Finalized One-Page PRD
- **Prompt:** Output the complete, finalized one-page PRD reflecting the updated stack and environment constraints.
- **Outcome:** Presented the final concise PRD covering users, screens, MySQL schema, backend rules, seed data, acceptance criteria, and out-of-scope items.

### 7. Persist `PRD.md` Locally
- **Prompt:** Save the finalized PRD as `PRD.md` in the workspace without pushing it remotely.
- **Outcome:** Created `PRD.md` locally.

### 8. Freeze Screen Scope Strictly to Specification
- **Prompt:** Restrict the product surface strictly to the 5 required screens (`Login`, `Dashboard`, `Order List`, `New Order`, `Order Detail`) plus the 6th `Menu` bonus screen — no additional features.
- **Outcome:** Locked the implementation scope to exactly those 6 screens.

### 9. Prepare Git Branch Checklist for `PRD.md`
- **Prompt:** Verify the local Git setup needed to track `PRD.md` on the `interview-ritik` branch.
- **Outcome:** Confirmed the workspace was not yet initialized as a Git repository and outlined the required remote setup and branch tracking steps.

### 10. Initialize Branch Tracking & Verify `PRD.md` Commit
- **Prompt:** Align the local workspace with `interview-ritik` and verify `PRD.md` is staged cleanly with no secrets before committing.
- **Failed Attempt:** Initial remote fetch inside the restricted environment failed with HTTP `403` (`not allowed by policy`).
- **Resolution:** Re-ran the fetch with network access enabled, switched cleanly to `interview-ritik`, reviewed the diff for sensitive data, and confirmed the `PRD.md` commit state locally ahead of the 3:25 pm IST checkpoint.

### 11. Build Mobile-First Frontend First
- **Prompt:** Implement the frontend first against the finalized PRD with responsive layouts and smooth transitions.
- **Failed Attempt:** Initial `npm install` failed inside the sandbox with `403 Forbidden` on `registry.npmjs.org`.
- **Resolution:** Installed packages outside the sandbox, implemented all 6 screens, caught and fixed three issues during review (error banner hidden behind Radix dialog overlays, missing `tailwindcss-animate` utility classes, duplicate icon sizing class), and verified `tsc -b && vite build`.

### 12. Implement Spring Boot Backend Locally
- **Prompt:** Continue building the backend API and business rules locally before any deployment or release step.
- **Failed Attempts:** Initial `mvn compile` hit the sandbox `ClassNotFoundException` on `plexus-classworlds`; first `mvn test` exited `BUILD SUCCESS` without generating `target/surefire-reports`.
- **Resolution:** Implemented Spring Boot 3.4.5 (Java 17), Spring Security (BCrypt + HS256 JWT), Spring Data JPA, Lombok, `GlobalExceptionHandler` (including `DataIntegrityViolationException` → `409 Conflict`), all 4 server-enforced rules, idempotent `DataSeeder`, and JUnit tests. Re-ran `mvn -Dtest=OrderServiceRulesTest test` outside the sandbox: `Tests run: 7, Failures: 0, Errors: 0, Skipped: 0`.

### 13. Start Backend & Verify MySQL 8.0 Seeding
- **Prompt:** Run the Spring Boot backend locally and verify startup.
- **Outcome:** Launched `mvn -f backend/pom.xml spring-boot:run`. Verified Tomcat bound to port `8080`, MySQL 8.0 database `restaurant_order_db` auto-initialized, and idempotent seed data loaded (3 users, 6 menu items, 9 orders with late records).

### 14. Inspect Live Reference UI in Browser
- **Prompt:** Visit `https://menu-mingle-order-board.lovable.app/` to align frontend layout, colors, and responsive behavior.
- **Failed Attempt:** Browser subagent failed twice with `ENOENT` locating `C:\Users\Ritik Kumar\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` (Chrome remote debugging unavailable).
- **Resolution:** Reported the connection block honestly and requested either screenshots or a workspace copy of the reference source.

### 15. Replace Initial Frontend & Wire Reference UI to Real API
- **Prompt:** Remove the initial `frontend/` implementation, use the copied reference project inside the workspace, and run it against the live backend.
- **Failed Attempt:** Deleting `frontend/` partially failed due to locked `esbuild.exe` / `rollup` binaries from an earlier process; starting the new TanStack Start app via `npm --prefix` returned `HTTP 404` on `/` and `/login`.
- **Resolution:** Replaced the browser-only `localStorage` mock in `src/lib/store.ts` with real JWT-authenticated REST calls to `http://localhost:8080`, updated all 6 routes to handle async mutations and seeded MySQL accounts, terminated the orphaned `esbuild` process, and launched the dev server from inside the app directory (`HTTP 200` on all routes).

### 16. Rename Directory to `frontend/` & Clean Template Branding
- **Prompt:** Move the active app to `frontend/`, strip vendor branding and unused scaffolding files, and verify clean routing.
- **Outcome:** Consolidated everything under `frontend/`, removed unused template directories/metadata (`.lovable/`, `AGENTS.md`, `bunfig.toml`, `bun.lock`, template `README.md`, `lovable-error-reporting.ts`), updated HTML meta tags, rewrote `vite.config.ts` using standard Vite/TanStack Start plugins, and confirmed zero matches across `frontend/` source/config files (`HTTP 200` on `/`, `/login`, `/orders`, `/orders/new`, `/menu`).

### 17. Execute End-to-End Backend, Security & CRUD Audit
- **Prompt:** Verify every backend API endpoint, CRUD workflow, Spring Security guard, and business rule against the running MySQL 8.0 database.
- **Outcome:** Executed 27 live HTTP checks covering `401` (missing token, invalid JWT, wrong password), `400` validation, CORS preflight, `404`, duplicate menu `409`, full order lifecycle (`POST → PATCH total → POST note → PLACED → PREPARING → READY → HANDED_OVER`), menu `orderCount` increment (`4 → 5`), and direct break attempts for all 4 rules (`409`, `400`, `403`, dynamic late rollover). All 27 checks passed; documented results in `TESTS.md`.

### 18. Demonstrate Live Persisted CRUD Record
- **Prompt:** Perform and inspect live CRUD operations directly against the database.
- **Outcome:** Fetched and verified live persisted Order `#10` (`HANDED_OVER`, `totalAmount: 399.50`, `receivedBy: "E2E Recipient"`, associated item and timestamped staff note) from MySQL 8.0 and noted that `DELETE` was intentionally omitted to preserve order audit integrity.

### 19. Add Swagger UI with JWT Bearer Auth & Verify Restart Persistence
- **Prompt:** Integrate Swagger UI for interactive API inspection and testing.
- **Outcome:** Added `springdoc-openapi-starter-webmvc-ui` `2.8.6`, configured `OpenApiConfig` with a JWT `bearerAuth` security scheme, permitted Swagger paths in `SecurityConfig`, restarted Spring Boot, and verified `HTTP 200` on `/swagger-ui/index.html` and `/v3/api-docs` — while confirming Order `#10` persisted across the server restart (`total: 10`, `late: 5`).

### 20. Resolve Vite 8 `tsconfigPaths` Warning & Audit PRD Parity
- **Prompt:** Fix the `vite-tsconfig-paths` deprecation warning printed by Vite 8 and confirm full coverage against every requirement in `PRD.md`.
- **Outcome:** Removed `vite-tsconfig-paths` from `vite.config.ts` and `package.json`, enabled native `resolve.tsconfigPaths: true`, verified warning-free reload (`HTTP 200` on `/login`), and completed a full item-by-item PRD parity audit.
