#!/usr/bin/env bash
# Rollback drill across a database migration, on DISPOSABLE data only
# (docs/infrastructure/STAGING.md, "Rollback across a migration"). Never run it
# against a database whose contents matter: it drops and restores the database.
#
# Precondition: the stack is up at release A ($HOTOWO_RELEASE) and has passed
# smoke-test.sh. The drill builds a throwaway revision B from image A plus one extra
# migration that adds a table and a column (a real schema difference), migrates to B,
# writes data with B, then rolls back to A with backup-db.sh / restore-db.sh, exactly
# as the runbook describes, and checks:
#   * restoring over the non-empty database is refused and changes nothing;
#   * after the restore B's table, column and migration record are absent;
#   * every table's rows equal the pre-migration fingerprint (original data intact,
#     B's writes gone);
#   * release A reports no unapplied migrations, starts, and passes smoke-test.sh.
#
#   HOTOWO_STAGING_SECRETS=... HOTOWO_STAGING_BACKUPS=... HOTOWO_RELEASE=<A> \
#     infrastructure/staging/rollback-drill.sh
set -euo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
"$STAGING_DIR/preflight.sh"

A="${HOTOWO_RELEASE:?set HOTOWO_RELEASE to the running release (A)}"
B="$A-drill-b"
run="$(date -u +%Y%m%dT%H%M%SZ)"
fails=0
step() { echo; echo "== $(date -u +%H:%M:%SZ) $*"; }
pass() { echo "PASS  $1"; }
fail() { echo "FAIL  $1"; fails=$((fails + 1)); }
expect() { if [ "$2" = "$3" ]; then pass "$1 ($3)"; else fail "$1 (want $2, got $3)"; fi; }
at() { HOTOWO_RELEASE="$1" "${COMPOSE[@]}" --progress quiet "${@:2}"; }   # at <release> <compose args...>
q() { pgsql app | tr -d '[:space:]'; }                    # single-value query from stdin
build_dir=""
build_dir_log="$(mktemp "${RUNNER_TEMP:-/tmp}/hotowo-drill-log.XXXXXX")"
cleanup() {
  rm -f "$build_dir_log"
  [ -z "$build_dir" ] || rm -rf "$build_dir"
  docker image rm "hotowo-staging/backend:$B" "hotowo-staging/frontend:$B" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# Row fingerprint of every table in the public schema: "<table> <rows> <md5 of rows>".
fingerprint() {
  pgsql app <<'SQL'
SELECT format('SELECT %L || '' '' || count(*) || '' '' || coalesce(md5(string_agg(t::text, ''|'' ORDER BY t::text)), ''-'') FROM public.%I t',
              table_name, table_name)
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name \gexec
SQL
}
newer_schema_state() { # "<table exists> <column exists> <migration recorded>"
  pgsql app <<'SQL' | tr '\n' ' ' | sed 's/ $//'
SELECT to_regclass('public.drill_newer_schema') IS NOT NULL;
SELECT count(*) > 0 FROM information_schema.columns
 WHERE table_schema = 'public' AND table_name = 'tenancy_organization' AND column_name = 'drill_newer_column';
SELECT count(*) > 0 FROM django_migrations WHERE app = 'tenancy' AND name = '9999_rollback_drill';
SQL
}

step "1. Release A is running; seed disposable synthetic data"
[ -n "$(at "$A" ps --status running -q backend)" ] || die "start the stack at release $A first"
for n in 1 2; do
  at "$A" exec -T backend python manage.py provision_organization --name "Drill A Org $n" \
    --slug "drill-a-$n-$run" --owner-email "owner+drill-a-$n-$run@example.test" --owner-name "Drill Owner $n" >/dev/null
done
expect "release A wrote its synthetic organisations" 2 "$(q <<SQL
SELECT count(*) FROM tenancy_organization WHERE slug LIKE 'drill-a-%-$run';
SQL
)"
expect "no newer schema before the migration (table column migration)" "f f f" "$(newer_schema_state)"
if "$STAGING_DIR/backup-db.sh" "refused-$run" > "$build_dir_log" 2>&1; then
  fail "backup-db.sh ran while the writers were running"
