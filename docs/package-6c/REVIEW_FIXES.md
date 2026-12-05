# Package 6C review fixes (PR #19)

## Fix 1: emergency switch and budget reservation ordering

**Finding.** `gateway.run()` read the emergency switch without a lock, then reserved budget in a separate transaction. A disable that committed between the two did not stop the request: it reserved budget and called the provider after the gateway had been turned off.

**Fix** (`backend/apps/ai/gateway.py`, DEC-6C-13). `_reserve()` now runs the final switch check and the reservation in one transaction:

1. `SELECT enabled FROM ai_gatewaycontrol WHERE id = 1 FOR SHARE`, plus the configuration check. Off: the transaction ends without touching budgets and the request is refused (`ai_disabled`, ledger `rejected`, nothing reserved, no provider call).
2. Lock the platform budget, then the scope budget; reserve on both or refuse (`ai_budget_exceeded`), as before.
3. Commit. Every lock is released here, **before the provider is called**.

Disabling (`controls.set_switch`, used by the admin screen and the `ai_gateway` command) takes `FOR UPDATE` on the same row, so:

| Order | Outcome |
|---|---|
| Disable commits first (or holds its lock first) | The reservation waits for it, then reads *disabled*: refused, no provider call |
| Reservation locks first | The disable waits until the reservation commits; that request then calls the provider and may finish. The next request is refused |

Share locks do not conflict with each other, so concurrent reservations still run in parallel. Lock order everywhere: switch row (shared), platform budget, scope budget. Admin writes lock the switch row or a budget row, never both, so no cycle exists. The early unlocked switch check in `run()` stays as a fast path.

**Regression tests** (`apps/ai/tests/test_controls.py`, `SwitchOrderingTests`, real PostgreSQL transactions):

- `test_disable_commits_first_request_rejected_without_provider_call`: the disable holds its lock uncommitted; a request started then waits at the final check, is refused with `ai_disabled` after the disable commits, makes **0** provider calls, and leaves budgets untouched.
- `test_reservation_first_may_finish_and_no_lock_is_held_during_provider_call`: the reservation holds its locks; the disable waits. Once the reservation commits, the provider call is held open and the disable completes **while the provider is still running** (no lock held). The request then finishes (**1** provider call, charged). The next request is refused with the provider count still **1**.

Both tests fail on the previous `gateway.py` (`the reservation must wait for the disable`, `the disable must wait for the reservation`) and pass with the fix. Output: `docs/audit-logs/package-6c/review-fix-1.log`.
