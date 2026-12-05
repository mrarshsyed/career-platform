#!/usr/bin/env bash
# Restores a pre-migration dump into an EMPTY database (docs/infrastructure/STAGING.md,
# "Rollback across a migration"). Fail-closed: refuses while any application writer
# runs or any other session is connected, drops and recreates the database from
# template0, checks that it is empty, then restores in one transaction with
# --exit-on-error. Any restore error aborts the whole restore and leaves the database
# empty, so the previous revision cannot start on a partially restored schema.
#
#   infrastructure/staging/compose.sh stop frontend backend worker beat
#   infrastructure/staging/restore-db.sh /srv/hotowo-staging/backups/pre-<release>.dump
set -euo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
"$STAGING_DIR/preflight.sh" >&2

dump="$(external_location "the dump" "${1:?usage: restore-db.sh <dump file>}")" || die "refusing to restore that file"
[ -f "$dump" ] && [ -s "$dump" ] || die "the dump is not a non-empty regular file"
running="$(writers_running)"
[ -z "$running" ] || die "stop the application writers first (running: $running)"
[ -n "$("${COMPOSE[@]}" ps --status running -q postgres)" ] || die "postgres is not running"
PG=("${COMPOSE[@]}" exec -T postgres)

"${PG[@]}" pg_restore --list < "$dump" > /dev/null || die "the dump cannot be read by pg_restore"
echo "dump: $dump ($(stat -c %s "$dump") bytes, sha256 $(sha256sum "$dump" | cut -d' ' -f1))"

others="$(pgsql postgres <<'SQL' | tr -d '[:space:]'
SELECT count(*) FROM pg_stat_activity WHERE datname = :'db' AND pid <> pg_backend_pid();
SQL
)"
[ "$others" = "0" ] || die "$others other session(s) are connected to the database; stop them first"

echo "recreating the database (empty, from template0)"
pgsql postgres <<'SQL'
DROP DATABASE IF EXISTS :"db";
CREATE DATABASE :"db" OWNER :"dbuser" TEMPLATE template0;
SQL
relations="$(pgsql app <<'SQL' | tr -d '[:space:]'
SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast');
SQL
)"
[ "$relations" = "0" ] || die "the recreated database is not empty ($relations relations)"

echo "restoring (single transaction, errors are fatal)"
if ! "${PG[@]}" sh -c 'pg_restore --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --exit-on-error --single-transaction --no-password' < "$dump"; then
  die "restore FAILED and was rolled back; the database is empty. Do not start the application; fix the cause and run this script again"
fi
pgsql app <<'SQL'
SELECT 'restored: ' || count(*) || ' applied migrations, latest applied ' || max(applied)::text FROM django_migrations;
SQL
echo "restore complete; start the previous release next"
