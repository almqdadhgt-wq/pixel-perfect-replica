# NEXORA public API

Read-only public API deployed to Cloudflare Workers.

Base URL: https://nexora-api.almqdadhgt-nexora.workers.dev

## Endpoints

- `GET /api/health` — checks the Worker, D1 and KV bindings using reads only.
- `GET /api/projects` — lists public, approved projects. Supports `q`, `type`, `category`, `page`, and `limit`.
- `GET /api/projects/:slug` — reads one public project.
- `GET /api/projects/:slug/reviews` — reads reviews whose moderation status is `visible`.
- `GET /api/developers` — lists creators who have public projects.
- `GET /api/developers/:username` — reads a public creator and their projects.
- `GET /api/community/posts` — reads community posts whose moderation status is `visible`.

Only read operations are enabled. Project creation, uploads, reviews, messaging, follows, community posting and moderation remain disabled until a verified authentication and authorization system is configured. This prevents strangers from altering records and means public user-generated content must be reviewed before a record is marked `visible`.

## Bindings

- D1: `DB` → `nexora-production`
- KV: `CACHE` → `NEXORA_CACHE`

R2 is not enabled in the account. No file URLs or upload routes are exposed until storage, validation and moderation are configured.

## Security model

- Only public project records with `status = 'published'` and `visibility = 'public'` are returned.
- Only active creator accounts are returned.
- Reviews and community posts must have `status = 'visible'`.
- All non-GET requests are rejected.
- The API does not return email addresses, session tokens or private account fields.
- No credentials or API tokens are stored in this repository.

## Deploy

From the repository root, after installing Wrangler:

```sh
bunx wrangler deploy --config cloudflare/nexora-api/wrangler.jsonc
```
