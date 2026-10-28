# Deployment — one container, one URL

The production build bundles the React app **inside** the Spring Boot jar: `SpaResourceConfig` serves
`index.html` for client-side routes, so `/passes/1` survives a refresh, and the API is same-origin —
no CORS, no second service, no separate host for the UI.

```
Dockerfile
  stage 1  node:22        → npm ci && npm run build      (frontend/dist)
  stage 2  maven + jdk21  → dist copied into src/main/resources/static, mvn package
  stage 3  temurin:21-jre → java -jar app.jar, profile "prod"
```

Cost on a free tier: one service, ~350–400 MB RSS, no database server to pay for.

---

## Option A — Render (recommended, free)

1. **Push the repo to GitHub** (the folder is not a git repo yet):

   ```bash
   cd bus-pass-system
   git init
   git add .
   git commit -m "CityLine bus pass renewal system"
   git branch -M main
   git remote add origin https://github.com/<you>/cityline.git
   git push -u origin main
   ```

   `.gitignore` already excludes `node_modules`, `target`, `dist`, `.run`, `data`.

2. **Create the service:** Render dashboard → **New** → **Blueprint** → pick the repo. Render reads
   `render.yaml` and asks you to apply it: Docker runtime, free plan, region Singapore,
   health check `/actuator/health`.

3. **Set the secret.** `render.yaml` asks Render to generate `JWT_SECRET` automatically
   (`generateValue: true`). Confirm it exists under **Environment** before the first deploy —
   the app deliberately refuses to start without it.

4. **Wait for the first build** (~4–6 minutes: npm install, maven build, dependency downloads),
   then open `https://<service-name>.onrender.com`.

5. **Verify** with the checklist below.

Free instances sleep after inactivity, so the first request after a quiet period takes 30–60 s.
That is normal; hitting the URL once before a demo wakes it.

## Option B — Railway

Same Dockerfile, no blueprint needed: **New Project → Deploy from GitHub repo**, Railway detects the
`Dockerfile`. Add `JWT_SECRET` (any 48-byte base64 string) and `SPRING_PROFILES_ACTIVE=prod` in
Variables, then generate a public domain under **Settings → Networking**.

## Option C — any VPS with Docker

```bash
docker build -t cityline .
docker run -d --name cityline -p 80:8080 \
  -e JWT_SECRET="$(openssl rand -base64 48)" \
  -v cityline-data:/app/data \
  cityline
```

The volume keeps the H2 file database across restarts. Put Caddy or nginx in front for HTTPS.

## Option D — run locally in production mode

```bash
cd frontend && npm run build
cd ../backend && mvn package -DskipTests
# inject the built UI into the jar, then run
java -jar target/bus-pass-service-1.0.0.jar \
  --spring.profiles.active=prod \
  --spring.web.resources.static-locations=file:../frontend/dist/ \
  --app.jwt.secret="$(openssl rand -base64 48)"
```

---

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | yes | — | must be `prod` (set by the Dockerfile) |
| `JWT_SECRET` | **yes** | none | token signing key; startup fails without it |
| `PORT` | platform | 8080 | injected by Render/Railway/Fly |
| `SEED_DEMO_DATA` | no | `true` | set `false` for an empty database |
| `JWT_EXPIRATION_HOURS` | no | 12 | session length |
| `CORS_ORIGINS` | no | empty | only if the UI is hosted on another domain |
| `DB_PASSWORD` | no | empty | H2 file database password |

---

## Verify after deploying

```bash
BASE=https://<your-app>
curl -s $BASE/actuator/health            # {"status":"UP"}
curl -s -o /dev/null -w "%{http_code}\n" $BASE/passes/1        # 200 (SPA deep link, not 404)
curl -s -o /dev/null -w "%{http_code}\n" $BASE/api/passes      # 401 (protected)
curl -s -X POST $BASE/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"rider@cityline.app","password":"Rider@2026"}' | head -c 80
```

Then in a browser: sign in as the rider, complete a renewal as the general-fare account
(`fatima.sheikh@example.com`), approve a student pass as the clerk, check the admin charts.

## Data behaviour

`prod` uses a **file-backed H2** database (`./data/cityline`). On a platform with an ephemeral
filesystem the file disappears when the container is replaced — a redeploy or a free-tier restart —
and the demo dataset is seeded again on boot. That is intentional for a demo: the app always comes
back to a presentable state. Attach a volume (Option C) or switch to MySQL if you need persistence.

## Switching to MySQL

Add the dependency-free switch already in the repo: set the `mysql` profile and the `MYSQL_*`
variables documented in `README.md`. Hibernate creates the schema on first boot.

## Troubleshooting

| Symptom | Cause |
|---|---|
| `Could not resolve placeholder 'JWT_SECRET'` | env var missing — add it and redeploy |
| Build fails at `npm ci` | `package-lock.json` not committed |
| First request hangs ~40 s | free-tier cold start, not a bug |
| Blank page, 404 on refresh | static assets were not injected — check the build copied `dist` into `src/main/resources/static` |
| `401` for every `/api` call after sign-in | token expired (12 h) or the secret changed between deploys |
