# AI intelligence integration — parallel contribution

This additive module is deliberately independent of the Phase 3 database model and Firebase SDK transport. It contains draft-only semantic contracts, prompt builders, deterministic verification and synthetic fixture tests. It does **not** prove local inference or enable cloud transmission. Do not connect real records until the Phase 3 gateway privacy regressions pass.

## Phase 4: protocol draft
1. Read the local source file/text. Call buildProtocolExtractionPrompt(source).
2. Use the corrected gateway with ONLY_ON_DEVICE for private source material. A public protocol may use PREFER_ON_DEVICE only under the project's explicit data-classification and consent policy. If unavailable, offer manual entry; never silently route private source to cloud.
3. Call parseProtocolDraft(rawResponse, source). On failure show an unresolved draft/error, not a fabricated protocol.
4. Show source quotations beside each proposed field. The exact substring check rejects fabricated quotes but cannot prove the semantic claim. Human review must resolve all missing/incorrect numeric values and edit step descriptions before approval.
5. Translate approved steps to the database model, assign stable IDs, and persist an immutable approved version. No model-generated approval or identifiers.

## Phase 5: evidence
1. Present only the selected local evidence Blob (PNG/JPEG) to the corrected gateway, using ONLY_ON_DEVICE and the instrumentExtractionPrompt. Use actual SDK structured output when supported, and apply InstrumentExtractionSchema regardless.
2. Parse using parseModelJson(InstrumentExtractionSchema, responseText). Do not fabricate a result if the local model is blocked. Keep unreadable readings null.
3. Persist extraction as a proposed fact linked to the specific evidence ID and run/step. Never overwrite the original observation.
4. Use compareInstrumentEvidence only after the user links the image to the same observation and supplies protocol-defined comparison tolerance. Units normalize deterministically. A resistance-mode photo is not automatically the resistance inferred from a different voltage/current trial.
5. Map discrepancies and unreadable evidence to open findings. Preserve evidence links, human review and actual inference metadata. No automatic correction.
6. Use assessOhmTrial per paired measurement with the run's approved nominal resistance and tolerance. Keep consistency separate from documentation completeness. No claims of calibration, safety or scientific certification.

## Phase 7/8: minimized reports
Use buildReportNarrativePrompt only on a schema-validated, deliberately minimized summary: derived counts, aggregate results, categorized findings and review status. Do not include photos, raw notes, original protocol text or direct identifiers. Preview the final exact request, obtain user approval bound to it, then use ONLY_IN_CLOUD. The builder itself grants no consent. A deterministic report must remain available without cloud access.

## Verification
Run npm ci, npm run typecheck, npm test and npm run build after integration. The new tests in src/tests/intelligenceModules.test.ts are synthetic contract and math tests, not real model inference. Continue T03–T06 and T09 as blocked until real SDK execution is demonstrated. Do not claim model accuracy from fixtures.

## Integration boundary
No existing files, package dependencies, database interfaces, UI components, Firebase configuration or main branch were modified by this contribution. The production gateway fix and browser integration remain Antigravity's responsibility. Use the functions from src/features/intelligence/index.ts and map their results explicitly into the final Phase 3 domain types.
