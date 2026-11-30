# LabTrace AI — demo and submission draft

Working copy; replace bracketed runtime details only after verifying them.

## Project description
LabTrace AI is a local-first experimental record verification workspace for teaching laboratories. It helps students and reviewers connect an approved protocol to observations, instrument evidence, deterministic checks and human-reviewed findings. It is not a scientific certification tool.

The target hybrid workflow uses Firebase AI Logic for on-device semantic extraction of private evidence and cloud generation of explicitly approved minimized report narratives. A deterministic engine handles unit normalization, Ohm's law and tolerance checks. Private raw data must fail closed if local inference is unavailable. Actual on-device execution remains a release blocker until verified.

## Demo storyboard (target under 3 minutes)
- 0:00–0:20 — problem: missing or contradictory records make experimental review difficult. Open synthetic LT-001.
- 0:20–0:45 — extract a protocol draft from local text; show quotations and human approval. Show only real runtime output.
- 0:45–1:15 — complete a missing trial; show deterministic resistance calculation and separate documentation completeness.
- 1:15–1:45 — attach synthetic multimeter photograph and extract the visible reading locally. Show actual source metadata; demonstrate unreadable evidence if time permits.
- 1:45–2:10 — link evidence to an observation, flag discrepancy, and record reviewer rationale without overwriting the source.
- 2:10–2:35 — preview minimized cloud payload and explicitly approve; show actual cloud source and narrative.
- 2:35–2:55 — show the passport, comparison with LT-002 and privacy controls. End with disclaimer and repository link.

If on-device inference is blocked, do not fake the local step. Show the real blocked state, describe the limitation and demonstrate only verified features.

## Release checklist
- Public repository and owner-approved open-source license.
- Reproducible setup and build instructions.
- Real local text/image, structured response and offline inference evidence.
- Actual cloud request with App Check and safe fallback.
- Privacy negative tests and network evidence.
- Deployed URL tested on a fresh profile.
- Public demo link and submission text with honest limitations.
- No tokens, private data or misleading benchmark claims.
