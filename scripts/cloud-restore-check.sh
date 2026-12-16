#!/usr/bin/env bash
set -euo pipefail
: "${STAGING_URL:?Isi STAGING_URL (database cloud staging kosong, BUKAN produksi)}"
APP="${1:?Berkas app-*.dump}"
AUTH="${2:-}"
case "$STAGING_URL" in *"${PROD_REF:-__tidak_ada__}"*) echo "STAGING_URL menunjuk ke produksi. Dibatalkan."; exit 1;; esac
if [ -n "$AUTH" ]; then pg_restore --no-owner --no-privileges --data-only --disable-triggers -d "$STAGING_URL" "$AUTH"; fi
pg_restore --no-owner --clean --if-exists -d "$STAGING_URL" "$APP"
psql "$STAGING_URL" -v ON_ERROR_STOP=1 -f "$(dirname "$0")/../supabase/tests/restore_check.sql"
