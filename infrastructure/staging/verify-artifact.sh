#!/usr/bin/env bash
# Verifies the exact frontend image that will run (docs/security/SECURITY_RELEASE_GATES.md,
# "Deployment artifact verification"): the build environment baked into the image is
# staging, and the route check passes on the image's own .next output. Prints the
# image ID so the result can be recorded next to the image that is started.
#
#   HOTOWO_RELEASE=<tag> infrastructure/staging/verify-artifact.sh
set -euo pipefail
IMAGE="hotowo-staging/frontend:${HOTOWO_RELEASE:?set HOTOWO_RELEASE}"
ID="$(docker image inspect --format '{{.Id}}' "$IMAGE")"
echo "image: $IMAGE"
echo "image id: $ID"
ENV_IN_IMAGE="$(docker image inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$IMAGE" \
  | sed -n 's/^NEXT_PUBLIC_APP_ENV=//p')"
echo "NEXT_PUBLIC_APP_ENV in image: ${ENV_IN_IMAGE:-<unset>}"
if [ "$ENV_IN_IMAGE" != "staging" ]; then
  echo "FAIL: the image was not built for staging" >&2
  exit 1
fi
# Same check as CI, run against the files inside this image (no network, read-only).
docker run --rm --network none --read-only --user node --entrypoint node \
  -e NEXT_PUBLIC_APP_ENV=staging "$ID" scripts/verify-studio-exclusion.mjs
# The studio source and preview route files must not be in the image at all.
if docker run --rm --network none --entrypoint sh "$ID" -c \
  'find / -xdev \( -name "*.studio.tsx" -o -name "*.preview.tsx" \) -not -path "/proc/*" 2>/dev/null | grep -q .'; then
  echo "FAIL: studio or preview source files are present in the image" >&2
  exit 1
fi
echo "OK: no studio or preview source files in the image"
echo "VERIFIED $ID"
