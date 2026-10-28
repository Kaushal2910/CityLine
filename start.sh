#!/usr/bin/env bash
# CityLine — Bus Pass Renewal System · one-command local start
#
#   ./start.sh              H2 in-memory database (zero setup, reseeded each boot)
#   ./start.sh mysql        MySQL database (needs the env vars documented in README.md)
#
# Backend  -> http://localhost:8080
# Frontend -> http://localhost:5173
set -euo pipefail

cd "$(dirname "$0")"
ROOT="$(pwd)"
PROFILE="${1:-h2}"

# --- toolchain ---------------------------------------------------------------
# Prefer a real JDK/Maven on PATH; fall back to the local copies in ../.tools.
if command -v mvn >/dev/null 2>&1; then
  MVN="$(command -v mvn)"
elif [ -x "$ROOT/../.tools/apache-maven-3.9.9/bin/mvn" ]; then
  MVN="$ROOT/../.tools/apache-maven-3.9.9/bin/mvn"
  export JAVA_HOME="$ROOT/../.tools/jdk21"
else
  echo "✗ Maven not found. Install Maven 3.9+ and a JDK 21, then retry." >&2
  exit 1
fi

if [ -z "${JAVA_HOME:-}" ] && [ -x "$ROOT/../.tools/jdk21/bin/java" ]; then
  export JAVA_HOME="$ROOT/../.tools/jdk21"
fi

# --- dependencies ------------------------------------------------------------
if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "→ installing frontend dependencies (first run)"
  (cd "$ROOT/frontend" && npm install)
fi

# --- backend -----------------------------------------------------------------
echo "→ starting backend (profile: $PROFILE)"
if [ "$PROFILE" = "mysql" ]; then
  SPRING_ARGS=(-Dspring-boot.run.profiles=mysql)
else
  SPRING_ARGS=()
fi

(cd "$ROOT/backend" && "$MVN" -q -B "${SPRING_ARGS[@]}" spring-boot:run) &
BACKEND_PID=$!

cleanup() {
  echo
  echo "→ stopping backend"
  kill "$BACKEND_PID" 2>/dev/null || true
  wait "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

printf '→ waiting for backend'
for _ in $(seq 1 90); do
  if curl -sf http://localhost:8080/actuator/health >/dev/null 2>&1; then
    printf '\n✓ backend ready\n'
    break
  fi
  printf '.'
  sleep 1
done

# --- frontend ----------------------------------------------------------------
echo "→ starting frontend on http://localhost:5173"
cd "$ROOT/frontend"
npm run dev
