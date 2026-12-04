# CLAUDE.md

Read and follow [`AGENTS.md`](AGENTS.md). It holds the shared engineering rules, and those rules take precedence over anything below.

## Required project context

Read `docs/DECISIONS.md` and `docs/ENGINEERING_GOVERNANCE.md` before every assignment. Read `docs/PRODUCT_VISION.md` and relevant domain documents when needed; roadmap ambitions are not implementation authorization. Approved decision entries supersede historical audit proposals. If instructions conflict, stop and ask the owner.

## Claude Code specifics

- **Before starting any work**, read `docs/PROJECT_STATUS.md` to confirm the current milestone and whether it has been approved. Do not start a milestone that has not been explicitly approved.
- **`design-reference/` is read-only.** Its own `AGENTS.md`, `CLAUDE.md` and `guidelines/` were written for Figma Make. They do **not** apply to this repository. To build or render it, copy it to a scratch directory outside the repo.
- **Branching:** work on `milestone/<n>-<slug>`; never push to `main`; open a PR when the environment allows it; never merge.
- **Reporting:** end each milestone with the report format the product owner requested. Distinguish implemented, simulated and missing functionality. Include real command output, never invented output.
- **Ask, don't assume,** about backend technology, hosting, auth providers, AI vendors, product naming or removal of screens. These are product-owner decisions.
- Keep secrets out of commits, logs and screenshots.

## Useful references

- Screen and route list: `docs/SCREEN_INVENTORY.md`
- Known defects in the reference: `docs/KNOWN_ISSUES.md`
- Migration plan (pending approval): `docs/NEXTJS_MIGRATION_ASSESSMENT.md`

- Use `docs/IMPROVEMENT_REGISTER.md` for defects and proposed changes. Report routine technical decisions, assumptions, changed files, test evidence and limitations. Stop after the assigned task; do not begin the next milestone.
