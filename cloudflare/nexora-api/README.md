# NEXORA public API

Public discovery API and session-protected messaging API deployed to Cloudflare Workers.

Base URL: https://nexora-api.almqdadhgt-nexora.workers.dev

## Endpoints

- `GET /api/health` — checks the Worker, D1 and KV bindings using reads only.
- `GET /api/projects` — lists public, approved projects. Supports `q`, `type`, `category`, `page`, and `limit`.
- `GET /api/projects/:slug` — reads one public project.
- `GET /api/projects/:slug/reviews` — reads reviews whose moderation status is `visible`.
- `GET /api/developers` — lists creators who have public projects.
- `GET /api/developers/:username` — reads a public creator and their projects.
- `GET /api/community/posts` — reads community posts whose moderation status is `visible`.
- `GET /api/conversations` — lists conversations for the authenticated user.
- `POST /api/conversations` — creates a direct conversation or group. Body: `{ "kind": "direct" | "group", "title": "Group title", "members": ["username"] }`.
- `GET /api/conversations/:id` — reads a conversation and its members, only for participants.
- `GET /api/conversations/:id/messages` — reads messages for a participant. Supports `limit` and `before`.
- `POST /api/conversations/:id/messages` — sends a message as the authenticated user. Body: `{ "body": "Message text" }`.

Public catalog and community-feed reads remain anonymous. Messaging routes require `Authorization: Bearer <session-token>`; the token is SHA-256 hashed and matched against an unexpired `sessions` record for an active user. Every conversation and message read is scoped to membership, and message sender identity comes from the verified session rather than request data. Group creation accepts up to 19 additional active usernames. Message bodies are limited to 4,000 characters. The repository still needs a user-facing sign-in/session-issuance flow before these routes can be used by ordinary visitors.

## Bindings

- D1: `DB` → `nexora-production`
- KV: `CACHE` → `NEXORA_CACHE`

R2 is not enabled in the account. No file URLs or upload routes are exposed until storage, validation and moderation are configured.

## Security model

- Only public project records with `status = 'published'` and `visibility = 'public'` are returned.
- Only active creator accounts are returned.
- Reviews and community posts must have `status = 'visible'`.
- Public write routes remain disabled; only authenticated conversation and message creation routes accept POST.
- Private conversation reads require current membership.
- Message sender IDs are derived from the authenticated session.
- No session token is stored in the repository.
- The API does not return email addresses, session tokens or private account fields.
- No credentials or API tokens are stored in this repository.

## Deploy

From the repository root, after installing Wrangler:

```sh
bunx wrangler deploy --config cloudflare/nexora-api/wrangler.jsonc
```