else
  pass "backup-db.sh refuses while writers run: $(grep -o 'stop the application writers first.*' "$build_dir_log")"
fi

step "2. Stop the application writers and take the pre-migration dump"
at "$A" stop "${APP_WRITERS[@]}"
before="$(fingerprint)"
echo "fingerprint: $(echo "$before" | wc -l) tables, sha256 $(echo "$before" | sha256sum | cut -d' ' -f1)"
dump_report="$("$STAGING_DIR/backup-db.sh" "drill-pre-$B-$run")"
echo "$dump_report"
dump="$(echo "$dump_report" | sed -n 's/^dump: //p')"
[ -s "$dump" ] || die "no dump was written"

step "3. Build revision B = release A + migration tenancy/9999_rollback_drill (outside the checkout)"
build_dir="$(mktemp -d "${RUNNER_TEMP:-/tmp}/hotowo-drill-b.XXXXXX")"
# Depend on release A's latest tenancy migration, read from image A itself, so the
# drill migration stays the single leaf as real migrations are added.
leaf="$(docker run --rm --no-healthcheck --entrypoint python "hotowo-staging/backend:$A" -c \
  "import os; print(max(f[:-3] for f in os.listdir('apps/tenancy/migrations') if f[:4].isdigit() and f.endswith('.py')))")"
[ -n "$leaf" ] || die "could not read the latest tenancy migration from release A"
echo "revision B migration depends on tenancy/$leaf"
cat > "$build_dir/9999_rollback_drill.py" <<'PY'
# Throwaway migration used only by infrastructure/staging/rollback-drill.sh.
from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("tenancy", "LEAF")]

    operations = [
        migrations.RunSQL(
            "CREATE TABLE drill_newer_schema (id bigserial PRIMARY KEY, note text NOT NULL);"
            " ALTER TABLE tenancy_organization ADD COLUMN drill_newer_column text NOT NULL DEFAULT 'added by B';",
            "DROP TABLE drill_newer_schema; ALTER TABLE tenancy_organization DROP COLUMN drill_newer_column;",
        )
    ]
PY
sed -i "s/\"LEAF\"/\"$leaf\"/" "$build_dir/9999_rollback_drill.py"
cat > "$build_dir/Dockerfile" <<DOCKERFILE
FROM hotowo-staging/backend:$A
COPY --chown=root:root 9999_rollback_drill.py /app/apps/tenancy/migrations/9999_rollback_drill.py
DOCKERFILE
docker build -q -t "hotowo-staging/backend:$B" "$build_dir" >/dev/null
docker tag "hotowo-staging/frontend:$A" "hotowo-staging/frontend:$B"
pass "built hotowo-staging/backend:$B"

step "4. Migrate to B, start B, smoke-test B and write data with B"
at "$B" run --rm --no-deps backend python manage.py migrate --noinput
at "$B" up -d --wait
if HOTOWO_RELEASE="$B" "$STAGING_DIR/smoke-test.sh" > "$build_dir/smoke-b.log" 2>&1; then
  pass "release B passes smoke-test.sh ($(grep -c '^PASS' "$build_dir/smoke-b.log") checks)"
else
  cat "$build_dir/smoke-b.log"; fail "release B smoke test"
fi
at "$B" exec -T backend python manage.py provision_organization --name "Drill B Org" \
  --slug "drill-b-$run" --owner-email "owner+drill-b-$run@example.test" --owner-name "Drill Owner B" >/dev/null
pgsql app <<'SQL'
INSERT INTO drill_newer_schema (note) VALUES ('row written by release B');
UPDATE tenancy_organization SET drill_newer_column = 'changed by B', name = name || ' (renamed by B)'
 WHERE slug LIKE 'drill-a-%';
SQL

step "5. The newer schema and B's writes are present"
expect "newer schema present (table column migration)" "t t t" "$(newer_schema_state)"
expect "rows in drill_newer_schema" 1 "$(q <<'SQL'
SELECT count(*) FROM drill_newer_schema;
SQL
)"
expect "organisation written by B" 1 "$(q <<SQL
SELECT count(*) FROM tenancy_organization WHERE slug = 'drill-b-$run';
SQL
)"

