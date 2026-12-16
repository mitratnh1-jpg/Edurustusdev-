#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?Isi DATABASE_URL (connection string database cloud, jangan disimpan di repo)}"
OUT="${1:-backup}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$OUT"
pg_dump "$DATABASE_URL" -Fc --no-owner -n edu -n sadira -n public -f "$OUT/app-$STAMP.dump"
pg_dump "$DATABASE_URL" -Fc --data-only -t auth.users -t auth.identities -f "$OUT/auth-$STAMP.dump"
( cd "$OUT" && sha256sum "app-$STAMP.dump" "auth-$STAMP.dump" > "SHA256-$STAMP.txt" )
echo "Cadangan: $OUT/app-$STAMP.dump dan $OUT/auth-$STAMP.dump"
