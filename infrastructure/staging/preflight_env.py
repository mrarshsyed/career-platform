"""Validates the credentials Docker Compose will actually pass to the staging containers.

Used only by preflight.sh. stdin: the output of `docker compose config --format json`
for the real secrets directory, i.e. Compose's own parsing of backend.env and
postgres.env (quotes, `export`, inline comments, multi-line values, duplicate keys and
`$VAR` interpolation) plus any `environment:` override in compose.yaml. argv[1]: the
same output for a copy of the committed templates. argv[2]: backend/config/env.py.

Prints one "FAIL: ..." line per problem naming the service, file and variable, never a
value. Exit status: 0 valid, 1 invalid, 2 input that is not a Compose model.
"""

import json
import re
import sys

MIN_SECRET_KEY = 50
MIN_DB_PASSWORD = 16
# Passwords committed to this repository for throwaway CI and local databases.
PUBLIC_DB_PASSWORDS = {"cp_ci_only", "cp_e2e_only", "cp_dev_local_only"}
DJANGO_SERVICES = ("backend", "worker", "beat")  # env_file: backend.env
DB_SERVICE = "postgres"  # env_file: postgres.env
SOURCE = {
    **{name: "backend.env" for name in DJANGO_SERVICES},
    DB_SERVICE: "postgres.env",
}


def environments(model):
    """service -> {name: value} exactly as the container receives it.

    `docker compose config` re-escapes a literal "$" as "$$" in its output; the
    container receives a single "$" (verified with `docker compose run`)."""
    result = {}
    for name in (*DJANGO_SERVICES, DB_SERVICE):
        env = model["services"][name].get("environment") or {}
        result[name] = {
            k: ("" if v is None else str(v).replace("$$", "$")) for k, v in env.items()
        }
    return result


def main():
    try:
        actual = environments(json.load(sys.stdin))
        with open(sys.argv[1], encoding="utf-8") as fh:
            templates = environments(json.load(fh))
    except (ValueError, KeyError, TypeError, AttributeError):
        print(
            "FAIL: Compose did not produce a project model with the expected services"
        )
        return 2
    with open(sys.argv[2], encoding="utf-8") as fh:
        match = re.search(r'^DEV_SECRET_KEY = "(.*)"', fh.read(), re.MULTILINE)
    if not match:
        print("FAIL: cannot read the development secret key from backend/config/env.py")
        return 2
    template_keys = {templates[s].get("DJANGO_SECRET_KEY", "") for s in DJANGO_SERVICES}
    committed_keys = (template_keys | {match.group(1)}) - {""}
    committed_passwords = (
        {templates[s].get("POSTGRES_PASSWORD", "") for s in SOURCE}
        | PUBLIC_DB_PASSWORDS
    ) - {""}

    failures = []

    def fail(message):
        if message not in failures:
            failures.append(message)

    for service, env in actual.items():
        for var, value in env.items():
            if "CHANGE_ME" in value:
                fail(
                    f"{SOURCE[service]} still contains a CHANGE_ME placeholder value ({var}, as Compose resolves it)"
                )

    for service in DJANGO_SERVICES:
        key = actual[service].get("DJANGO_SECRET_KEY", "")
        if not key:
            fail("DJANGO_SECRET_KEY is empty or missing in backend.env")
        elif key in committed_keys:
            fail(
                "DJANGO_SECRET_KEY in backend.env is a value committed to the repository"
            )
        elif len(key) < MIN_SECRET_KEY:
            fail(
                f"DJANGO_SECRET_KEY in backend.env is shorter than {MIN_SECRET_KEY} characters"
            )

    for service, name in SOURCE.items():
        password = actual[service].get("POSTGRES_PASSWORD", "")
        if not password:
            fail(f"POSTGRES_PASSWORD is empty or missing in {name}")
        elif password in committed_passwords:
            fail(f"POSTGRES_PASSWORD in {name} is a value committed to the repository")
        elif len(password) < MIN_DB_PASSWORD:
            fail(
                f"POSTGRES_PASSWORD in {name} is shorter than {MIN_DB_PASSWORD} characters"
            )

    if len({actual[s].get("DJANGO_SECRET_KEY", "") for s in DJANGO_SERVICES}) > 1:
        fail("DJANGO_SECRET_KEY differs between the backend, worker and beat services")

    # Every Django process and PostgreSQL must receive the same database credentials.
    for var in ("POSTGRES_PASSWORD", "POSTGRES_DB", "POSTGRES_USER"):
        if len({actual[s].get(var, "") for s in SOURCE}) > 1:
            fail(f"{var} differs between backend.env and postgres.env")
    for var in ("POSTGRES_DB", "POSTGRES_USER"):
        if any(not actual[s].get(var, "") for s in SOURCE):
            fail(f"{var} is empty or missing")

    for message in failures:
        print(f"FAIL: {message}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
