#!/bin/sh
# Dev container start: install dependencies when the lockfile changed, then
# run shared (tsc --watch), the API (nest --watch) and the web app (Vite HMR).
set -e
cd /app

stamp=node_modules/.sage-lock-hash
want=$(sha256sum package-lock.json | cut -d' ' -f1)
if [ "$(cat "$stamp" 2>/dev/null)" != "$want" ]; then
  echo "Installing dependencies (package-lock.json changed)..."
  npm ci --no-audit --no-fund
  echo "$want" > "$stamp"
fi

npm run build -w @sage/shared
exec npx concurrently -k -n shared,api,web -c gray,green,blue \
  "npm run dev -w @sage/shared" \
  "npm run start:dev -w @sage/api" \
  "npm run dev -w @sage/web -- --host 0.0.0.0 --port ${WEB_PORT:-3002}"
