#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case "${PGHOST:-}" in ''|localhost|127.0.0.1|/*) ;; *) echo "Uji pulih hanya boleh memakai database lokal."; exit 1;; esac
if [ -n "${PGSERVICE:-}${PGHOSTADDR:-}${DATABASE_URL:-}${STAGING_URL:-}" ]; then echo "Kosongkan PGSERVICE, PGHOSTADDR, DATABASE_URL, dan STAGING_URL dulu."; exit 1; fi
A="uji_asal_$$"; B="uji_pulih_$$"; R="uji_layanan_$$"; T="$(mktemp -d)"; S="$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')"
q() { psql -qXAt -v ON_ERROR_STOP=1 "$@"; }
bersih() { dropdb --if-exists "$A" > /dev/null 2>&1 || true; dropdb --if-exists "$B" > /dev/null 2>&1 || true; q -d postgres -c "drop role if exists $R" > /dev/null 2>&1 || true; rm -rf "$T"; }
trap bersih EXIT
q -d postgres -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if; end \$\$; create role $R login createdb bypassrls password '$S'"
createdb "$A"; createdb "$B"
for d in "$A" "$B"; do
  q -d "$d" -f supabase/tests/stub_auth.sql > /dev/null
  q -d "$d" -c "create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users (id) on delete cascade); grant usage on schema auth to $R, service_role; grant select, insert, update, delete, references, trigger on auth.users, auth.identities to $R; grant execute on all functions in schema auth to $R, service_role; grant usage, create on schema extensions to $R"
done
for f in supabase/migrations/*.sql; do q -d "$A" -f "$f" > /dev/null 2>&1; done
q -d "$A" -c "update edu.meta set v = 0 where k = 'trial_on'; insert into auth.users (id, email) select gen_random_uuid(), 'guru' || g || '@contoh.invalid' from generate_series(1, 5) g; insert into public.classes (id, user_id, nama_kelas, mapel) select gen_random_uuid(), id, 'VII A', 'IPA' from auth.users; insert into public.students (user_id, class_id, nama) select c.user_id, c.id, 'Murid ' || g from public.classes c cross join generate_series(1, 20) g"
q -d "$B" -c "alter schema public owner to $R; grant create on database \"$B\" to $R"
H="${PGHOST:-localhost}"; P="${PGPORT:-5432}"
DATABASE_URL="host=$H port=$P dbname=$A user=${PGUSER:-postgres}" bash scripts/cloud-backup.sh "$T" > /dev/null
if PGPASSWORD="$S" STAGING_URL="host=$H port=$P dbname=$B user=$R" bash scripts/cloud-restore-check.sh "$T"/app-*.dump "$T"/auth-*.dump > "$T/log" 2>&1; then echo "PASS pulih memakai pengguna biasa, bukan superuser"; else echo "FAIL skrip pulih"; grep -iE 'error|MASALAH' "$T/log" | head -5; exit 1; fi
gagal=0
isi="select n.nspname, c.relname, md5(coalesce(query_to_xml(format('select * from %I.%I t order by t::text', n.nspname, c.relname), true, true, '')::text, '')) from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname in ('public', 'edu', 'sadira', 'auth') order by 1, 2"
q -d "$A" -c "$isi" > "$T/a"; q -d "$B" -c "$isi" > "$T/b"
if diff "$T/a" "$T/b" > "$T/beda"; then echo "PASS isi $(wc -l < "$T/a") tabel sama"; else echo "FAIL isi berbeda"; head -5 "$T/beda"; gagal=1; fi
q -d "$A" -f supabase/audit/sidik_struktur.sql > "$T/a"; q -d "$B" -f supabase/audit/sidik_struktur.sql > "$T/b"
if diff "$T/a" "$T/b" > "$T/beda"; then echo "PASS struktur dan hak $(wc -l < "$T/a") objek sama"; else echo "FAIL struktur berbeda"; head -5 "$T/beda"; gagal=1; fi
q -d "$B" -c "insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'baru@contoh.invalid')"
n="$(q -d "$B" -c "select (select count(*) from sadira.profiles where user_id = '00000000-0000-0000-0000-0000000000d1') + (select count(*) from edu.admin_events where kind = 'signup' and ref = '00000000-0000-0000-0000-0000000000d1')")"
if [ "$n" = 2 ]; then echo "PASS akun baru sesudah pulih mendapat profil dan kabar admin"; else echo "FAIL pemicu akun: $n dari 2"; gagal=1; fi
[ "$gagal" = 0 ] && echo "Semua lulus" || exit 1
