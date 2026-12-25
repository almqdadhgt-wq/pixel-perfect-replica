# NEXORA delivery roadmap

## Completed on `feature/cloudflare-nexora`

- [x] Remove fictional public catalogue entries and fabricated creator / rating / download claims; show only approved public database records.
- [x] Create Cloudflare D1 database and apply the initial schema for users, sessions, projects, releases, library, reviews, reports, community and notifications.
- [x] Add query indexes for public discovery, library, creator feeds and moderation queues.
- [x] Create Cloudflare KV namespace and bind it to the public API Worker.
- [x] Deploy the read-only public API Worker with health, project and creator endpoints.
- [x] Connect the home page, public catalogue, project details, creator directory and public-library views to the Cloudflare API.
- [x] Add browser-local persistence for drafts, profile editor, favorites, follows, collections, reviews and language preferences, with clear local-only status.
- [x] Implement local draft creation/deletion and project/profile validation without pretending drafts have been published.
- [x] Add API unit tests and CI checks for tests, production build, Wrangler dry-run and deployed API health.
- [x] Keep all work on a feature branch; preserve the Lovable-connected main branch history.

## Remaining before full production launch

- [ ] Configure a real account/authentication provider and verified sessions.
- [ ] Add server-side authorization, owner/moderator/admin policy, rate limiting, CSRF protection and audit logging.
- [ ] Enable R2 only after reviewing pricing and selecting a storage budget; create bucket and safe upload path.
- [ ] Add file validation, malware scanning, moderation and isolated game execution/download delivery.
- [ ] Move drafts, profiles, favorites, follows, collections, reviews, reports and notifications from local-only state into authenticated D1 APIs.
- [ ] Implement real community posts, messaging, notifications, moderation and reporting workflows.
- [ ] Configure production domain, DNS, monitoring, backups, support contact and legal operator details.
- [ ] Deploy the main TanStack/Nitro app Worker after Wrangler validation and add a live app smoke test.
- [ ] Complete responsive visual QA, accessibility, security/dependency audit and production acceptance review.
- [ ] Merge the verified feature branch into `main` only after the app deployment plan is confirmed and the user approves the merge.

## Current release boundary

The public API and Cloudflare data foundation are active. The full marketplace is **not production-complete**: authenticated writes, accounts, uploads, R2, public community and the main application deployment remain outstanding. The interface does not advertise these unavailable features as live services.
