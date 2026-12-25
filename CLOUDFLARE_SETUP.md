# Cloudflare deployment status

This branch prepares NEXORA for Cloudflare Workers. It is intentionally separate from `main`.

## Provisioned resources

- D1 database: `nexora-production` (UUID `7016ad02-da04-4927-8c0e-773902ff44e9`), schema applied and verified.
- KV namespace: `NEXORA_CACHE` (ID `5674cabb415343d4884f06da2ec4298a`).
- Workers.dev account subdomain: `almqdadhgt-nexora`.
- Read-only API Worker: `nexora-api`, deployed with D1 and KV bindings.
- API base: https://nexora-api.almqdadhgt-nexora.workers.dev
- Public routes: `GET /api/health`, `GET /api/projects`, `GET /api/projects/:slug`, `GET /api/developers`, `GET /api/developers/:username`.

## Main app deployment configuration

The root `wrangler.jsonc` targets Nitro's Cloudflare module output at `.output/server/index.mjs` and serves built public assets from `.output/public`. The repository uses Lovable's Vite/TanStack wrapper with Nitro 3 and a custom `src/server.ts` entry. This adapter must be retained or deliberately migrated; do not mix the Nitro output with Cloudflare's Vite plugin configuration.

Build and deploy only after running the repository's build and test suite:
```sh
bun install --frozen-lockfile
bun run lint
bun run test
bun run build
npx wrangler deploy --config wrangler.jsonc
```

## Remaining launch blockers

1. R2 is not enabled on the Cloudflare account (Cloudflare API error 10042). Enable it in the Cloudflare Dashboard before configuring upload/storage bindings.
2. Configure a real authentication provider and secrets (OAuth credentials and/or verified email delivery). Do not represent session-only state as a secure account.
3. Wire authenticated project drafts, submissions, releases, reviews, favorites, collections, follows, messaging and moderation to D1.
4. Add upload validation, malware scanning, content moderation and safe isolated delivery before making downloadable artifacts available.
5. Supply and verify a production domain, support contact, privacy/terms operator details and backup/restore policy.
6. Run the full local build/lint/tests and a live HTTP smoke test against the deployed Workers endpoints before calling production ready.

## API security

The API currently exposes public read-only catalogue and creator endpoints. It rejects all non-GET requests. CORS is open only because the exposed data is public; no private user data or write operations are available. Do not add public write routes until authentication, authorization and rate limiting are in place.

No API tokens, OAuth secrets or other credentials are stored in this repository.
