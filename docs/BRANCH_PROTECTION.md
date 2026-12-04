# Branch protection for `main` (prepared, not active)

Status: **prepared in Milestone 1.2, not applied.** Applying it is an owner action. Nothing in this milestone changed repository settings.

## Blocking limitation (verified 2026-12-04)

The repository is **private** and owned by a **personal account on GitHub Free**. The GitHub API answers both branch-protection and ruleset requests with:

```
HTTP 403: Upgrade to GitHub Pro or make this repository public to enable this feature.
```

(`GET /repos/{owner}/{repo}/branches/main/protection` and `GET /repos/{owner}/{repo}/rulesets`; evidence in `audit-logs/milestone-1.2/github-repository.log`.)

Options for the owner, one of:

1. Upgrade the owner account to **GitHub Pro** (or move the repository to an organization on GitHub Team), then apply the ruleset below. Recommended: keeps the code private.
2. Make the repository public. Not recommended without a separate decision: it publishes the code and the product vision.
3. Stay on Free and rely on process only: the CI `CI result` check still runs on every PR, but GitHub will not block merging or direct pushes.

Other plan notes: GitHub Actions on a private Free repository has a monthly minutes quota (2,000 at the time of writing); one CI run uses roughly five jobs. Dependabot version updates and alerts work on Free.

## Required repository permissions

Applying the ruleset needs the **Admin** role on the repository (the owner has it). The token used in the Claude session reports admin permission, but repository settings are owner decisions: Claude only read them and changed nothing.

## Proposed rules

File: [`.github/rulesets/main-branch-protection.json`](../.github/rulesets/main-branch-protection.json), importable at *Settings → Rules → Rulesets → New ruleset → Import a ruleset*. It is shipped with `"enforcement": "disabled"` so importing it cannot lock anyone out; the owner switches it to **Active** after reviewing.

| Requirement | Ruleset rule |
|---|---|
| Changes reach `main` only through pull requests (no direct pushes) | `pull_request` |
| Required status check | `required_status_checks`: **`CI result`** from GitHub Actions (aggregates guards, quality, audit and all three browser jobs); branch must be up to date |
| No force pushes | `non_fast_forward` |
| No branch deletion | `deletion` |
| Conversations resolved before merge | `required_review_thread_resolution: true` |
| Stale approvals dismissed on new commits | `dismiss_stale_reviews_on_push: true` |

### Owner approval and lockout risk

Pull requests in this repository are opened from the **owner's own account** (PR #3 author: the owner). GitHub never lets a PR author approve their own PR. A rule requiring one approving review would therefore block every PR, and only a bypass would allow merging. To avoid that lockout the proposal sets `required_approving_review_count: 0`: owner approval is the owner's merge action (only the owner has write access), recorded in the PR.

When PRs are opened by a separate identity (another collaborator or a bot/App account), raise it to `1` and add a `CODEOWNERS` file naming the owner with `require_code_owner_review: true`.

### Bypass

`bypass_actors` lists the **Repository admin** role with `bypass_mode: "pull_request"`. The owner can still merge a PR in an emergency (for example if CI itself is broken), but cannot push directly to `main`; every bypass is shown on the PR. Remove the bypass once CI has proven stable if a stricter posture is preferred.

## How to apply (owner)

1. Resolve the plan limitation above.
2. Import the JSON file (or recreate the rules by hand), keep it **Disabled**, review the target (`main` via `~DEFAULT_BRANCH`) and the status check name `CI result`.
3. Confirm that at least one PR has run CI so `CI result` is selectable.
4. Set enforcement to **Active**.
5. Verify: `git push origin main` from a clone is rejected; a PR with a failing check cannot be merged without the explicit bypass.

Classic branch protection rules are an equivalent alternative with the same settings (require PR, require status check `CI result`, require branches up to date, require conversation resolution, do not allow force pushes or deletions, include administrators only if the bypass is not needed).
