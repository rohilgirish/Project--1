# labtrace. — Frontend prototype

A document-first laboratory workspace for undergraduate physics and electronics experiment documentation. No runtime dependencies, external fonts, analytics or remote services. Fonts use installed Source Serif 4, IBM Plex Sans, and IBM Plex Mono when available, with local system fallbacks.

## Run

Open `index.html` in Chrome, or serve the directory from a terminal:

```sh
python -m http.server 8000
```

Visit http://localhost:8000. The separate `LabTrace_Frontend.html` delivery is self-contained and can also be opened directly. The app uses local browser storage where available; the localhost route is preferable for stable origin-based storage.

## What works

- Navigation for overview, protocols, experiments, evidence library, review queue, compare runs, reports and settings.
- Create/edit voltage-current measurement protocols with version snapshots for existing runs; create new experiment runs.
- Enter paired measurements and calculate resistance, record equipment details and notes, add/delete trials.
- Add notes and upload PNG/JPEG/TXT evidence (1 MB/file, local storage quotas apply). Notes can be linked to a step; file uploads default to supporting evidence S4. No image extraction is performed.
- Deterministic checks of nominal resistance, required paired readings, instrument settings and supporting evidence. Review notes and acknowledgement history. Completeness is documentation coverage, not scientific reproducibility.
- Compare runs, export a JSON record/workspace, and print a report to PDF.
- Responsive sidebar and reduced-motion support; keyboard-visible focus; accessible labels; no network requests are needed by the app itself.

## Integration boundary

This is a frontend prototype with synthetic records, not a hackathon-ready hybrid AI app. It uses plain JavaScript/CSS so the team can review it without a build step. Port to React/TypeScript/Vite if the project uses that stack. No Firebase credentials, App Check, Gemini inference, Firestore, AI extraction, PWA/service worker or encryption are implemented. The Settings page clearly labels AI as disconnected and can check the browser model API if present. It does not simulate AI results or claim cloud fallback. Browser storage is unencrypted; do not use confidential real research records. Use the master development blueprint for Firebase runtime integration and production architecture.

Next: connect Firebase AI Logic through an inference service; separate private local-only data from permitted fallback; verify local and cloud execution from actual metadata; add schema-validated multimodal extraction, protocol parsing, evidence graph, IndexedDB/PWA and App Check. Keep deterministic rules as a baseline, not an LLM substitute.

## Verification

Syntax checked with Node.js; rendered and exercised in isolated Chromium using an in-memory browser-storage shim because file/localhost navigation was blocked in the test environment. Tested initial rendering, navigation, edit/save and validation, note attachment, report rendering, and storage writes. Real-origin persistence and file upload/print behavior require a normal-browser smoke test. No claims of end-to-end Firebase execution.
