# CityLine — Bus Pass Renewal System

A working transit pass office: passengers renew monthly passes, clerks verify concession documents, admins manage the network and fares. Java/Spring Boot API + React front end, with a fare engine, an approval state machine, JWT auth and three role-specific interfaces.

**UI direction:** editorial transit aesthetic — paper, ink, forest green and brass; Fraunces serif display over Archivo UI text, IBM Plex Mono for pass numbers; hairline rules and a printed ticket-stub pass with a real QR code. Motion is used only where it carries meaning (page transitions, spring drawers, tab underlines, path-drawn charts). No blue/purple gradients, no blanket fade-ins.

---

## 1. Quick start

```bash
cd bus-pass-system
bash start.sh
```

**Windows:** do not use `bash` — that triggers a WSL install you do not need. Use PowerShell instead:

```powershell
cd bus-pass-system
.\start.ps1
```

| | |
|---|---|
| `bash start.sh` | macOS / Linux |
| `.\start.ps1` | Windows PowerShell |
| `bash start.sh mysql` / `.\start.ps1 mysql` | MySQL instead of H2 |

Then open **http://localhost:5173**.

The default profile uses an **H2 in-memory database in MySQL mode**, so there is nothing to install or migrate — the demo dataset is seeded on every boot. Backend runs on `:8080`, Vite proxies `/api` to it.

Manual start (two terminals) if you prefer:

```bash
# terminal 1 — API
cd backend && mvn spring-boot:run

# terminal 2 — UI
cd frontend && npm install && npm run dev
```

### Sign in

| Role | Email | Password | What you'll see |
|---|---|---|---|
| Passenger | `rider@cityline.app` | `Rider@2026` | Riya Kulkarni — student pass expiring in 6 days |
| Passenger | `fatima.sheikh@example.com` | `Rider@2026` | General pass (auto-approves on renewal) |
| Clerk | `clerk@cityline.app` | `Clerk@2026` | Sameer Patil — verification queue |
| Admin | `admin@cityline.app` | `Admin@2026` | Meera Joshi — revenue, network, fares |

The login screen also has one-click demo buttons for each role.

---

## 2. Requirements

- **JDK 21**
- **Maven 3.9+**
- **Node.js 20+** and npm

This machine already has both toolchains unpacked into `../.tools/` (`jdk21`, `apache-maven-3.9.9`); `start.sh` picks them up automatically when `mvn` is not on `PATH`.

---

## 3. Using MySQL instead of H2

The schema is plain JPA: Hibernate creates the tables on first boot (`ddl-auto=update`), so an empty database is all you need.

```bash
# one-time
mysql -u root -p -e "CREATE DATABASE cityline_passes CHARACTER SET utf8mb4;"
mysql -u root -p -e "CREATE USER 'cityline'@'localhost' IDENTIFIED BY 'cityline'; \
                     GRANT ALL ON cityline_passes.* TO 'cityline'@'localhost';"
```

```bash
MYSQL_HOST=localhost \
MYSQL_PORT=3306 \
MYSQL_DATABASE=cityline_passes \
MYSQL_USER=cityline \
MYSQL_PASSWORD=cityline \
bash start.sh mysql
```

All five variables are optional; the `application-mysql.properties` defaults match the snippet above. Set `app.seed.demo-data=false` (env `APP_SEED_DEMO_DATA=false`) to boot an empty database.

### Docker alternative

```bash
docker compose up -d          # MySQL 8 on :3306, database cityline_passes
MYSQL_PASSWORD=cityline bash start.sh mysql
```

---

## 4. What's implemented

**Passenger** — dashboard with the digital pass ticket, expiry ring and at-a-glance counters; three-step renewal wizard (concession type → route → term > details > review) with live fare quotes for every term; payment step with simulated UPI/card/netbanking/wallet; pass wallet, pass detail with printable ticket and QR; application history and a status timeline; profile editing.

**Clerk** — review queue with status tabs, type filter and search; decision drawer that approves or rejects with a mandatory remark; today's counters and average decision time; activity feed.

**Admin** — revenue and volume overview with charts, concession mix, route load; network screen to add/deactivate routes and edit the fare configuration (rate per km, minimum fare, processing fee, tax, allowed durations) with immediate effect on new quotes.

**Domain rules worth knowing**

