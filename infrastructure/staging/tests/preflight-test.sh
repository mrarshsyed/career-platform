#!/usr/bin/env bash
# Tests for preflight.sh: valid external synthetic secrets pass; every invalid input is
# refused before any container could start; no secret value ever appears in the output.
# Synthetic values only. Run from anywhere:  infrastructure/staging/tests/preflight-test.sh
set -uo pipefail
STAGING="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
CHECKOUT="$(cd "$STAGING/../.." && pwd -P)"
PREFLIGHT="$STAGING/preflight.sh"
WORK="$(mktemp -d "${RUNNER_TEMP:-/tmp}/preflight-test.XXXXXX")"
INSIDE="$(mktemp -d "$CHECKOUT/.preflight-test.XXXXXX")"
trap 'rm -rf "$WORK" "$INSIDE"' EXIT
passed=0; failed=0
CASE_ENV=()   # extra environment for one run_case (Compose interpolates it into env files)
rand() { python3 -c "import secrets; print(secrets.token_urlsafe($1))"; }
KEY="$(rand 64)"; PW="$(rand 32)"
SECRETS_SEEN=("$KEY" "$PW")

# make_secrets <dir> [key] [backend pw] [postgres pw]: the templates with values filled in.
make_secrets() {
  local dir="$1" key="${2-$KEY}" bpw="${3-$PW}" ppw="${4-$PW}"
  mkdir -p "$dir"
  sed -e "s|^DJANGO_SECRET_KEY=.*|DJANGO_SECRET_KEY=$key|" -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$bpw|" \
    "$STAGING/backend.env.example" > "$dir/backend.env"
  sed -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$ppw|" "$STAGING/postgres.env.example" > "$dir/postgres.env"
  chmod 600 "$dir"/*.env
}

# run_case <name> <want: pass|refuse> <expected message or ""> <secrets dir> [extra secret values...]
run_case() {
  local name="$1" want="$2" expect="$3" dir="$4"; shift 4
  local out code leaked=""
  out="$(env "${CASE_ENV[@]}" HOTOWO_STAGING_SECRETS="$dir" "$PREFLIGHT" 2>&1)"; code=$?
  for value in "${SECRETS_SEEN[@]}" "$@"; do
    if [ -n "$value" ] && grep -qF -- "$value" <<<"$out"; then leaked=yes; fi
  done
  local ok=yes
  if [ "$want" = pass ] && [ "$code" -ne 0 ]; then ok=""; fi
  if [ "$want" = refuse ] && [ "$code" -eq 0 ]; then ok=""; fi
  if [ -n "$expect" ] && ! grep -qF -- "$expect" <<<"$out"; then ok=""; fi
  if [ -n "$leaked" ]; then ok=""; fi
  if [ -n "$ok" ]; then
    passed=$((passed + 1)); echo "PASS  $name (exit $code)"
  else
    failed=$((failed + 1)); echo "FAIL  $name (exit $code, leaked=${leaked:-no})"; sed 's/^/      /' <<<"$out"
  fi
}

# 1. Valid: external directory with synthetic secrets.
make_secrets "$WORK/valid"
run_case "valid external synthetic secrets pass" pass "preflight: OK" "$WORK/valid"
ln -s "$WORK/valid" "$WORK/valid-link"
run_case "an external symlink to an external directory passes" pass "preflight: OK" "$WORK/valid-link"

# 2. Location of the secrets directory.
run_case "unset directory is refused" refuse "HOTOWO_STAGING_SECRETS is not set" ""
run_case "relative path is refused" refuse "must be an absolute path" "relative/secrets"
run_case "missing directory is refused" refuse "does not exist" "$WORK/missing"
make_secrets "$INSIDE/secrets"
run_case "directory inside the checkout is refused" refuse "resolves inside the repository checkout" "$INSIDE/secrets"
run_case "the checkout itself is refused" refuse "resolves inside the repository checkout" "$CHECKOUT"
ln -s "$INSIDE/secrets" "$WORK/link-into-checkout"
run_case "symlink resolving into the checkout is refused" refuse "resolves inside the repository checkout" "$WORK/link-into-checkout"
ln -s "$CHECKOUT/infrastructure/staging" "$WORK/link-to-staging-dir"
run_case "symlink to the committed staging directory is refused" refuse "resolves inside the repository checkout" "$WORK/link-to-staging-dir"
run_case "a parent of the checkout is refused" refuse "contains the repository checkout" "$(dirname "$CHECKOUT")"
make_secrets "$WORK/other-repo/secrets"; git init -q "$WORK/other-repo"
run_case "directory inside another git working tree is refused" refuse "inside a git working tree" "$WORK/other-repo/secrets"
make_secrets "$WORK/file-link"; rm "$WORK/file-link/backend.env"
cp "$WORK/valid/backend.env" "$INSIDE/backend.env"; ln -s "$INSIDE/backend.env" "$WORK/file-link/backend.env"
run_case "env file symlinked into the checkout is refused" refuse "backend.env resolves inside the repository checkout" "$WORK/file-link"

# 3. Committed placeholder and public values.
TEMPLATE_KEY="$(sed -n 's/^DJANGO_SECRET_KEY=//p' "$STAGING/backend.env.example")"
TEMPLATE_PW="$(sed -n 's/^POSTGRES_PASSWORD=//p' "$STAGING/postgres.env.example")"
TEMPLATE_BACKEND_PW="$(sed -n 's/^POSTGRES_PASSWORD=//p' "$STAGING/backend.env.example")"
DEV_KEY="$(sed -n 's/^DEV_SECRET_KEY = "\(.*\)".*/\1/p' "$CHECKOUT/backend/config/env.py")"
mkdir -p "$WORK/unedited"; cp "$STAGING/backend.env.example" "$WORK/unedited/backend.env"
cp "$STAGING/postgres.env.example" "$WORK/unedited/postgres.env"; chmod 600 "$WORK/unedited"/*.env
run_case "unedited templates are refused" refuse "is a value committed to the repository" "$WORK/unedited"
make_secrets "$WORK/key-template" "$TEMPLATE_KEY"
run_case "template Django secret key is refused" refuse "DJANGO_SECRET_KEY in backend.env is a value committed" "$WORK/key-template"
make_secrets "$WORK/key-dev" "$DEV_KEY"
run_case "development Django secret key is refused" refuse "DJANGO_SECRET_KEY in backend.env is a value committed" "$WORK/key-dev" "$DEV_KEY"
SHORT="$(rand 20)"; make_secrets "$WORK/key-short" "$SHORT"
run_case "short Django secret key is refused" refuse "shorter than 50 characters" "$WORK/key-short" "$SHORT"
make_secrets "$WORK/key-empty" ""
run_case "empty Django secret key is refused" refuse "DJANGO_SECRET_KEY is empty or missing" "$WORK/key-empty"
make_secrets "$WORK/pw-template" "$KEY" "$PW" "$TEMPLATE_PW"
run_case "template password in postgres.env is refused" refuse "POSTGRES_PASSWORD in postgres.env is a value committed" "$WORK/pw-template"
make_secrets "$WORK/pw-template-backend" "$KEY" "$TEMPLATE_BACKEND_PW" "$PW"
run_case "template password in backend.env is refused" refuse "POSTGRES_PASSWORD in backend.env is a value committed" "$WORK/pw-template-backend"
make_secrets "$WORK/pw-ci" "$KEY" "cp_ci_only" "cp_ci_only"
run_case "public CI database password is refused" refuse "is a value committed to the repository" "$WORK/pw-ci"
SHORTPW="$(rand 6)"; make_secrets "$WORK/pw-short" "$KEY" "$SHORTPW" "$SHORTPW"
run_case "short database password is refused" refuse "shorter than 16 characters" "$WORK/pw-short" "$SHORTPW"
OTHER="$(rand 32)"; make_secrets "$WORK/pw-mismatch" "$KEY" "$PW" "$OTHER"
run_case "mismatched database passwords are refused" refuse "differs between backend.env and postgres.env" "$WORK/pw-mismatch" "$OTHER"
make_secrets "$WORK/placeholder-left"; echo "EMAIL_HOST_PASSWORD=CHANGE_ME_later" >> "$WORK/placeholder-left/backend.env"
run_case "any CHANGE_ME value left is refused" refuse "still contains a CHANGE_ME placeholder value" "$WORK/placeholder-left"

# 4. Files and permissions.
make_secrets "$WORK/no-postgres"; rm "$WORK/no-postgres/postgres.env"
run_case "missing postgres.env is refused" refuse "postgres.env is missing" "$WORK/no-postgres"
make_secrets "$WORK/readable"; chmod 640 "$WORK/readable/backend.env"
run_case "group-readable backend.env is refused" refuse "readable or writable by group or others" "$WORK/readable"

# 5. Compose's own reading of the env files decides (values a narrow line reader would
#    misread). Each case is valid or invalid only as Compose resolves it.
make_secrets "$WORK/compose-syntax"
sed -i "s|^POSTGRES_PASSWORD=.*|export POSTGRES_PASSWORD=$PW|" "$WORK/compose-syntax/postgres.env"
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=\"$PW\"   # same value, quoted, with a comment|" "$WORK/compose-syntax/backend.env"
run_case "export prefix, quotes and an inline comment resolve to the same valid password" pass "preflight: OK" "$WORK/compose-syntax"
PAD="$(rand 48)"; make_secrets "$WORK/inline-comment" "$SHORT # $PAD"
run_case "a short key followed by an inline comment is refused (Compose drops the comment)" refuse "shorter than 50 characters" "$WORK/inline-comment" "$SHORT" "$PAD"
LONG_DEFAULT="$(rand 48)"; make_secrets "$WORK/interpolated" "\${HOTOWO_TEST_KEY:-$LONG_DEFAULT}"
CASE_ENV=("HOTOWO_TEST_KEY=$DEV_KEY")
run_case "a key that Compose interpolates to the development key is refused" refuse "DJANGO_SECRET_KEY in backend.env is a value committed" "$WORK/interpolated" "$DEV_KEY" "$LONG_DEFAULT"
CASE_ENV=()
SUFFIX="Zq$(rand 12 | tr -dc 'A-Za-z0-9')"; make_secrets "$WORK/unset-var" "$KEY" "$PW\$$SUFFIX" "$PW\$$SUFFIX"
run_case "a password with an unescaped \$ (unset variable) is refused without naming it" refuse "substituted an unset variable" "$WORK/unset-var" "$SUFFIX"
make_secrets "$WORK/escaped-dollar" "$KEY" "$PW\$\$$SUFFIX" "$PW\$\$$SUFFIX"
run_case "a literal \$ written as \$\$ passes" pass "preflight: OK" "$WORK/escaped-dollar" "$SUFFIX"
BROKEN="$(rand 24)"; make_secrets "$WORK/unparseable"; echo "\"$BROKEN" >> "$WORK/unparseable/backend.env"
run_case "an env file Compose cannot parse is refused without echoing the line" refuse "cannot read the env files (backend.env, line" "$WORK/unparseable" "$BROKEN"
make_secrets "$WORK/duplicate"; echo "DJANGO_SECRET_KEY=" >> "$WORK/duplicate/backend.env"
run_case "a later duplicate that empties the key is refused (Compose uses the last value)" refuse "DJANGO_SECRET_KEY is empty or missing" "$WORK/duplicate"

# 6. Through the startup wrapper, with a docker shim that logs every call and then runs
#    the real docker. Nothing beyond `docker compose config` may run when it refuses.
REAL_DOCKER="$(command -v docker)"
mkdir -p "$WORK/bin"
cat > "$WORK/bin/docker" <<SHIM
#!/usr/bin/env bash
printf '%s\n' "\$*" >> "$WORK/docker.log"
exec "$REAL_DOCKER" "\$@"
SHIM
chmod +x "$WORK/bin/docker"
containers() { "$REAL_DOCKER" ps -a -q --filter label=com.docker.compose.project=hotowo-staging | wc -l; }
# wrapper_case <name> <want exit> <secrets dir> <compose args...>; sets $out and $calls.
wrapper_case() {
  local name="$1" want="$2" dir="$3"; shift 3
  : > "$WORK/docker.log"
  out="$(PATH="$WORK/bin:$PATH" HOTOWO_STAGING_SECRETS="$dir" HOTOWO_RELEASE=preflight-test "$STAGING/compose.sh" "$@" 2>&1)"; code=$?
  calls="$(cat "$WORK/docker.log")"
  local value leaked=""
  for value in "${SECRETS_SEEN[@]}" "$SHORT" "$PAD"; do grep -qF -- "$value" <<<"$out" && leaked=yes; done
  if [ "$code" -eq "$want" ] && [ -z "$leaked" ]; then return 0; fi
  echo "      exit $code (want $want), leaked=${leaked:-no}"; sed 's/^/      /' <<<"$out"; return 1
}
check() { if "$@"; then passed=$((passed + 1)); echo "PASS  $NAME"; else failed=$((failed + 1)); echo "FAIL  $NAME"; fi; }

NAME="compose.sh: valid external synthetic secrets pass the preflight and reach docker compose"
check eval 'wrapper_case "$NAME" 0 "$WORK/valid" config --quiet && grep -q "compose -f $STAGING/compose.yaml config --quiet$" <<<"$calls"'
before="$(containers)"
NAME="compose.sh up: effective credentials that fail validation are refused before any container starts"
check eval 'wrapper_case "$NAME" 1 "$WORK/inline-comment" up -d --no-build \
  && grep -q "no container was started" <<<"$out" \
  && ! grep -qv "config --format json$" <<<"$calls" \
  && [ "$(containers)" = "$before" ]'
echo "      docker calls: $(grep -c . <<<"$calls") (all 'compose ... config --format json'); hotowo-staging containers before/after: $before/$(containers)"
NAME="compose.sh: --env-file is refused before the preflight or docker runs"
check eval 'wrapper_case "$NAME" 2 "$WORK/valid" --progress quiet --env-file "$WORK/valid/backend.env" up -d && [ -z "$calls" ]'
NAME="compose.sh: another compose file (-f) is refused before the preflight or docker runs"
check eval 'wrapper_case "$NAME" 2 "$WORK/valid" -f "$WORK/other.yaml" up -d && [ -z "$calls" ]'

# 7. The wrapper stops before Compose runs.
out="$(HOTOWO_STAGING_SECRETS="$WORK/key-template" HOTOWO_RELEASE=test "$STAGING/compose.sh" config --quiet 2>&1)"; code=$?
if [ "$code" -ne 0 ] && grep -q "no container was started" <<<"$out" && ! grep -q "services:" <<<"$out"; then
  passed=$((passed + 1)); echo "PASS  compose.sh refuses before calling docker compose (exit $code)"
else
  failed=$((failed + 1)); echo "FAIL  compose.sh did not stop (exit $code)"
fi

echo
echo "preflight tests: $passed passed, $failed failed"
[ "$failed" -eq 0 ]
