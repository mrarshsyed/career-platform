# Frontend image for the private staging stack (docs/infrastructure/STAGING.md).
# Base: node:22.23.5-bookworm-slim pinned by digest (Node version from .nvmrc).
ARG NODE_IMAGE=node:22.23.5-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb

FROM ${NODE_IMAGE} AS deps
ENV NEXT_TELEMETRY_DISABLED=1 COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Optional build secret "build_ca": an extra CA bundle for builds behind a
# TLS-inspecting proxy. Never stored in a layer; normal builds do not pass it.
RUN --mount=type=secret,id=build_ca,required=false \
    if [ -f /run/secrets/build_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/build_ca; fi \
    && pnpm install --frozen-lockfile

FROM deps AS build
# Required, with no default: the build fails unless it is exactly staging or
# production (docs/security/SECURITY_RELEASE_GATES.md, deployment artifact rule 1).
ARG NEXT_PUBLIC_APP_ENV
ARG NEXT_PUBLIC_SITE_URL
# Compiled into the route manifest: same-origin /api/v1 is forwarded to Django on
# the private network, because no reverse proxy is part of this stack.
ARG BACKEND_INTERNAL_URL
ENV NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    BACKEND_INTERNAL_URL=${BACKEND_INTERNAL_URL}
RUN case "$NEXT_PUBLIC_APP_ENV" in \
      staging|production) echo "Building with NEXT_PUBLIC_APP_ENV=$NEXT_PUBLIC_APP_ENV" ;; \
      *) echo "NEXT_PUBLIC_APP_ENV must be staging or production (got '$NEXT_PUBLIC_APP_ENV')" >&2; exit 1 ;; \
    esac \
    && test -n "$BACKEND_INTERNAL_URL"
COPY . .
# The route check runs on this build output, which is copied unchanged into the
# runtime image below; verify-artifact.sh re-runs it inside the final image.
RUN pnpm build && pnpm verify:studio-excluded

FROM deps AS prod-deps
RUN pnpm prune --prod

FROM ${NODE_IMAGE} AS runtime
ARG NEXT_PUBLIC_APP_ENV
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV} \
    HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=prod-deps --chown=root:root /app/node_modules ./node_modules
COPY --from=build --chown=root:root /app/package.json /app/next.config.ts ./
COPY --from=build --chown=root:root /app/src/config ./src/config
COPY --from=build --chown=root:root /app/scripts/verify-studio-exclusion.mjs ./scripts/
COPY --from=build --chown=root:root /app/.next ./.next
# The bundled `node` user (UID 1000); the build output stays root-owned and read-only.
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
