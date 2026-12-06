#!/bin/sh
set -eu

# Apply committed Prisma migrations and idempotently seed curated events before serving traffic.
./node_modules/.bin/prisma migrate deploy
./node_modules/.bin/tsx prisma/seed.ts

exec ./node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
