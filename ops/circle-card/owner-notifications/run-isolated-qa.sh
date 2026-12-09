#!/usr/bin/env bash
set -euo pipefail
umask 077
base="$(mktemp -d /var/tmp/cc-notification-db-XXXXXXXX)"
bin=/usr/lib/postgresql/14/bin
stage=/var/www/releases/circle-card-notifications-stage-20261209
test -z "$(ss -H -ltn 'sport = :55451')" || { echo "QA port is in use"; exit 1; }
chown postgres:postgres "$base"
cleanup() { runuser -u postgres -- "$bin/pg_ctl" -D "$base/data" -m fast stop >/dev/null 2>&1 || true; }
trap cleanup EXIT
pw=$(openssl rand -hex 24)
printf '%s\n' "$pw" > "$base/pw"
chown postgres:postgres "$base/pw"
runuser -u postgres -- "$bin/initdb" --auth-local=peer --auth-host=scram-sha-256 --pwfile="$base/pw" -D "$base/data" > "$base/init.log"
rm -- "$base/pw"
runuser -u postgres -- "$bin/pg_ctl" -D "$base/data" -l "$base/server.log" -o "-h 127.0.0.1 -p 55451 -k $base" -w start >/dev/null
runuser -u postgres -- "$bin/createdb" -h "$base" -p 55451 circlecard_notification_qa
export DATABASE_URL="postgresql://postgres:${pw}@127.0.0.1:55451/circlecard_notification_qa"
export CC_NOTIFICATION_QA=1
cd "$stage"
if ! node node_modules/prisma/build/index.js db push >"$base/schema.log" 2>&1; then echo "QA schema setup failed; see private log"; exit 2; fi
node node_modules/vitest/vitest.mjs run src/server/circle-card/owner-notifications.integration.test.ts
