# Firebase Hosting deployment and release handoff

Prepared for project labtrace-ai-6bd20. This contribution is configuration only: it does not deploy, create a Hosting site, change Firebase resources, or prove cloud/local inference.

## Before deployment
- Integrate the two intelligence/review contributions with Phase 3 and complete actual SDK privacy fixes. Run npm ci, npm run typecheck, npm test, and npm run build on the final combined commit.
- Verify the repository owner and contributors have rights to publish the source and accept the proposed Apache-2.0 license. Preserve third-party notices and check rights to the synthetic image fixtures.
- Inspect current files AND all reachable Git history (including the tracked phase1b-source-review.zip). Revoke any exposed registered debug tokens. A passing build is not a secret audit.
- Confirm Firebase AI Logic configuration and billing/quota controls. Verify App Check enforcement and allowed production domains in the console. Never use the debug provider in production.
- Hosting is not guaranteed to exist for a newly created Firebase project. Check Hosting in Firebase Console; create the intended site if missing and confirm the actual site ID before deploying. The default project alias is not proof that the intended Hosting site exists.

## Local production configuration
Use Node 22. Copy .env.example to .env.local if needed, or supply environment variables in the authorized build environment. Fill in the actual public Firebase web app config from the correct project and reCAPTCHA Enterprise site key (not a secret reCAPTCHA key). Keep any debug token local to development; never paste it into documentation or deploy logs.

The root preflight script expects the same VITE_FIREBASE_* names as the reviewed production firebaseClient.ts. If the integration changes these names, update the script deliberately. Vite substitutes public config during build. Do not deploy a standby-config build.

Run from the repository root:
```bash
npm ci
npm run typecheck
npm test
npm run build
node scripts/check-release.mjs
```

The last command checks expected client config in the built assets and searches for known locally configured debug tokens. It does not replace a comprehensive source/history/binary scan or live privacy tests. It intentionally does not print config values.

## Hosting
Install the Firebase CLI using the official instructions, then authenticate locally with an account authorized for the project. Confirm project and site before any deploy.

```bash
firebase login
firebase projects:list
firebase hosting:sites:list --project labtrace-ai-6bd20
```

If a site is missing, create it in the console or follow the official site setup instructions; do not accidentally create or deploy to another project. If the intended site is not the default project site, configure an explicit Hosting target before deploying.

```bash
firebase emulators:start --only hosting --project labtrace-ai-6bd20
```

Test direct navigation to /runs/LT-001 and /reports, browser refresh, missing routes and assets. Stop the emulator when finished. Once the build is approved and target verified:

```bash
firebase deploy --only hosting --project labtrace-ai-6bd20
```

Use the URL printed by the CLI; do not claim the expected project domain is live before testing it. The provided firebase.json serves only dist, rewrites SPA routes to index.html, and adds conservative headers. It does not add a service worker or offline shell caching. Do not add restrictive CSP or cross-origin isolation blindly: validate Firebase and reCAPTCHA dependencies first.

## Fresh-profile release acceptance
- Verify production HTTPS, actual App Check protected cloud call, explicit exact-payload consent, real inference-source metadata.
- Verify actual SDK ONLY_ON_DEVICE text, multimodal, structured output and offline tests on an eligible Chrome device; never simulate successful inference. If unavailable, show blocked state.
- Verify no private raw payload reaches cloud on error or fallback; inspect full browser network capture, not only fetch interception.
- Test record save/reload, protocol snapshot immutability, photo upload/reload, review history, comparison and report export.
- Test offline record management after loading the page. Test offline cold reload separately if application-shell caching is implemented.
- Run a synthetic complete and incomplete Ohm's-law demonstration. Confirm documentation score is not described as scientific proof.
- Capture real demo and hosted URL, verify public access from a separate profile, verify submission requirements and deadline on the official challenge page.

## Official references
- https://firebase.google.com/docs/hosting/quickstart
- https://firebase.google.com/docs/hosting/full-config
- https://firebase.google.com/docs/hosting/default-site
- https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider
- https://firebase.google.com/docs/ai-logic/hybrid/web/get-started

No live release approval is implied by this document.
