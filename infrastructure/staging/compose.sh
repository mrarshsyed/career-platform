#!/usr/bin/env bash
# The documented way to run Docker Compose for the staging stack
# (docs/infrastructure/STAGING.md): runs preflight.sh, and starts nothing if it fails.
#
# The preflight validates the environment Compose resolves from this compose.yaml and
# the caller's environment. Global options that would make Compose resolve a different
# project (another compose file, env file or project directory) are refused, so the
# checked values are the values the containers receive.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
args=("$@")
i=0
while [ "$i" -lt "${#args[@]}" ]; do
  case "${args[$i]}" in
    -f|-f?*|--file|--file=*|--env-file|--env-file=*|--project-directory|--project-directory=*)
      echo "compose.sh: ERROR: ${args[$i]%%=*} is not allowed: the preflight checks only infrastructure/staging/compose.yaml with the secrets in HOTOWO_STAGING_SECRETS" >&2
      exit 2 ;;
    --ansi|--parallel|--profile|--progress|-p|--project-name) i=$((i + 2)) ;;   # take a value
    -*) i=$((i + 1)) ;;
    *) break ;;   # the Compose subcommand: its own arguments are not global options
  esac
done
"$here/preflight.sh" >&2
exec docker compose -f "$here/compose.yaml" "$@"