step "6. Restores are refused while writers run or over the non-empty database"
if HOTOWO_RELEASE="$B" "$STAGING_DIR/restore-db.sh" "$dump" > "$build_dir_log" 2>&1; then
  fail "restore-db.sh ran while the writers were running"
else
  pass "restore-db.sh refuses while writers run: $(grep -o 'stop the application writers first.*' "$build_dir_log")"
fi
expect "the refused restore-db.sh left the newer schema in place" "t t t" "$(newer_schema_state)"
at "$B" stop "${APP_WRITERS[@]}"
expect "no application writer running" "" "$(writers_running)"
echo "SELECT pg_sleep(8);" | pgsql app > /dev/null &
holder=$!
sleep 3
if HOTOWO_RELEASE="$B" "$STAGING_DIR/restore-db.sh" "$dump" > "$build_dir_log" 2>&1; then
  fail "restore-db.sh ran while another session was connected"
else
  pass "restore-db.sh refuses while another session is connected: $(grep -o '[0-9]* other session.*' "$build_dir_log")"
fi
wait "$holder"
expect "the refused restore-db.sh left the newer schema in place" "t t t" "$(newer_schema_state)"
at_b="$(fingerprint)"
if at "$B" exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --exit-on-error --single-transaction' < "$dump" > "$build_dir/negative.log" 2>&1; then
  fail "pg_restore into the non-empty database succeeded"
else
  pass "pg_restore into the non-empty database refused: $(grep -m1 -o 'ERROR: .*' "$build_dir/negative.log" | cut -c1-90)"
fi
if [ "$(fingerprint)" = "$at_b" ]; then pass "the refused restore left every table unchanged"; else fail "the refused restore changed data"; fi

step "7. Roll back: restore-db.sh (empty database, single transaction, errors fatal)"
HOTOWO_RELEASE="$B" "$STAGING_DIR/restore-db.sh" "$dump"

step "8. The newer schema is absent and the original data is intact"
expect "newer schema absent (table column migration)" "f f f" "$(newer_schema_state)"
expect "organisation written by B absent" 0 "$(q <<SQL
SELECT count(*) FROM tenancy_organization WHERE slug = 'drill-b-$run';
SQL
)"
expect "release A organisations keep their original names" 2 "$(q <<SQL
SELECT count(*) FROM tenancy_organization WHERE slug LIKE 'drill-a-%-$run' AND name NOT LIKE '%renamed by B%';
SQL
)"
after="$(fingerprint)"
if [ "$after" = "$before" ]; then
  pass "every table equals the pre-migration fingerprint ($(echo "$after" | wc -l) tables)"
else
  fail "data differs from the pre-migration fingerprint"; diff <(echo "$before") <(echo "$after") || true
fi

step "9. Start the previous release A and smoke-test it"
if at "$A" run --rm --no-deps backend python manage.py migrate --check > "$build_dir/check.log" 2>&1; then
  pass "release A: migrate --check reports no unapplied migrations"
else
  cat "$build_dir/check.log"; fail "release A: migrate --check"
fi
at "$A" up -d --wait
expect "backend runs release A" "hotowo-staging/backend:$A" "$(docker inspect --format '{{.Config.Image}}' "$(at "$A" ps -q backend)")"
expect "release A reads the restored organisations" 2 "$(at "$A" exec -T backend python manage.py shell --no-imports -c \
  "from apps.tenancy.models import Organization as O; print(O.objects.filter(slug__startswith='drill-a-', slug__endswith='-$run').count())" 2>/dev/null | tail -n 1)"
if "$STAGING_DIR/smoke-test.sh" > "$build_dir/smoke-a.log" 2>&1; then
  pass "release A passes smoke-test.sh after the rollback ($(grep -c '^PASS' "$build_dir/smoke-a.log") checks)"
else
  cat "$build_dir/smoke-a.log"; fail "release A smoke test after the rollback"
fi

echo
if [ "$fails" -eq 0 ]; then echo "ROLLBACK DRILL PASSED"; else echo "ROLLBACK DRILL FAILED: $fails check(s)"; fi
exit "$fails"
