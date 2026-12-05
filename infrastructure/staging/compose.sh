#!/usr/bin/env bash
# The documented way to run Compose for the staging stack: the secrets preflight
# runs first, and a refusal stops the command before any container starts.
#
#   infrastructure/staging/compose.sh build | up -d --wait | run --rm ... | logs ...
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
"$here/preflight.sh" >&2
exec docker compose -f "$here/compose.yaml" "$@"
