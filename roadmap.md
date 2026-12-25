# NEXORA delivery roadmap

## Completed on `feature/cloudflare-nexora`

- [x] Remove fictional public catalogue entries and fabricated creator / rating / download claims; show only approved public database records.
- [x] Create Cloudflare D1 database and apply the initial schema for users, sessions, projects, releases, library, reviews, reports, community and notifications.
- [x] Add query indexes for public discovery, library, creator feeds and moderation queues.
- [x] Create Cloudflare KV namespace and bind it to the public API Worker.
- [x] Deploy the read-only public API Worker with health, project and creator endpoints.
- [x] Connect the home page, public catalogue, project details, creator directory and public-library views to the Cloudflare API.
- [x] Add browser-local persistence for drafts, profile editor, favorites, follows, collections, reviews and language preferences, with clear local-only status.
- [x] Add username/password account registration and sign-in with PBKDF2 password hashing, hashed random session tokens, 30-day sessions and database-backed attempt limits.
- [x] Add authenticated private conversations, group creation, member invitations, group leave/owner handoff, and persistent message history.
- [x] Add a playable Memory Match arcade game and a community-submitted leaderboard with authenticated score submissions.
- [x] Add creator game listings for browser, Android and dual-platform releases with HTTPS URL validation, owner-scoped dashboards, public catalogue/detail APIs and sandboxed browser playback.
- [x] Apply production D1 migration 0005 and deploy the creator-game API routes to the Cloudflare Worker.
- [x] Add API tests for authentication boundaries on private conversations, group invitations, account identity and arcade score submission.
- [x] Implement local draft creation/deletion and project/profile validation without pretending drafts have been published.
- [x] Add API unit tests and CI checks for tests, production build, Wrangler dry-run and deployed API health.
- [x] Keep all work on a feature branch; preserve the Lovable-connected main branch history.

## Remaining before full production launch

- [ ] Add account recovery and email verification; current account sign-up uses username/password and does not verify email addresses.
- [ ] Add server-side authorization, owner/moderator/admin policy, rate limiting, CSRF protection and audit logging.
- [ ] Enable R2 only after reviewing pricing and selecting a storage budget; create bucket and safe upload path.
- [ ] Enable R2 game-package uploads only after storage budget approval, file-type validation, malware scanning and moderation; Android releases currently use creator-hosted HTTPS download links.
- [ ] Add automated moderation, creator listing takedown/report workflows, verified release checks and signed Android package delivery.
- [ ] Move drafts, profiles, favorites, follows, collections, reviews, reports and notifications from local-only state into authenticated D1 APIs.
- [ ] Add group member removal/admin controls, real-time WebSocket delivery, read receipts, online presence, notifications, community posting and moderation workflows.
- [ ] Configure production domain, DNS, monitoring, backups, support contact and legal operator details.
- [ ] Deploy the main TanStack/Nitro app Worker after Wrangler validation and add a live app smoke test.
- [ ] Complete responsive visual QA, accessibility, security/dependency audit and production acceptance review.
- [ ] Merge the verified feature branch into `main` only after the app deployment plan is confirmed and the user approves the merge.

## Current release boundary

The public API, D1/KV foundation, username/password sessions, private/group messaging API, browser arcade MVP and creator-submitted browser/Android game catalogue are implemented on the feature branch. Creator game listings accept HTTPS web-game URLs and creator-hosted Android download links; browser games run in a sandboxed iframe. The messaging and arcade schema migrations are applied to production D1, and the updated API Worker is deployed at 100%. Production activation still requires configuring the main application deployment and domain, account recovery/email verification, R2/file scanning, verified Android package hosting, creator listing moderation, real-time delivery and final security/acceptance review. The arcade leaderboard accepts player-submitted scores and is not anti-cheat verified.
