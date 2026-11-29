import { FirebaseTestHarness } from './harness';
import { getModelForMode, InferenceMode } from './firebase';

const harness = new FirebaseTestHarness();

// Sample image blob cache
let activeImageBlob: Blob | null = null;

// DOM Elements
const systemStatusBadge = document.getElementById('system-status')!;
const modelStatusBadge = document.getElementById('model-status')!;
const downloadProgressWrapper = document.getElementById('download-progress-wrapper')!;
const downloadProgressBar = document.getElementById('download-progress-bar')!;
const downloadProgressText = document.getElementById('download-progress-text')!;
const testTableBody = document.getElementById('test-table-body')!;
const telemetryTableBody = document.getElementById('telemetry-table-body')!;
const imagePreview = document.getElementById('image-preview') as HTMLImageElement;
const extractionOutput = document.getElementById('extraction-output')!;
const rawOutput = document.getElementById('raw-output')!;

// Load default sample multimeter image
async function loadDefaultSampleImage() {
  try {
    const res = await fetch('/sample-multimeter.png');
    if (res.ok) {
      activeImageBlob = await res.blob();
      imagePreview.src = '/sample-multimeter.png';
      imagePreview.style.display = 'block';
    }
  } catch (e) {
    console.warn('Could not load default sample image:', e);
  }
}

function renderState() {
  // 1. System status badge
  if (harness.system.status === 'INITIALIZED') {
    systemStatusBadge.className = 'status-pill pass';
    systemStatusBadge.textContent = `Firebase: Initialized (${harness.system.config.projectId})`;
  } else if (harness.system.status === 'CONFIG_STANDBY') {
    systemStatusBadge.className = 'status-pill warning';
    systemStatusBadge.textContent = 'Firebase: Config Standby (.env.local)';
  } else {
    systemStatusBadge.className = 'status-pill error';
    systemStatusBadge.textContent = 'Firebase: Error';
  }

  // 2. Download progress
  if (harness.modelDownloadProgress !== null && harness.modelDownloadProgress < 1) {
    downloadProgressWrapper.style.display = 'block';
    const pct = Math.round(harness.modelDownloadProgress * 100);
    downloadProgressBar.style.width = `${pct}%`;
    downloadProgressText.textContent = `Downloading Gemini Nano weights: ${pct}%`;
  } else {
    downloadProgressWrapper.style.display = 'none';
  }

  // 3. Test results table
  testTableBody.innerHTML = '';
  harness.results.forEach((test) => {
    const tr = document.createElement('tr');
    tr.className = `test-row test-${test.status.toLowerCase()}`;

    const badgeClass =
      test.status === 'PASS'
        ? 'badge-pass'
        : test.status === 'PROVISIONAL_PASS'
        ? 'badge-provisional'
        : test.status === 'PARTIAL'
        ? 'badge-partial'
        : test.status === 'BLOCKED'
        ? 'badge-blocked'
        : test.status === 'RUNNING'
        ? 'badge-running'
        : test.status === 'FAIL'
        ? 'badge-fail'
        : 'badge-pending';

    tr.innerHTML = `
      <td><strong>${test.id}</strong></td>
      <td>${test.name}</td>
      <td><span class="badge ${badgeClass}">${test.status}</span></td>
      <td><code>${test.requestedMode || '-'}</code></td>
      <td><code>${test.actualSource || '-'}</code></td>
      <td>${test.durationMs !== undefined ? `${test.durationMs} ms` : '-'}</td>
      <td class="evidence-cell">${test.evidence || test.error || '-'}</td>
    `;
    testTableBody.appendChild(tr);
  });

  // 4. Telemetry table
  telemetryTableBody.innerHTML = '';
  harness.telemetry.slice(0, 15).forEach((t) => {
    const tr = document.createElement('tr');
    const outcomeBadge =
      t.outcome === 'SUCCESS' ? 'badge-pass' : t.outcome === 'FAIL_CLOSED' ? 'badge-warning' : 'badge-fail';
    tr.innerHTML = `
      <td>${new Date(t.timestamp).toLocaleTimeString()}</td>
      <td><strong>${t.task}</strong></td>
      <td><code>${t.requestedMode}</code></td>
      <td><span class="source-tag">${t.actualSource}</span></td>
      <td>${t.durationMs} ms</td>
      <td><span class="badge ${outcomeBadge}">${t.outcome}</span></td>
      <td class="evidence-cell">${t.details}</td>
    `;
    telemetryTableBody.appendChild(tr);
  });
}

