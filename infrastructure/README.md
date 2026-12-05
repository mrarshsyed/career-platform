# infrastructure/

| Path | Content | Status |
|---|---|---|
| `staging/` | Private staging stack for `hotowo-server-01`: Compose file, secret templates, SMTP test sink, artifact check and smoke test | Prepared in the repository; **not deployed**. Runbook: [`docs/infrastructure/STAGING.md`](../docs/infrastructure/STAGING.md) |

Hosting direction is approved (OVH, Docker, Nginx, Cloudflare, AWS S3; D-025, D-026). Each deployment still needs explicit owner approval. Nothing here may be deployed to production. Nginx, Cloudflare, TLS, live SES, S3 and Kimi configuration are not part of this folder yet.
