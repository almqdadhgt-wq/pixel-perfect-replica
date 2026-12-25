# NEXORA

An Arabic-first discovery and creator platform for independent games, useful applications and developer projects.

This project was initially built with [Lovable](https://lovable.dev). The Lovable project remains connected to the repository; avoid rewriting published Git history.

## Current implementation

- React, TypeScript, TanStack Start and Vite frontend.
- Cloudflare D1 database for the planned platform data model.
- Cloudflare KV cache namespace.
- A deployed, read-only Cloudflare Workers API for public projects, creator profiles, approved reviews and approved community posts.
- Browser-local drafts, profile editing, favorites, follows, collections and language preferences.
- No fabricated public catalogue entries, ratings, download totals or creator profiles.

The production-facing API is available at:

`https://nexora-api.almqdadhgt-nexora.workers.dev`

See [the API documentation](cloudflare/nexora-api/README.md) and [Cloudflare setup status](CLOUDFLARE_SETUP.md).

## Development

Use Bun and the committed lockfile:

```sh
bun install --frozen-lockfile
bun run dev
```

Quality checks:

```sh
bun run lint
bun run test
bun run build
bunx wrangler deploy --dry-run --config wrangler.jsonc
```

## Cloudflare resources

Migrations are stored under `migrations/`. The root `wrangler.jsonc` describes the main TanStack/Nitro Worker target and D1/KV bindings. The independent public API Worker has its own configuration under `cloudflare/nexora-api/`.

The public API is read-only until a real authentication and authorization model is configured. R2 is not enabled yet, so file upload and download features remain unavailable.

## Branching and Lovable

Current Cloudflare integration work is being developed on `feature/cloudflare-nexora`. The `main` branch is kept intact. Merging back to `main` should happen only after app deployment validation and an explicit release decision.

Continue the original Lovable workflow from the [Lovable editor](https://lovable.dev/projects/bd7c4099-2feb-4f91-9d60-a5ed2ebbac51). Commits to the connected branch may be reflected in Lovable depending on its Git integration settings; preserve a working branch and do not force-push.
