# Shared helpers for the staging scripts (sourced, not executed). They never print
# the value of a secret: only variable names, file names and paths.

STAGING_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
CHECKOUT="$(cd "$STAGING_DIR/../.." && pwd -P)"
COMPOSE=(docker compose -f "$STAGING_DIR/compose.yaml")
APP_WRITERS=(frontend backend worker beat)

die() { echo "$(basename "$0"): ERROR: $*" >&2; exit 1; }

# is_within <resolved path> <resolved root>: true if path is root or below it.
is_within() { case "$1/" in "$2"/*) return 0 ;; esac; return 1; }

# external_location <description> <path>: prints the resolved path, or a reason on
# stderr and returns 1. The path must be absolute, exist, and resolve (after every
# symlink) outside this checkout and outside any git working tree, and must not
# contain the checkout.
external_location() {
  local what="$1" raw="$2" resolved top
  if [ -z "$raw" ]; then echo "$what is not set" >&2; return 1; fi
  case "$raw" in /*) ;; *) echo "$what must be an absolute path" >&2; return 1 ;; esac
  if ! resolved="$(realpath -e -- "$raw" 2>/dev/null)"; then
    echo "$what does not exist: $raw" >&2; return 1
  fi
  if is_within "$resolved" "$CHECKOUT"; then
    echo "$what resolves inside the repository checkout ($raw -> $resolved)" >&2; return 1
  fi
  if is_within "$CHECKOUT" "$resolved"; then
    echo "$what contains the repository checkout ($resolved)" >&2; return 1
  fi
  local probe="$resolved"; [ -d "$probe" ] || probe="$(dirname "$resolved")"
  if command -v git >/dev/null 2>&1 \
    && top="$(git -C "$probe" rev-parse --show-toplevel 2>/dev/null)" && [ -n "$top" ]; then
    echo "$what is inside a git working tree ($top)" >&2; return 1
  fi
  printf '%s\n' "$resolved"
}

# env_value <file> <KEY>: the last KEY=value in a Compose env file, quotes removed.
# The value is returned on stdout for comparison only; callers must never print it.
env_value() {
  local value
  value="$(awk -v k="$2" 'index($0, k "=") == 1 { v = substr($0, length(k) + 2) } END { print v }' "$1")"
  value="${value%$'\r'}"
  case "$value" in
    \"*\") value="${value#\"}"; value="${value%\"}" ;;
    \'*\') value="${value#\'}"; value="${value%\'}" ;;
  esac
  printf '%s' "$value"
}

# writers_running: names of application writer services that are running.
writers_running() {
  local svc running=()
  for svc in "${APP_WRITERS[@]}"; do
    if [ -n "$("${COMPOSE[@]}" ps --status running -q "$svc" 2>/dev/null)" ]; then running+=("$svc"); fi
  done
  echo "${running[*]}"
}

# pgsql <app|postgres>: runs the SQL on stdin with psql inside the postgres container,
# against the application database ("app") or the maintenance database ("postgres").
# ON_ERROR_STOP makes any SQL error fatal. The SQL can use :"db"/:'db' and
# :"dbuser" for the configured database and user, so no value is spliced into SQL.
pgsql() {
  "${COMPOSE[@]}" exec -T postgres sh -c '
    if [ "$0" = app ]; then target="$POSTGRES_DB"; else target=postgres; fi
    exec psql -X -q -t -A -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$target" \
      -v db="$POSTGRES_DB" -v dbuser="$POSTGRES_USER"' "$1"
}
