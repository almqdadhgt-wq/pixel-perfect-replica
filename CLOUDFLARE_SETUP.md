# Cloudflare deployment status

This branch prepares NEXORA for Cloudflare Workers. It is intentionally separate from main.

## Provisioned in the connected Cloudflare account

- D1 database: `nexora-production` (UUID `7016ad02-da04-4927-8c0e-773902ff44e9`), schema created.
- KV namespace: `NEXORA_CACHE` (ID `5674cabb415343d4884f06da2ec4298a`).
- Region reported by D1 at creation: EEUR.

## Blockers before a public production launch

1. R2 is not enabled on the account. Cloudflare returned error 10042 and asks the account owner to enable R2 in the dashboard. Do not add a bucket binding until this is enabled.
2. The repository currently uses Lovable's Vite/TanStack configuration and Nitro integration. Cloudflare's current TanStack Start guide requires migrating the Vite build to `@cloudflare/vite-plugin` and Wrangler. Do this as a deliberate framework migration and run the complete build/test suite before deployment.
3. Configure a real authentication provider and secrets (OAuth client ID/secret or email delivery). No login flow should be represented as secure until these are configured.
4. Supply and verify a production domain, support contact, privacy/terms operator details, upload scanning/moderation policy, and backups.
5. Add GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` only after the Cloudflare deployment workflow is reviewed. Never commit secrets.

## Important

The current frontend explicitly labels itself a disconnected preview and stores several interactions only in React state. A database schema and bindings do not magically make those UI flows persistent. The app must be migrated and the APIs/auth/storage wired and tested before declaring launch readiness.