- Two-track renewal: `GENERAL` auto-approves and can be paid at once; `STUDENT` / `SENIOR` / `ACCESS` require a declared document and clerk verification before payment.
- State machine: `PENDING_REVIEW → APPROVED → COMPLETED`, plus `REJECTED`, `CANCELLED`, `EXPIRED`. Rejection requires a reason; unpaid approvals expire after 7 days.
- Fare = `max(ratePerKm × distance, minimumMonthlyFare)` rounded up to ₹5, × term multiplier (1.00 / 2.82 / 5.40 / 10.20), − concession %, + processing fee, + 5% GST. Every quote is snapshotted onto the application so historical receipts never drift.
- Renewing early never burns paid days: the new term starts the day after the current one expires.
- Pass numbers are `BP-<year>-<sequence>`, each pass carries a random QR token, dates are computed in `Asia/Kolkata`.

---

## 5. API surface

All endpoints are under `/api` and expect `Authorization: Bearer <jwt>` (12-hour HS256 token) except `auth/login` and `auth/register`.

| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | `/auth/login`, `/auth/register` | — | Issue a token |
| GET/PATCH | `/auth/me` | any | Read or update the profile |
| GET | `/catalog/routes`, `/catalog/pass-types`, `/catalog/fare-config` | any | Reference data |
| POST | `/catalog/fare-quote` | any | Quote `{passTypeId, routeId, durationMonths}` |
| GET | `/passes`, `/passes/current`, `/passes/{id}` | passenger | Wallet and live pass |
| POST | `/renewals` | passenger | Create a renewal |
| GET | `/renewals`, `/renewals/{id}` | passenger | Applications |
| POST | `/renewals/{id}/pay` | passenger | Simulated payment → issues the pass |
| POST | `/renewals/{id}/cancel` | passenger | Withdraw |
| GET | `/review/queue` | clerk, admin | Paginated, filterable queue |
| POST | `/review/queue/{id}/decision` | clerk, admin | `{approve, remark}` |
| GET | `/review/stats`, `/review/activity` | clerk, admin | Counters and feed |
| GET | `/insights/summary`, `/insights/overview` | any / admin | Dashboards |
| GET | `/notifications` | any | In-app feed |
| PUT | `/admin/fare-config` | admin | Update pricing |
| POST/PATCH | `/admin/routes` | admin | Manage routes |

Errors are RFC 7807 `problem+json` with a stable `code` and, for validation failures, `fieldErrors`.

---

## 6. Layout

```
bus-pass-system/
├── start.sh                     one-command start
├── docker-compose.yml           MySQL 8 for the mysql profile
├── docs/qa/                     screenshots + QA reports
├── backend/
│   ├── pom.xml                  Spring Boot 3.3.5, Java 21
│   └── src/main/java/dev/cityline/pass/
│       ├── domain/  repo/       entities + Spring Data repositories
│       ├── service/             FareService, RenewalService, PassService, InsightService
│       ├── web/                 REST controllers + DTO records
│       ├── config/              security, JWT, DemoDataSeeder
│       └── common/              errors, paging, Time (IST)
└── frontend/
    ├── src/styles/index.css     design tokens (@theme)
    ├── src/components/          AppShell, PassTicket, charts, UI primitives
    ├── src/pages/               auth · passenger · staff · admin
    └── src/lib/                 typed API client, react-query hooks, formatters
```

---

## 7. Tests & build

```bash
cd backend && mvn test          # 5 integration tests: auth, pass read, renewal lifecycle,
                                # general auto-approval, rejection validation
cd frontend && npm run typecheck && npm run build
```

---

## 8. Deploy

One container serves both the API and the built UI — no second service, no CORS, no database server.

```bash
docker build -t cityline .
docker run -p 8080:8080 -e JWT_SECRET="$(openssl rand -base64 48)" cityline
```

For Render (free tier, blueprint included in `render.yaml`), Railway, a VPS, and the full
post-deploy verification checklist, see **[DEPLOY.md](DEPLOY.md)**. The `prod` profile uses a
file-backed H2 database and refuses to start without `JWT_SECRET`.

## 9. Notes

- Payments are simulated end to end — no gateway, no card data, no money moves.
- The H2 database is in-memory by design: restarting the backend resets to the seeded dataset. Use the MySQL profile for anything persistent.
- Document "uploads" are declarations only; the flow models a counter visit, not file storage.
