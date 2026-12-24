#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case "${PGHOST:-}" in ''|localhost|127.0.0.1|/*) ;; *) echo "Uji SQL hanya boleh memakai database lokal."; exit 1;; esac
if [ -n "${PGSERVICE:-}${PGHOSTADDR:-}${DATABASE_URL:-}" ]; then echo "Kosongkan PGSERVICE, PGHOSTADDR, dan DATABASE_URL dulu."; exit 1; fi
DASAR="uji_dasar_$$"; LAMA="uji_lama_$$"; SALIN="uji_salin_$$"; CATAT="$(mktemp -d)"
bersih() { dropdb --if-exists "$SALIN" > /dev/null 2>&1 || true; dropdb --if-exists "$LAMA" > /dev/null 2>&1 || true; dropdb --if-exists "$DASAR" > /dev/null 2>&1 || true; rm -rf "$CATAT"; }
trap bersih EXIT
createdb "$DASAR"
psql -qX -d "$DASAR" -v ON_ERROR_STOP=1 -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if; end \$\$;"
psql -qX -d "$DASAR" -v ON_ERROR_STOP=1 -f supabase/tests/stub_auth.sql > /dev/null
psql -qX -d "$DASAR" -v ON_ERROR_STOP=1 -c "grant usage on schema auth, public to service_role; grant execute on all functions in schema auth to service_role;"
for f in supabase/migrations/*.sql; do
  [ "$(basename "$f")" = 20270101000004_hadir_tanpa_tautan_publik.sql ] && createdb -T "$DASAR" "$LAMA"
  psql -qX -d "$DASAR" -v ON_ERROR_STOP=1 -f "$f" > "$CATAT/m" 2>&1 || { echo "GAGAL migrasi $(basename "$f")"; tail -5 "$CATAT/m"; exit 1; }
done
echo "PASS semua migrasi terpasang di database kosong"
gagal=0
for f in supabase/tests/*.sql; do
  n="$(basename "$f" .sql)"
  [ "$n" = stub_auth ] && continue
  dropdb --if-exists "$SALIN" 2> /dev/null; sumber="$DASAR"; [ "$n" = hadir_tanpa_tautan_publik ] && sumber="$LAMA"
  createdb -T "$sumber" "$SALIN"
  if psql -qX -d "$SALIN" -v ON_ERROR_STOP=1 -f "$f" > "$CATAT/u" 2>&1 && ! grep -qE 'ADA MASALAH|GAGAL' "$CATAT/u"; then echo "PASS $n"; else gagal=$((gagal + 1)); echo "FAIL $n"; grep -E 'ERROR|ADA MASALAH|GAGAL' "$CATAT/u" | head -5; fi
done
[ "$gagal" = 0 ] && echo "Semua lulus" || { echo "$gagal gagal"; exit 1; }
