# Import Verification — Milestone 0.1

Final pre-approval check of `design-reference/` against the original Figma ZIP. Performed 2026-12-04. No source files were modified.

## Result

| Check | Result |
|---|---|
| Original ZIP accessible | ✅ `AI_Job_Portal_Design.zip`, 479,661 bytes, SHA-256 `0b8a507e33416580b8a62b75d5b8c885b27b1f6d8c1e02cd999a016786a27bd0` |
| File count (ZIP vs repo) | ✅ 166 = 166 |
| SHA-256, ZIP vs import commit `35a433f` | ✅ All 166 identical |
| SHA-256, ZIP vs branch HEAD `9a9b431` | ✅ All 166 identical (unchanged since import) |
| SHA-256, ZIP vs working tree | ✅ All 166 identical |
| Manifest digest (sorted `sha256sum` list) | `58a9b2721daa1c3e916c68591406fffbeeebe5ff1077f6d77be8e0d13e75dbc7` (per-file list: `audit-logs/design-reference.sha256`) |
| Secret scan: `detect-secrets` 1.5.0, all tracked files | ✅ No credentials. 367 findings, all in `design-reference/pnpm-lock.yaml`, all `resolution: {integrity: sha512-…}` npm package checksums (false positives) |
| Secret scan: targeted patterns (AWS, private keys, GitHub/Slack/Stripe/OpenAI/Google keys, JWTs, DB URLs with credentials, hard-coded `password`/`api_key`/`secret`/`token` assignments) | ✅ 0 hits in 183 tracked text files, 0 in the lockfile |
| Sensitive filenames (`.env*`, `*.pem`, `*.key`, `*.p12`, `id_rsa`, `credentials`, `.npmrc`) | ✅ None |
| Git history (all 3 commits, all branches) | ✅ 0 pattern hits |

Notes:
- Password, token and secret words in the source are UI labels and empty form state (e.g. `password: ''`), not values.
- Placeholder data such as `+1 (555) 123-4567` and `sarah@example.com` is fictional.
- Scope limits: pattern- and entropy-based scanning cannot prove the absence of every possible secret format. The 20 JPEG screenshots were not scanned as text; they show fictional demo data only.

## Reproducible commands

Run from the repository root on branch `milestone/0.1-figma-import-audit`. Set `ZIP` to the original archive path and use an empty scratch directory outside the repo.

```bash
ZIP=/path/to/AI_Job_Portal_Design.zip; V=$(mktemp -d); sha256sum "$ZIP"
```

```bash
unzip -q "$ZIP" -d "$V/zip" && (cd "$V/zip" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$V/zip.sha256"
```

```bash
mkdir "$V/commit" && git archive 35a433f design-reference | tar -x -C "$V/commit" && (cd "$V/commit/design-reference" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$V/commit.sha256"
```

```bash
(cd design-reference && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$V/worktree.sha256"
```

```bash
cmp "$V/zip.sha256" "$V/commit.sha256" && cmp "$V/zip.sha256" "$V/worktree.sha256" && cmp "$V/zip.sha256" docs/audit-logs/design-reference.sha256 && echo ALL IDENTICAL
```

```bash
python3 -m venv "$V/venv" && "$V/venv/bin/pip" install -q detect-secrets==1.5.0 && "$V/venv/bin/detect-secrets" scan --all-files --exclude-files 'docs/screenshots/.*' . > "$V/detect-secrets.json"
```

```bash
PAT='AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|sk_live_[0-9a-zA-Z]{20,}|xox[baprs]-[0-9A-Za-z-]{10,}|AIza[0-9A-Za-z_-]{35}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.|(postgres|mysql|mongodb(\+srv)?|redis|amqp)://[^ "'\'']*:[^ "'\'']*@|(api[_-]?key|secret[_-]?key|client[_-]?secret|access[_-]?token|auth[_-]?token|password)["'\'' ]*[:=] *["'\''][^"'\'' ]{8,}["'\'']'
```

```bash
git ls-files | grep -vE '\.jpg$' | xargs grep -nIiE "$PAT"; git log --all -p | grep -cIiE "$PAT"
```

```bash
git ls-files | grep -iE '(^|/)\.env|\.pem$|\.key$|\.p12$|\.pfx$|id_rsa|id_ed25519|credentials|\.npmrc$|secrets?\.'
```

The expected output is `ALL IDENTICAL`, no lines from the `grep` scans, and `0` from the history count.
