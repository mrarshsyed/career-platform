# Security and release gates
D-020 and D-058 are mandatory. ASVS L2 baseline; OWASP web/API/LLM risks, privacy and regional legal readiness. Not a certification.
## Threats and controls
Account takeover: established auth, secure password hashing, verified email, recovery, revocation, privileged MFA, secure HttpOnly sessions, CSRF, rate limits.
Cross-tenant/IDOR: server authorization on every operation, scoped queries, applicable RLS, tests across tenants and roles, scoped workers/caches/search/storage.
Malicious documents: size/type/content checks, malware scanning, isolated extraction, private storage, short-lived authorized links.
AI injection/leakage: untrusted CV/JD/output, structured validation, scoped tools and context, no arbitrary execution, approved provider retention, quotas and audit.
Fraud/spam: employer verification, genuine jobs, reporting, human investigation, proportionate restrictions, appeals, suppression and rate limits.
Privacy: private default, consent scope/revocation, access/export/deletion, retention across DB/storage/vectors/cache/memory and backup expiry; legal exceptions documented.
Infrastructure: secrets outside code/logs, restricted deployment, TLS, private DB/Redis, encrypted backups, monitoring and incident response.
## Release evidence
Authentication/recovery/MFA; authorization and tenant isolation; upload safety; AI injection/leakage; abuse limits; privacy workflows; dependency/secret/security scans; infrastructure hardening; backup restoration; end-to-end and responsive tests; monitoring/rollback; legal/provider review; owner approval. No unresolved critical/high-risk findings. Independent professional penetration test recommended before wider commercial launch; AI review is not a substitute.
## Existing follow-ups
Milestone 1.3: CSP compatibility of theme script; explicit HTTPS production site URL; staging studio exclusion CI; restrict external access to development studio. Branch protection unavailable on current private Free plan; owner accepted temporary manual PR-only process, no direct/force pushes. Do not treat as technical enforcement.

## Deployment artifact verification (IMP-038, Package 1 finalization)

These requirements apply to every future staging and production deployment pipeline (Package 7). None exists yet; nothing here authorizes deployment.

**Two kinds of route must be verified differently:**

| Kind | Examples | Requirement in a deployed build |
|---|---|---|
| Development-only surfaces | Design System Studio and its harnesses (`/design-system/**`); unprotected shell previews (`*.preview.tsx` files) | Must be **absent from the artifact**: not compiled, not in any route manifest, no marker string in any output file. They must stay excluded permanently, including after authentication exists. |
| Legitimate application routes | `/career`, `/employer`, `/admin` once Package 2 delivers authenticated routes | Must be **present and protected**: server-side authentication, authorization and tenant isolation on every request and operation. A 404 is not the expected result for these after Package 2. Verify with unauthenticated, wrong-role and cross-tenant requests: expect redirect/401/403 and no data, never a 200 with protected content. |

The Package 1 check `verify:studio-excluded` treats `/career`, `/employer` and `/admin` as previews because no authenticated routes exist yet. When Package 2 introduces real routes under those paths:
- The check must change from path-based exclusion to **marker- and extension-based exclusion**: the `preview.tsx` / `studio.tsx` route files and the `cp-shell-preview-v1` / `cp-design-system-studio-v1` markers.
- Path-based exclusion stays only for `/design-system`.
- Any post-deployment smoke test asserting 404 for those paths must be replaced by the authorization checks above.

**What is not a security boundary:**
- **`.gitignore`.** It only keeps `.env*` files out of commits. It does not stop a build machine, a CI variable, a container build argument or a hosting dashboard from supplying `NEXT_PUBLIC_APP_ENV=development`.
- **Build-time route exclusion.** It reduces exposure, but a misconfigured deployment pipeline can still produce a development build containing the previews and the studio.
- **The render-time `notFound()` re-check in preview layouts.** It reads the same build-time environment, so it fails together with a misconfigured build.
- **Frontend route guards** (D-006).

**Required in every deployment pipeline:**
1. **Explicit environment validation before the build.** The deploy job fails unless `NEXT_PUBLIC_APP_ENV` is exactly `staging` or `production` for the target. The value comes from the pipeline's protected environment configuration, never from a file in the build context, and is recorded in the job log.
2. **Artifact-level verification.**
   - Run `pnpm verify:studio-excluded` against the **exact artifact that will be deployed**, not a separate build, and fail the deployment on any finding.
   - Record the artifact digest (for example the container image digest) next to the verification result.
   - Deploy that digest only.
3. **Runtime confirmation after deployment:**
   - Development-only surfaces return 404 (`/design-system`, `/design-system/components`, `/design-system/error-fallback`).
   - The root `<html data-app-environment>` attribute equals the target environment.
   - Unknown URLs return HTTP 404 with `noindex`.
   - After Package 2, the authorization checks in the table above pass.
4. **Release approval.** The owner's release approval references these results (D-058).
