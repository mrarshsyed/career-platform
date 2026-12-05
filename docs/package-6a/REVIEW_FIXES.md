# Independent review fixes (PR #16)

Reviewed head: `cc2e5dc`.

## Finding 1: grant removal could race a verification change

**Finding.** The `verify_employers` grant was checked only by the permission class, before the mutation transaction. An operator could remove the grant after that check and before the organization was changed, so an admin whose grant had just been removed could still verify or revoke.

**Fix.** `OrganizationVerificationView.post` now opens the transaction with `SELECT … FOR UPDATE` on the admin's own user row, the same lock `grant_platform_permission` and `revoke_platform_permission` take, and rechecks the active account, the platform-admin role and the grant before locking and changing the organization (lock order: user row, then organization row). If the recheck fails, nothing is changed; the refusal is audited (`organization.verification_denied`, `reason: permission`) after the transaction ends and the response is `403 permission_denied`. If the verification change takes the lock first, the removal waits and then removes the grant; the change stands (DEC-6A-9).

**Tests** (`apps/administration/tests/test_verification_permission.py`, `GrantRemovalConcurrencyTests`, real transactions):
- `test_removal_first_verification_waits_then_denied_and_audited`
- `test_verification_first_removal_waits_and_change_stands`

Without the lock and recheck, both fail (logged in `docs/audit-logs/package-6a/review-fixes-backend-tests.log`).

## Finding 2: applicant reads were not ordered against revocation

**Finding.** The list and detail routes checked verification with a plain read and built the response afterwards without a lock, so a read could pass the check, then a revocation commit, and the response (including notes) still be returned. The write routes also built their response after their transaction had committed.

**Fix.** All four employer applicant views now run the verification check and build the whole response (list rows, or the detail with snapshot and notes) inside one transaction holding `FOR SHARE` on the organization row (`employer_views.py`). A revocation (`FOR UPDATE`) that commits first makes the request wait and then return `403 organization_unverified` with no applicant data; a revocation that starts later waits until the response has been built. Candidate routes take no organization lock and are unchanged. Tenant and job scoping, the role check and the `404` behaviour are unchanged (DEC-6A-4).

**Tests** (`apps/applications/tests/test_review_pause.py`, `RevocationReadConcurrencyTests`, real transactions):
- `test_revocation_first_list_waits_then_refused_without_data`
- `test_revocation_first_detail_waits_then_refused_without_data`
- `test_list_first_revocation_waits_for_the_response`
- `test_detail_first_revocation_waits_for_snapshot_and_notes`
- `test_candidate_reads_while_revocation_holds_the_lock`

Without the share lock on reads, the four ordering tests fail; the candidate test passes either way, as intended.

## Other changes

- The concurrency test classes clear the rate-limit cache in `setUp` (several sign-ins per test), as `ApiTestCase` already does.
- The write-path concurrency tests now share a base class with the read tests; their assertions are unchanged apart from the note count (the shared setup adds one note).