harness.onStateChange = renderState;

// Event Listeners
document.getElementById('btn-check-readiness')?.addEventListener('click', async () => {
  const diag = await harness.checkDeviceModelReadiness();
  modelStatusBadge.className = diag.available ? 'status-pill pass' : 'status-pill warning';
  modelStatusBadge.textContent = `Gemini Nano: ${diag.status}`;
  rawOutput.textContent = `Diagnostic result:\n${JSON.stringify(diag, null, 2)}`;
});

document.getElementById('btn-init-model')?.addEventListener('click', async () => {
  try {
    rawOutput.textContent = 'Initializing on-device model via initializeDeviceModel()...';
    const model = getModelForMode(harness.system, InferenceMode.ONLY_ON_DEVICE);
    await model.initializeDeviceModel((p: number) => {
      harness.modelDownloadProgress = p;
      renderState();
    });
    rawOutput.textContent = 'On-device model initialized successfully.';
  } catch (err: any) {
    rawOutput.textContent = `Model initialization note: ${err?.message || err}`;
  }
});

document.getElementById('btn-run-t04')?.addEventListener('click', async () => {
  rawOutput.textContent = 'Executing T04: ONLY_ON_DEVICE text inference...';
  const res = await harness.runT04();
  rawOutput.textContent = `T04 Output:\n${res.output || res.evidence || res.error}`;
});

document.getElementById('btn-run-t05-t06')?.addEventListener('click', async () => {
  if (!activeImageBlob) {
    alert('Please upload or load a sample multimeter image first.');
    return;
  }
  rawOutput.textContent = 'Executing T05 & T06: Multimodal image extraction + Zod schema validation...';
  const { t05, t06 } = await harness.runT05_T06(activeImageBlob);
  extractionOutput.textContent = t06.output
    ? JSON.stringify(t06.output, null, 2)
    : `Extraction failed/blocked:\n${t06.error || t05.error}`;
  rawOutput.textContent = `Raw Model Text:\n${t05.output || t05.evidence || t05.error}`;
});

document.getElementById('btn-run-t07')?.addEventListener('click', async () => {
  const summary = 'Run LT-001 (Ohm Law, nominal 220 ohm): 2 valid pairs, delta -0.22 ohm';
  rawOutput.textContent = 'Computing SHA-256 payload hash and binding explicit user consent for T07...';
  const payloadHash = await harness.computePayloadHash(summary);
  harness.approvedConsentPayloadHash = payloadHash;
  rawOutput.textContent = `User consent bound to payload hash: ${payloadHash}\nExecuting T07: ONLY_IN_CLOUD report narrative...`;
  const res = await harness.runT07(summary, payloadHash);
  rawOutput.textContent = `T07 Output:\n${res.output || res.evidence || res.error}`;
});

document.getElementById('btn-run-t08')?.addEventListener('click', async () => {
  rawOutput.textContent = 'Executing T08: PREFER_ON_DEVICE SDK automatic cloud fallback...';
  const res = await harness.runT08();
  rawOutput.textContent = `T08 Fallback Evidence:\n${res.evidence || res.error}`;
});

document.getElementById('btn-run-t10')?.addEventListener('click', async () => {
  rawOutput.textContent = 'Executing T10: Private data fail-closed integrity (proves zero network transmission)...';
  const res = await harness.runT10();
  rawOutput.textContent = `T10 Fail-Closed Result:\n${res.evidence}`;
});

document.getElementById('btn-run-all')?.addEventListener('click', async () => {
  rawOutput.textContent = 'Running all mandatory tests T01 to T12...';
  await harness.runAllTests(activeImageBlob || undefined);
  rawOutput.textContent = 'Batch execution complete. See results matrix and telemetry log below.';
});

// Image Upload
const imageUploadInput = document.getElementById('image-upload') as HTMLInputElement;
imageUploadInput?.addEventListener('change', (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) {
    activeImageBlob = file;
    const url = URL.createObjectURL(file);
    imagePreview.src = url;
    imagePreview.style.display = 'block';
  }
});

