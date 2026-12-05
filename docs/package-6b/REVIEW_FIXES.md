# Package 6B review fixes (PR #17)

## Finding 1: the link picker could not reach older active skills

**Finding:** the occupation-to-skill picker loaded `GET /admin/catalogue/skills` (the 500 most recently updated skills, all statuses) and dropped retired skills in the browser. An active skill older than the newest 500 skills, or crowded out by newer retired ones, could never be selected.

**Fix:**

- `GET /admin/catalogue/<kind>` accepts `status` as a comma-separated list (`draft,approved`), `order=name` and `limit` (1–500). Status, search and ordering all run in the database **before** the limit; `truncated` reports more matches. Search (`q`) matches the name or any alias (subquery on the entry's terms).
- The picker (`AddLink` in `frontend/src/modules/admin/catalogue.tsx`) now asks the server for `status=draft,approved&order=name&limit=50`, with a search box (name or alias). It says how many skills match, says when the list is truncated (*Showing the first 50 … Search to narrow the list*), says when nothing matches, and shows a load error with *Try again* instead of an empty list. Already-linked skills are listed but disabled, rather than filtered out after the limit.

**Tests:**

- Backend `apps/catalogue/tests/test_picker.py`: an older active skill behind 500 newer approved skills is absent from the default listing (which is truncated) but found by name and by alias, then linked and the link approved; behind 500 newer retired skills it is the only result of `status=draft,approved`; truncation with a small limit; name ordering; invalid `limit`, `order` and `status` refused.
- Frontend `catalogue.test.tsx` (*link picker*): the exact server query, search by name, truncation notice, load error and retry, no match.
- Full-stack `catalogue.spec.ts`: the skill is found through the picker search by its alias before linking.
