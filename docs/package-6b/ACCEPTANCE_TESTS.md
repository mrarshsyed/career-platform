# Package 6B acceptance tests

Backend (`apps/catalogue/tests/`), synthetic records only.

| # | Test |
|---|---|
| C1 | Authorized admin creates, edits, approves and retires occupations and skills; each audited with actor, entry ID and states |
| C2 | Stable ID: renaming keeps the ID, links and history; old name is released, new name resolves |
| C3 | Duplicate names: same normalized name (case, spacing, Unicode width) refused `409 duplicate_name`; alias colliding with another entry's name or alias refused; self-duplicate alias `400`; same term allowed across kinds; retired entry's terms reusable |
| C4 | Concurrent creation of the same name: exactly one succeeds (database constraint) |
| L1 | Links: create with or without basis; approval refused without basis and when an end is not approved; approved basis cannot be cleared; duplicate open link refused; links to retired entries refused; retiring an entry retires its open links |
| R1 | Read interface returns only approved entries and approved links with approved ends; draft and retired never appear; term resolution |
| R2 | Link picker (review fix, PR #17): with 500 newer approved skills, or 500 newer retired skills, an older active skill is found by name and by alias with `status=draft,approved`, then linked and the link approved; truncation reported; parameter validation |
| P1 | Unauthenticated `401`; candidate, employer member and admin without the grant `403`; refused writes audited, reads not |
| P2 | Missing MFA `403 mfa_required` |
| P3 | Grant removal takes effect in an open session; a write racing the removal is refused under the account lock |
| P4 | Existing admins (including `verify_employers` holders) have no catalogue access; migration grants nothing; grant command accepts `manage_catalogue` |
| A1 | Audit metadata holds only catalogue keys; no organization or target user; candidate-entered titles and skills unchanged after catalogue operations |
| G1 | Production career-path gate unchanged (existing Package 4 tests) |

Frontend: component tests for the master-data screen (no-permission notice, create, approve, link basis) and the link picker (server-side query, search by name or alias, truncation notice, load error with retry, no match). Full-stack browser flow (`e2e-fullstack/catalogue.spec.ts`): admin without grant sees the notice; operator grants `manage_catalogue`; admin creates an occupation and a skill, finds the skill by alias in the picker, links them with a basis, approves all three; axe check.
