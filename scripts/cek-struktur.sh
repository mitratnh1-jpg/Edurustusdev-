#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?Isi DATABASE_URL (connection string database cloud yang mau diperiksa, jangan disimpan di repo)}"
: "${LOKAL_URL:?Isi LOKAL_URL (server PostgreSQL lokal kosong, contoh: postgresql://postgres@localhost/postgres)}"
cd "$(dirname "$0")/.."
case "$LOKAL_URL" in *@localhost[:/]*|*@127.0.0.1[:/]*|*host=/*|*@localhost) ;; *) echo "LOKAL_URL harus menunjuk ke localhost."; exit 1;; esac
[ "$LOKAL_URL" != "$DATABASE_URL" ] || { echo "LOKAL_URL dan DATABASE_URL tidak boleh sama."; exit 1; }
DB="cek_struktur_$$"; T="$(mktemp -d)"
psql "$LOKAL_URL" -qX -v ON_ERROR_STOP=1 -c "create database $DB"
trap 'psql "$LOKAL_URL" -qX -c "drop database if exists $DB" > /dev/null; rm -rf "$T"' EXIT
muat() { { echo "\\connect $DB"; echo "\\set ON_ERROR_STOP 1"; cat; } | psql "$LOKAL_URL" -qX -v ON_ERROR_STOP=1 > "$T/log" 2>&1 || { tail -5 "$T/log"; exit 1; }; }
{ echo "do \$\$ begin if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if; end \$\$;"; cat supabase/tests/stub_auth.sql; } | muat
for f in supabase/migrations/*.sql; do muat < "$f"; done
{ echo "\\connect $DB"; cat supabase/audit/sidik_struktur.sql; } | psql "$LOKAL_URL" -qXAt > "$T/repo"
PGOPTIONS='-c default_transaction_read_only=on' psql "$DATABASE_URL" -qXAt -v ON_ERROR_STOP=1 -f supabase/audit/sidik_struktur.sql > "$T/cloud"
grep -v '^You are now' "$T/repo" > "$T/repo2" || true
if diff "$T/repo2" "$T/cloud" > "$T/beda"; then echo "SAMA: struktur database cloud cocok dengan migrasi di repo ($(wc -l < "$T/cloud") objek)."; exit 0; fi
echo "BERBEDA. '<' ada di repo, '>' ada di database cloud (jenis, skema, objek, sidik):"
grep '^[<>]' "$T/beda"
exit 1
