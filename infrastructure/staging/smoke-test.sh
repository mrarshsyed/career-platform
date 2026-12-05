#!/usr/bin/env bash
# Smoke test for the private staging stack (docs/infrastructure/STAGING.md). Read-only
# against the running stack except for one synthetic invitation (example.test).
#
#   HOTOWO_STAGING_SECRETS=... HOTOWO_RELEASE=... infrastructure/staging/smoke-test.sh
set -uo pipefail
cd "$(dirname "$0")"
BASE="http://127.0.0.1:${HOTOWO_FRONTEND_PORT:-3100}"
C=(docker compose -f compose.yaml)
fails=0
pass() { echo "PASS  $1"; }
fail() { echo "FAIL  $1"; fails=$((fails + 1)); }
# status <path> [curl args...]: HTTP status code of one request (no redirects followed).
status() { local p="$1"; shift; curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$@" "$BASE$p"; }
expect() { # expect <description> <want> <got>
  if [ "$2" = "$3" ]; then pass "$1 ($3)"; else fail "$1 (want $2, got $3)"; fi
}

echo "== Stack"
for svc in postgres redis clamav smtp-sink backend worker frontend; do
  health="$("${C[@]}" ps --format '{{.Health}}' "$svc" 2>/dev/null)"
  expect "$svc is healthy" healthy "$health"
done
state="$("${C[@]}" ps --format '{{.State}}' beat 2>/dev/null)"
expect "beat is running" running "$state"
published="$(docker ps --filter label=com.docker.compose.project=hotowo-staging --format '{{.Ports}}' | grep -c -- '->' || true)"
expect "exactly one service publishes a port" 1 "$published"
binding="$("${C[@]}" port frontend 3000)"
case "$binding" in 127.0.0.1:*) pass "frontend bound to loopback only ($binding)" ;; *) fail "frontend binding is $binding" ;; esac
if curl -s --max-time 3 -o /dev/null http://127.0.0.1:8000/api/v1/health; then
  fail "Django is reachable from the host on port 8000"
else
  pass "Django is not reachable from the host"
fi
if "${C[@]}" exec -T backend python -c "import socket; socket.create_connection(('1.1.1.1', 443), timeout=3)" >/dev/null 2>&1; then
  fail "the backend can open outbound connections"
else
  pass "the backend has no outbound network route"
fi

echo "== Landing page"
expect "GET / is 200" 200 "$(status /)"
html="$(curl -s --max-time 15 "$BASE/")"
if grep -q 'data-app-environment="staging"' <<<"$html"; then pass "root <html data-app-environment> is staging"; else fail "data-app-environment is not staging"; fi
if grep -qi 'name="robots" content="noindex' <<<"$html"; then pass "landing page is noindex"; else fail "landing page is not noindex"; fi

echo "== API health"
expect "GET /api/v1/health through the frontend is 200" 200 "$(status /api/v1/health)"
body="$(curl -s --max-time 15 "$BASE/api/v1/health")"
expect "health body" '{"status":"ok"}' "$body"
expect "anonymous GET /api/v1/me is 401" 401 "$(status /api/v1/me)"

echo "== Protected routes (anonymous and with an invalid session)"
for path in /career /career/profile /employer /admin; do
  got="$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 15 "$BASE$path")"
  case "$got" in
    307\ */sign-in\?next=*) pass "anonymous $path redirects to sign-in ($got)" ;;
    *) fail "anonymous $path: $got" ;;
  esac
  # A forged cookie passes the optimistic proxy; the server boundary asks Django.
  got="$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 15 -b 'cp_session=forged-synthetic-value' "$BASE$path")"
  case "$got" in
    307\ */sign-in\?next=*) pass "forged session on $path is refused by the server boundary ($got)" ;;
    *) fail "forged session on $path: $got" ;;
  esac
done

echo "== Development-only routes are absent"
for path in /design-system /design-system/components /design-system/error-fallback /design-system/previews/career; do
  expect "$path is 404" 404 "$(status "$path")"
done
expect "unknown URL is 404" 404 "$(status /no-such-page-synthetic)"
if curl -s --max-time 15 "$BASE/no-such-page-synthetic" | grep -qi 'name="robots" content="noindex'; then pass "404 page is noindex"; else fail "404 page is not noindex"; fi

echo "== Closed registration and disabled AI"
reg="$(curl -s --max-time 15 "$BASE/api/v1/auth/registration")"
expect "registration status" '{"open":false}' "$reg"
gateway="$("${C[@]}" exec -T backend python manage.py ai_gateway status 2>&1 | tr '\n' ' ')"
echo "      ai_gateway status: $gateway"
env_ai="$("${C[@]}" exec -T backend python manage.py shell --no-imports -c "from django.conf import settings as s; print(s.AI_PROVIDER, s.AI_GATEWAY_ENABLED)" 2>/dev/null | tail -n 1)"
expect "AI provider and gateway setting" "disabled False" "$env_ai"

echo "== SMTP test sink (synthetic invitation)"
before="$("${C[@]}" exec -T smtp-sink sh -c 'ls /mail | wc -l')"
slug="smoke-$(date +%s)"
"${C[@]}" exec -T backend python manage.py provision_organization \
  --name "Synthetic Smoke Org" --slug "$slug" --owner-email "owner+$slug@example.test" --owner-name "Synthetic Owner" >/dev/null
delivered=""
for _ in $(seq 1 30); do
  after="$("${C[@]}" exec -T smtp-sink sh -c 'ls /mail | wc -l')"
  if [ "$after" -gt "$before" ]; then delivered=yes; break; fi
  sleep 2
done
if [ -n "$delivered" ]; then
  pass "invitation delivered by the worker to the SMTP sink ($before -> $after messages)"
else
  fail "no message reached the SMTP sink within 60 s"
fi

echo
if [ "$fails" -eq 0 ]; then echo "SMOKE TEST PASSED"; else echo "SMOKE TEST FAILED: $fails check(s)"; fi
exit "$fails"
