# NEXORA — Cloudflare deployment and launch checklist

All work in this document is on `feature/cloudflare-nexora`. The original `main` branch and Lovable history have not been rewritten or merged.

## Provisioned Cloudflare resources

| Resource | Name | Identifier / URL | Status |
|---|---|---|---|
| D1 database | `nexora-production` | `7016ad02-da04-4927-8c0e-773902ff44e9` | Created; schema and query indexes applied |
| KV namespace | `NEXORA_CACHE` | `5674cabb415343d4884f06da2ec4298a` | Created |
| Workers.dev subdomain | `almqdadhgt-nexora` | `https://*.almqdadhgt-nexora.workers.dev` | Created |
| Public API Worker | `nexora-api` | https://nexora-api.almqdadhgt-nexora.workers.dev | Deployed |
| R2 storage | — | — | Not enabled on the account |

D1 schema migrations committed in this branch:

- `migrations/0001_initial_schema.sql`
- `migrations/0002_query_indexes.sql`

Both migrations were applied to the connected D1 database. The schema covers users, sessions, projects, releases, favorites, follows, collections, collection items, reviews, reports, community posts, notifications and moderation actions.

## Public API

Base URL: https://nexora-api.almqdadhgt-nexora.workers.dev

- `GET /api/health` — reads D1 and KV availability; it does not write to either service.
- `GET /api/projects` — public, approved projects; supports `q`, `type`, `category`, `page`, `limit`.
- `GET /api/projects/:slug` — one public project.
- `GET /api/developers` — creators with public projects.
- `GET /api/developers/:username` — public creator profile and public projects.

Only public read endpoints are enabled. All non-GET requests are rejected until authentication and authorization are configured. Public endpoints do not expose private drafts, personal profile records, emails, private collections or session data.

## Frontend integration

The frontend uses `src/lib/nexora-api.ts` to read the public catalogue, creators, approved community posts and approved project reviews. The home page, catalogue, project detail, creator directory, community feed, reviews and favorites/following library load public data from Cloudflare.

The developer studio can currently create and delete local drafts. Profile editing, favorites, follows, collections, reviews and language preferences are stored in the current browser's local storage. These are local preview features, not authenticated cloud accounts, and do not sync between devices.

The current app build still uses the existing Lovable Vite/TanStack wrapper and Nitro output. The root `wrangler.jsonc` points at Nitro's Cloudflare module output (`.output/server/index.mjs`) and public assets (`.output/public`). Keep this integration consistent; do not mix the Nitro output with a second Cloudflare Vite plugin setup unless carrying out a deliberate migration.

## Build and validation

The GitHub Actions workflow at `.github/workflows/ci.yml` runs locked dependency installation, the existing lint command (non-blocking due to the repository's pre-existing Prettier baseline), unit tests, production build, Wrangler dry-run validation, and a live API health smoke test.

For local verification:

```sh
bun install --frozen-lockfile
bun run lint
bun run test
bun run build
bunx wrangler deploy --dry-run --config wrangler.jsonc
```

The root app has not been deployed from this branch yet. The public API Worker is deployed independently.

## Remaining requirements before production launch

1. **Authentication:** choose and configure a real provider (OAuth or verified email login), session lifecycle, account recovery and account deletion. Do not treat local storage as authentication.
2. **Server-side authorization:** implement owner checks, moderator/admin roles, validation, CSRF protections for browser writes, request throttling and audit logging before enabling writes.
3. **R2:** R2 is disabled on the Cloudflare account; the API returned error 10042. Enable it in the Cloudflare Dashboard only after checking storage and egress pricing and deciding on a budget. Then create a bucket and configure upload bindings.
4. **Uploads and releases:** implement signed uploads, MIME/size validation, malware scanning, moderator review and safe isolated delivery. Never execute uploaded games in the main application origin.
5. **Database-backed user flows:** connect drafts, submissions, releases, favorites, follows, collections, reviews, reports, community posts and notifications to D1 after auth is operational.
6. **Main app deployment:** after the Wrangler dry-run and app smoke tests pass, deploy the main TanStack/Nitro Worker. If deployment is done through GitHub Actions, configure the minimum required Cloudflare API token and account ID as repository Actions secrets; never commit them or paste them into chat.
7. **Domain and operations:** configure a verified production domain, backup/restore process, monitoring, abuse response, support contact, operator identity and final privacy/terms reviewed for the actual operator.
8. **Release verification:** complete desktop/mobile browser checks, accessibility review, dependency/security audit, build/test verification and public endpoint smoke tests before calling the entire platform production-ready.

## Security and cost notes

- No Cloudflare API tokens, OAuth secrets or other credentials are stored in this repository.
- No paid Cloudflare services were enabled as part of these changes.
- The API Worker currently exposes only read-only public catalogue data.
- R2 and user authentication are intentionally left inactive rather than exposing unprotected uploads or private user data.
