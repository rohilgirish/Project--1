# Review, privacy, reporting and benchmark integration

This is an additive companion to the intelligence extraction contribution (PR #1). It does not modify Antigravity's gateway, database, UI or existing schemas. These are pure application modules and an in-memory consent guard; they are not a replacement for the production Firebase transport fix.

## Phase 6 — review
- Use allowedReviewActions and transitionReview from src/features/review/reviewEngine.ts.
- Inside one IndexedDB transaction, read current finding, verify expected revision, verify all evidence and correction revision references belong to the same run, write updated finding and append review event with unique ID/time. Reject duplicate event IDs. Never overwrite earlier events.
- Confirmed means an acknowledged issue, not corrected. Corrected requires a persisted correction revision. Dismissal requires rationale. Reopen creates another event.
- Keep original measurement and evidence history. Validate history when restoring/exporting. Client-side records are not tamper proof.

## Phase 7 — privacy
- Use assessInferencePolicy to deny cloud-capable modes for private raw data regardless of readiness. Classification comes from trusted application operation, never model response or arbitrary user toggle.
- Use createConsentGate for cloud-capable operations: prepare with complete serialized exact request (including actual prompt, attachments and inference configuration), display that exact request, call approve ONLY from explicit user confirmation, consume grant immediately before sending the unchanged request. Grant is one-use, short-lived and bound to intent and content. Revoke on cancellation or navigation. Do not retry cloud operations using the same grant.
- All fallback-capable modes require approval in this conservative policy, even synthetic data. For raw data use actual SDK ONLY_ON_DEVICE, never a cloud model. This helper does not implement Firebase transport or prove that no requests occur.
- Web Crypto absence must fail closed. Do not log request text, grants or raw evidence. Do not expose debug tokens. SDK actual source metadata only; absent metadata means unknown.
- Integration must bind exact serialized request to actual SDK content, not just hash a summary and then add hidden text. If that guarantee is unavailable, block cloud call.

## Phase 8 — reports
- Build passport from a persisted immutable run revision, approved protocol version, current findings and actual linked evidence IDs. Use buildPassport and keep its disclaimer visible.
- Keep documentation completeness separate from measurements within tolerance and outstanding findings. No checks = unknown completeness, not 100%.
- Use minimizePassport to allowlist only numeric aggregates for an optional cloud narrative. It does not itself grant permission or prove anonymization. Show final request in consent preview. Local deterministic report works without cloud.
- Compare via comparePassports. Delta is left minus right; percent delta uses right as reference. Different protocol versions return unavailable numeric comparisons. Same version is not sufficient proof of comparable conditions.

## Phase 9 — benchmarks
- Record actual executed, blocked and errored cases separately per inference route. Never treat blocked as negative or invent model responses.
- evaluateBenchmarks yields confusion counts, precision/recall/F1/accuracy, coverage and latency samples. A null metric means undefined, not zero.
- extractionAccuracy uses labeled ground-truth field judgments; traceabilityRatio requires actual relevant references.
- Synthetic fixture tests establish only contract/rule behavior. Real browser tests, SDK execution and privacy network capture remain required.

## Integration gates
Run npm ci, npm run typecheck, npm test, npm run build and browser tests after merging with Phase 3. Resolve model/schema mapping explicitly. No changes to main from this contribution. Keep local inference blockers T03–T06/T09 open until proven. Do not merge draft PRs without verification.
