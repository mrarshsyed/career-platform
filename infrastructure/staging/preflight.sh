#!/usr/bin/env bash
# Fail-closed check of the staging secrets before any container starts
# (docs/infrastructure/STAGING.md, "Secrets"). Run by compose.sh before every
# Compose command, and by CI. Prints variable and file names only, never values.
#
#   HOTOWO_STAGING_SECRETS=/srv/hotowo-staging/secrets infrastructure/staging/preflight.sh
set -uo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

failures=0
fail() { echo "preflight: FAIL: $*" >&2; failures=$((failures + 1)); }
MIN_SECRET_KEY=50
MIN_DB_PASSWORD=16
# Passwords committed to this repository for throwaway CI and local databases.
PUBLIC_DB_PASSWORDS=(cp_ci_only cp_e2e_only cp_dev_local_only)
DEV_SECRET_KEY="$(sed -n 's/^DEV_SECRET_KEY = "\(.*\)".*/\1/p' "$CHECKOUT/backend/config/env.py")"
TEMPLATE_SECRET_KEY="$(env_value "$STAGING_DIR/backend.env.example" DJANGO_SECRET_KEY)"
TEMPLATE_DB_PASSWORDS=(
  "$(env_value "$STAGING_DIR/backend.env.example" POSTGRES_PASSWORD)"
  "$(env_value "$STAGING_DIR/postgres.env.example" POSTGRES_PASSWORD)"
)
[ -n "$DEV_SECRET_KEY" ] && [ -n "$TEMPLATE_SECRET_KEY" ] || die "cannot read the known placeholder values"

if ! dir="$(external_location HOTOWO_STAGING_SECRETS "${HOTOWO_STAGING_SECRETS:-}" 2>&1)"; then
  fail "$dir"
  echo "preflight: refused ($failures problem(s)); no container was started" >&2
  exit 1
fi
[ -d "$dir" ] || { fail "HOTOWO_STAGING_SECRETS is not a directory"; exit 1; }

declare -A FILE
for name in backend.env postgres.env; do
  path="$dir/$name"
  if [ ! -e "$path" ]; then fail "$name is missing from the secrets directory"; continue; fi
  if ! resolved="$(external_location "$name" "$path" 2>&1)"; then fail "$resolved"; continue; fi
  if [ ! -f "$resolved" ]; then fail "$name is not a regular file"; continue; fi
  mode="$(stat -c '%a' "$resolved")"
  if (( 8#$mode & 8#077 )); then fail "$name is readable or writable by group or others (mode $mode; use 600)"; fi
  if grep -v '^[[:space:]]*#' "$resolved" | grep -q 'CHANGE_ME'; then
    fail "$name still contains a CHANGE_ME placeholder value"
  fi
  FILE[$name]="$resolved"
done

if [ -n "${FILE[backend.env]:-}" ]; then
  key="$(env_value "${FILE[backend.env]}" DJANGO_SECRET_KEY)"
  if [ -z "$key" ]; then
    fail "DJANGO_SECRET_KEY is empty or missing in backend.env"
  elif [ "$key" = "$TEMPLATE_SECRET_KEY" ] || [ "$key" = "$DEV_SECRET_KEY" ]; then
    fail "DJANGO_SECRET_KEY in backend.env is a value committed to the repository"
  elif [ "${#key}" -lt "$MIN_SECRET_KEY" ]; then
    fail "DJANGO_SECRET_KEY in backend.env is shorter than $MIN_SECRET_KEY characters"
  fi
  unset key
fi

check_db_password() { # <file name> <value>
  local name="$1" value="$2" known
  if [ -z "$value" ]; then fail "POSTGRES_PASSWORD is empty or missing in $name"; return; fi
  for known in "${TEMPLATE_DB_PASSWORDS[@]}" "${PUBLIC_DB_PASSWORDS[@]}"; do
    if [ "$value" = "$known" ]; then fail "POSTGRES_PASSWORD in $name is a value committed to the repository"; return; fi
  done
  if [ "${#value}" -lt "$MIN_DB_PASSWORD" ]; then
    fail "POSTGRES_PASSWORD in $name is shorter than $MIN_DB_PASSWORD characters"
  fi
}
if [ -n "${FILE[backend.env]:-}" ] && [ -n "${FILE[postgres.env]:-}" ]; then
  backend_pw="$(env_value "${FILE[backend.env]}" POSTGRES_PASSWORD)"
  postgres_pw="$(env_value "${FILE[postgres.env]}" POSTGRES_PASSWORD)"
  check_db_password backend.env "$backend_pw"
  check_db_password postgres.env "$postgres_pw"
  if [ "$backend_pw" != "$postgres_pw" ]; then fail "POSTGRES_PASSWORD differs between backend.env and postgres.env"; fi
  for var in POSTGRES_DB POSTGRES_USER; do
    if [ "$(env_value "${FILE[backend.env]}" $var)" != "$(env_value "${FILE[postgres.env]}" $var)" ]; then
      fail "$var differs between backend.env and postgres.env"
    fi
  done
  unset backend_pw postgres_pw
fi

if [ "$failures" -gt 0 ]; then
  echo "preflight: refused ($failures problem(s)); no container was started" >&2
  exit 1
fi
echo "preflight: OK: secrets directory outside the checkout; Django secret key and database passwords are set and not committed values"
