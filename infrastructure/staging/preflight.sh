#!/usr/bin/env bash
# Fail-closed check of the staging secrets before any container starts
# (docs/infrastructure/STAGING.md, "Secrets"). Run by compose.sh before every
# Compose command, and by CI. Prints variable and file names only, never values.
#
# The credential checks run on the environment Docker Compose itself resolves
# (`docker compose config` on the same compose.yaml, with the caller's environment),
# so they see exactly the values the backend, worker, beat and postgres containers
# will receive, whatever env-file syntax produced them.
#
#   HOTOWO_STAGING_SECRETS=/srv/hotowo-staging/secrets infrastructure/staging/preflight.sh
set -uo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

failures=0
fail() { echo "preflight: FAIL: $*" >&2; failures=$((failures + 1)); }
refuse() { echo "preflight: refused ($failures problem(s)); no container was started" >&2; exit 1; }

# 1. Location, type and permissions of the secrets directory and its files.
if ! dir="$(external_location HOTOWO_STAGING_SECRETS "${HOTOWO_STAGING_SECRETS:-}" 2>&1)"; then
  fail "$dir"; refuse
fi
[ -d "$dir" ] || { fail "HOTOWO_STAGING_SECRETS is not a directory"; refuse; }
for name in backend.env postgres.env; do
  path="$dir/$name"
  if [ ! -e "$path" ]; then fail "$name is missing from the secrets directory"; continue; fi
  if ! resolved="$(external_location "$name" "$path" 2>&1)"; then fail "$resolved"; continue; fi
  if [ ! -f "$resolved" ]; then fail "$name is not a regular file"; continue; fi
  mode="$(stat -c '%a' "$resolved")"
  if (( 8#$mode & 8#077 )); then fail "$name is readable or writable by group or others (mode $mode; use 600)"; fi
done
[ "$failures" -eq 0 ] || refuse

# 2. The values Compose will pass to the containers.
work="$(mktemp -d)"   # private (700): Compose's error output may quote env-file content
trap 'rm -rf "$work"' EXIT
# resolve <secrets dir>: Compose's resolved project model as JSON on stdout. Compose's
# stderr goes to a private file and is never shown, because its parse errors and
# unset-variable warnings can quote parts of a secret.
resolve() {
  HOTOWO_STAGING_SECRETS="$1" HOTOWO_RELEASE="${HOTOWO_RELEASE:-preflight}" \
    "${COMPOSE[@]}" config --format json 2> "$work/compose.err"
}
mkdir -m 700 "$work/templates"
cp "$STAGING_DIR/backend.env.example" "$work/templates/backend.env"
cp "$STAGING_DIR/postgres.env.example" "$work/templates/postgres.env"
resolve "$work/templates" > "$work/templates.json" || die "Compose cannot resolve the committed templates"

resolve "$dir" | python3 -I "$STAGING_DIR/preflight_env.py" "$work/templates.json" "$CHECKOUT/backend/config/env.py" > "$work/result"
status=("${PIPESTATUS[@]}")
if [ "${status[0]}" -ne 0 ]; then
  where="$(sed -n 's#.*failed to read .*/\([^/:]*\): line \([0-9]*\):.*#\1, line \2#p' "$work/compose.err" | head -n 1)"
  fail "Docker Compose cannot read the env files${where:+ ($where)}; its message is withheld because it may quote a secret value"
  refuse
fi
if grep -q 'variable is not set' "$work/compose.err"; then
  fail "Compose substituted an unset variable while reading the env files (name withheld; it may be part of a secret value). Write a literal \$ as \$\$"
fi
while IFS= read -r line; do
  case "$line" in FAIL:\ *) fail "${line#FAIL: }" ;; esac
done < "$work/result"
if [ "${status[1]}" -ne 0 ] && [ "$failures" -eq 0 ]; then fail "the credential check did not complete"; fi
[ "$failures" -eq 0 ] || refuse

echo "preflight: OK: secrets directory outside the checkout; the Django secret key and database credentials Compose resolves are set, consistent and not committed values"
