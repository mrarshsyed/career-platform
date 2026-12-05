#!/usr/bin/env bash
# Pre-migration database dump for the staging stack (docs/infrastructure/STAGING.md,
# "Rollback across a migration"). Refuses to run while any application writer is
# running, so the dump is the last state the previous revision wrote.
#
#   infrastructure/staging/compose.sh stop frontend backend worker beat
#   HOTOWO_STAGING_BACKUPS=/srv/hotowo-staging/backups infrastructure/staging/backup-db.sh pre-<release>
set -euo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
"$STAGING_DIR/preflight.sh" >&2

label="${1:?usage: backup-db.sh <label, for example pre-<release>>}"
case "$label" in *[!A-Za-z0-9._-]*) die "the label may contain only letters, digits, '.', '_' and '-'" ;; esac
backups="$(external_location HOTOWO_STAGING_BACKUPS "${HOTOWO_STAGING_BACKUPS:-}")" || die "refusing to write a dump there"
running="$(writers_running)"
[ -z "$running" ] || die "stop the application writers first (running: $running)"
[ -n "$("${COMPOSE[@]}" ps --status running -q postgres)" ] || die "postgres is not running"

dump="$backups/$label.dump"
[ ! -e "$dump" ] || die "$dump already exists; choose another label"
umask 077
"${COMPOSE[@]}" exec -T postgres sh -c 'pg_dump --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --format custom' > "$dump.partial"
# The dump must be readable by pg_restore before it is accepted.
"${COMPOSE[@]}" exec -T postgres pg_restore --list < "$dump.partial" > /dev/null
mv "$dump.partial" "$dump"
echo "dump: $dump"
echo "bytes: $(stat -c %s "$dump")"
echo "sha256: $(sha256sum "$dump" | cut -d' ' -f1)"