// Sample Buttons
document.getElementById('btn-load-clear-sample')?.addEventListener('click', async () => {
  const res = await fetch('/sample-multimeter.png');
  activeImageBlob = await res.blob();
  imagePreview.src = '/sample-multimeter.png';
  imagePreview.style.display = 'block';
});

document.getElementById('btn-load-unreadable-sample')?.addEventListener('click', async () => {
  const res = await fetch('/sample-multimeter-unreadable.png');
  activeImageBlob = await res.blob();
  imagePreview.src = '/sample-multimeter-unreadable.png';
  imagePreview.style.display = 'block';
});

// Concealed Local Debug Token State (Never exposed in screenshots or reports)
let activeDebugTokenSecret = '';
let isTokenRevealed = false;

// Concealed Reveal & Copy Controls
const activeTokenDisplay = document.getElementById('active-debug-token');
const toggleRevealBtn = document.getElementById('btn-toggle-reveal-token');

toggleRevealBtn?.addEventListener('click', () => {
  isTokenRevealed = !isTokenRevealed;
  if (activeTokenDisplay) {
    activeTokenDisplay.textContent = isTokenRevealed
      ? activeDebugTokenSecret
      : '••••••••-••••-••••-••••-••••••••••••';
  }
  if (toggleRevealBtn) {
    toggleRevealBtn.textContent = isTokenRevealed ? 'Conceal' : 'Show';
  }
});

document.getElementById('btn-copy-debug-token')?.addEventListener('click', () => {
  if (activeDebugTokenSecret) {
    navigator.clipboard.writeText(activeDebugTokenSecret).then(() => {
      const btn = document.getElementById('btn-copy-debug-token');
      if (btn) {
        const originalText = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => {
          btn.textContent = originalText;
        }, 2000);
      }
    });
  }
});

// Config Form Submission
document.getElementById('btn-save-config')?.addEventListener('click', () => {
  const apiKey = (document.getElementById('cfg-api-key') as HTMLInputElement).value.trim();
  const projectId = (document.getElementById('cfg-project-id') as HTMLInputElement).value.trim();
  const appId = (document.getElementById('cfg-app-id') as HTMLInputElement).value.trim();
  const debugToken = (document.getElementById('cfg-debug-token') as HTMLInputElement).value.trim();
  const recaptchaKey = (document.getElementById('cfg-recaptcha-key') as HTMLInputElement)?.value.trim();

  if (apiKey && projectId && appId) {
    harness.reconfigure({
      apiKey,
      projectId,
      appId,
      appCheckDebugToken: debugToken || undefined,
      reCaptchaEnterpriseSiteKey: recaptchaKey || undefined,
    });
    alert('Firebase configuration updated and re-initialized.');
  } else {
    alert('Please fill out API Key, Project ID, and App ID.');
  }
});

// Initialize on load
loadDefaultSampleImage().then(() => {
  renderState();

  // Populate config fields if present
  if (harness.system.config) {
    const cfg = harness.system.config;
    if (cfg.apiKey) (document.getElementById('cfg-api-key') as HTMLInputElement).value = cfg.apiKey;
    if (cfg.projectId) (document.getElementById('cfg-project-id') as HTMLInputElement).value = cfg.projectId;
    if (cfg.appId) (document.getElementById('cfg-app-id') as HTMLInputElement).value = cfg.appId;
    if (cfg.appCheckDebugToken) {
      activeDebugTokenSecret = cfg.appCheckDebugToken;
      // Concealed by default to prevent visual leakage in screenshots
      const displayElem = document.getElementById('active-debug-token');
      if (displayElem) displayElem.textContent = '••••••••-••••-••••-••••-••••••••••••';
    }
    if (cfg.reCaptchaEnterpriseSiteKey) {
      const recaptchaElem = document.getElementById('cfg-recaptcha-key') as HTMLInputElement;
      if (recaptchaElem) recaptchaElem.value = cfg.reCaptchaEnterpriseSiteKey;
    }
  }

  harness.checkDeviceModelReadiness().then((diag) => {
    modelStatusBadge.className = diag.available ? 'status-pill pass' : 'status-pill warning';
    modelStatusBadge.textContent = `Gemini Nano: ${diag.status}`;
  });
});
