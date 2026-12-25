# NEXORA public API

Read-only public API deployed to Cloudflare Workers.

Base URL: https://nexora-api.almqdadhgt-nexora.workers.dev

## Endpoints

- `GET /api/health` — checks the Worker, D1 and KV bindings.
- `GET /api/projects` — lists public, approved projects. Supports `q`, `type`, `category`, `page`, and `limit`.
- `GET /api/projects/:slug` — reads one public project.
- `GET /api/developers` — lists creators who have public projects.
- `GET /api/developers/:username` — reads a public creator and their projects.

Only read operations are enabled. Project creation, uploads, reviews, messaging, follows and moderation remain disabled until a verified authentication and authorization system is configured. This is deliberate: public write endpoints would let strangers alter project data.

## Bindings

- D1: `DB` → `nexora-production`
- KV: `CACHE` → `NEXORA_CACHE`

R2 is not yet enabled in the account. No file URLs or upload routes are exposed until storage and file validation are configured.

## Deploy

From the repository root, after installing Wrangler:

```sh
npx wrangler deploy --config cloudflare/nexora-api/wrangler.jsonc
```
