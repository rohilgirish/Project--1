import { describe, it, expect, vi, beforeEach } from 'vitest';
import { initializeApp, getApps, deleteApp } from 'firebase/app';
import { getAI, GoogleAIBackend } from 'firebase/ai';
import { getToken } from 'firebase/app-check';
vi.mock('firebase/app-check', async (original) => ({ ...(await original<typeof import('firebase/app-check')>()), getToken: vi.fn() }));
import {
  executeInference,
  serializeCloudRequest,
  computePayloadHash,
  getOrCreateModelInstance,
  clearModelInstanceCache,
  consentGate,
  InferenceMode,
  PayloadClassification,
} from '../services/ai/aiGateway';
import { FirebaseSystemState } from '../services/firebase/firebaseClient';

describe('AI Gateway Security & Privacy Isolation Suite', () => {
  let app: any;
  let ai: any;

  beforeEach(async () => {
    clearModelInstanceCache();
    consentGate.revoke();
    vi.restoreAllMocks();
    vi.mocked(getToken).mockResolvedValue({ token: 'synthetic-test-attestation' });
    const existing = getApps();
    for (const a of existing) {
      await deleteApp(a);
    }
    app = initializeApp(
      {
        apiKey: 'AIzaFakeKeyForMockTesting',
        projectId: 'labtrace-test',
        appId: '1:1234567890:web:test-app-id',
      },
      'test-app'
    );
    ai = getAI(app, { backend: new GoogleAIBackend() });
  });

  const getMockFirebase = (): FirebaseSystemState => ({
    app,
    appCheck: {} as NonNullable<FirebaseSystemState['appCheck']>,
    ai,
    status: 'INITIALIZED',
    config: {
      projectId: 'labtrace-test',
      cloudModel: 'gemini-3.5-flash-lite',
    },
  });

  it('1. ONLY_ON_DEVICE strictly fails closed when Prompt API is unavailable (zero network/cloud calls)', async () => {
    const result = await executeInference(
      getMockFirebase(),
      'Bench voltage readings',
      'ONLY_ON_DEVICE',
      undefined,
      'private_raw_data'
    );
    expect(result.success).toBe(false);
    expect(result.source).toBe('none');
    expect(result.error).toContain('Private raw bench records strictly fail closed');
  });

  it('2. Bar private_raw_data from cloud-capable modes (PREFER_ON_DEVICE and ONLY_IN_CLOUD)', async () => {
    const resPrefer = await executeInference(
      getMockFirebase(),
      'V=5.0, I=22.7mA',
      'PREFER_ON_DEVICE',
      undefined,
      'private_raw_data'
    );
    expect(resPrefer.success).toBe(false);
    expect(resPrefer.error).toContain('Privacy violation: Private raw data');

    const resCloud = await executeInference(
      getMockFirebase(),
      'V=5.0, I=22.7mA',
      'ONLY_IN_CLOUD',
      undefined,
      'private_raw_data'
    );
    expect(resCloud.success).toBe(false);
    expect(resCloud.error).toContain('Privacy violation: Private raw data');
  });

  it('3. PREFER_ON_DEVICE requires one-use ConsentGrant from consentGate and rejects string hashes', async () => {
    const summary = 'Ohm Law Run LT-001: 220 Ohm, Delta -0.22 Ohm';
    const payloadType: PayloadClassification = 'approved_sanitized_summary';
    const modelName = 'gemini-3.5-flash-lite';

    // Without consent grant: must fail
    const noConsent = await executeInference(
      getMockFirebase(),
      summary,
      'PREFER_ON_DEVICE',
      undefined,
      payloadType,
      modelName
    );
    expect(noConsent.success).toBe(false);
    expect(noConsent.error).toContain('requires explicit one-use user ConsentGrant');

    // Passing legacy string hash: must be rejected
    const stringHashAttempt = await executeInference(
      getMockFirebase(),
      summary,
      'PREFER_ON_DEVICE',
      'legacy-hash-string' as any,
      payloadType,
      modelName
    );
    expect(stringHashAttempt.success).toBe(false);
    expect(stringHashAttempt.error).toContain('requires explicit one-use user ConsentGrant');

    // With genuine one-use ConsentGrant: succeeds
    const modelInstance = getOrCreateModelInstance(ai, modelName, InferenceMode.PREFER_ON_DEVICE);
    vi.spyOn(modelInstance, 'initializeDeviceModel').mockResolvedValue(undefined);
    vi.spyOn(modelInstance, 'generateContent').mockResolvedValue({
      response: {
        text: () => 'Cloud response text',
        inferenceSource: 'in_cloud',
      } as any,
    } as any);

    const prep = await consentGate.prepare(
      { dataClass: 'minimized_summary', mode: 'PREFER_ON_DEVICE' },
      serializeCloudRequest(summary, modelName, 'labtrace-test')
    );
    const grant = consentGate.approve(prep.id);

    const result = await executeInference(
      getMockFirebase(),
      summary,
      'PREFER_ON_DEVICE',
      grant,
      payloadType,
      modelName
    );
    expect(result.success).toBe(true);

    // Replay attack / reuse of consumed grant: strictly rejected
    const replayResult = await executeInference(
      getMockFirebase(),
      summary,
      'PREFER_ON_DEVICE',
      grant,
      payloadType,
      modelName
    );
    expect(replayResult.success).toBe(false);
    expect(replayResult.error).toContain('Consent gate error');
  });

  it('4. ONLY_IN_CLOUD strictly requires matching one-use ConsentGrant bound to exact payload', async () => {
    const payload = 'Synthesized test protocol summary';
    const payloadType: PayloadClassification = 'synthetic_demo';
    const modelName = 'gemini-3.5-flash-lite';

    const prep = await consentGate.prepare(
      { dataClass: 'synthetic', mode: 'ONLY_IN_CLOUD' },
      serializeCloudRequest(payload, modelName, 'labtrace-test')
    );
    const grant = consentGate.approve(prep.id);

    // Mismatched / tampered payload
    const tampered = await executeInference(
      getMockFirebase(),
      payload + ' modified',
      'ONLY_IN_CLOUD',
      grant,
      payloadType,
      modelName
    );
    expect(tampered.success).toBe(false);
    expect(tampered.error).toContain('Consent gate error');
  });

  it('5. Source attribution strictly defaults to "unknown" when inferenceSource is absent or unrecognized', async () => {
    const summary = 'Sanitized Summary';
    const payloadType: PayloadClassification = 'approved_sanitized_summary';
    const modelName = 'gemini-3.5-flash-lite';

    const prep = await consentGate.prepare(
      { dataClass: 'minimized_summary', mode: 'ONLY_IN_CLOUD' },
      serializeCloudRequest(summary, modelName, 'labtrace-test')
    );
    const grant = consentGate.approve(prep.id);

    const modelInstance = getOrCreateModelInstance(ai, modelName, InferenceMode.ONLY_IN_CLOUD);
    vi.spyOn(modelInstance, 'generateContent').mockResolvedValue({
      response: {
        text: () => 'AI Result',
        // No inferenceSource property
      } as any,
    } as any);

    const result = await executeInference(
      getMockFirebase(),
      summary,
      'ONLY_IN_CLOUD',
      grant,
      payloadType,
      modelName
    );

    expect(result.success).toBe(true);
    expect(result.source).toBe('unknown'); // Never defaults to 'in_cloud' or 'on_device'!
  });

  it('6. Source attribution correctly records "in_cloud" and "on_device" when provided by SDK', async () => {
    const summary = 'Sanitized Summary 2';
    const payloadType: PayloadClassification = 'approved_sanitized_summary';
    const modelName = 'gemini-3.5-flash-lite';

    const prep = await consentGate.prepare(
      { dataClass: 'minimized_summary', mode: 'ONLY_IN_CLOUD' },
      serializeCloudRequest(summary, modelName, 'labtrace-test')
    );
    const grant = consentGate.approve(prep.id);

    const modelInstance = getOrCreateModelInstance(ai, modelName, InferenceMode.ONLY_IN_CLOUD);
    vi.spyOn(modelInstance, 'generateContent').mockResolvedValue({
      response: {
        text: () => 'Cloud Result',
        inferenceSource: 'in_cloud',
      } as any,
    } as any);

    const result = await executeInference(
      getMockFirebase(),
      summary,
      'ONLY_IN_CLOUD',
      grant,
      payloadType,
      modelName
    );

    expect(result.success).toBe(true);
    expect(result.source).toBe('in_cloud');
  });

  it('blocks missing App Check before invoking cloud model', async () => {
    const prompt = 'Synthetic aggregate';
    const p = await consentGate.prepare({dataClass:'synthetic',mode:'ONLY_IN_CLOUD'}, serializeCloudRequest(prompt,'gemini-3.5-flash-lite','labtrace-test'));
    const result = await executeInference({...getMockFirebase(),appCheck:null},prompt,'ONLY_IN_CLOUD',consentGate.approve(p.id),'synthetic_demo');
    expect(result.success).toBe(false);
    expect(result.error).toContain('App Check');
  });

  it('blocks failed App Check attestation', async () => {
    vi.mocked(getToken).mockRejectedValueOnce(new Error('Attestation failed'));
    const prompt = 'Synthetic aggregate';
    const p = await consentGate.prepare({dataClass:'synthetic',mode:'ONLY_IN_CLOUD'}, serializeCloudRequest(prompt,'gemini-3.5-flash-lite','labtrace-test'));
    const result = await executeInference(getMockFirebase(),prompt,'ONLY_IN_CLOUD',consentGate.approve(p.id),'synthetic_demo');
    expect(result.success).toBe(false);
    expect(result.error).toContain('Attestation failed');
  });

  it('rejects a changed model identifier after approval', async () => {
    const prompt = 'Synthetic aggregate';
    const p = await consentGate.prepare({dataClass:'synthetic',mode:'ONLY_IN_CLOUD'}, serializeCloudRequest(prompt,'gemini-3.5-flash-lite','labtrace-test'));
    const result = await executeInference(getMockFirebase(),prompt,'ONLY_IN_CLOUD',consentGate.approve(p.id),'synthetic_demo','different-model');
    expect(result.success).toBe(false);
    expect(result.error).toContain('Consent gate error');
  });

  it('7. computePayloadHash fails closed if crypto.subtle is unavailable', async () => {
    const originalSubtle = globalThis.crypto?.subtle;
    try {
      Object.defineProperty(globalThis.crypto, 'subtle', {
        value: undefined,
        configurable: true,
      });

      await expect(computePayloadHash('test')).rejects.toThrow(
        'Web Crypto API unavailable: Cannot compute cryptographic payload consent hash.'
      );
    } finally {
      Object.defineProperty(globalThis.crypto, 'subtle', {
        value: originalSubtle,
        configurable: true,
      });
    }
  });

  it('8. Model instance cache partitions models by app, mode, and modelName', () => {
    const appA = initializeApp(
      { apiKey: 'AIzaFakeKeyA', projectId: 'labtrace-test-a', appId: '1:1:web:a' },
      'appA'
    );
    const appB = initializeApp(
      { apiKey: 'AIzaFakeKeyB', projectId: 'labtrace-test-b', appId: '1:2:web:b' },
      'appB'
    );
    const aiA = getAI(appA, { backend: new GoogleAIBackend() });
    const aiB = getAI(appB, { backend: new GoogleAIBackend() });

    const model1 = getOrCreateModelInstance(aiA, 'gemini-3.5-flash-lite', InferenceMode.ONLY_IN_CLOUD);
    const model2 = getOrCreateModelInstance(aiA, 'gemini-3.5-flash-lite', InferenceMode.PREFER_ON_DEVICE);
    const model3 = getOrCreateModelInstance(aiB, 'gemini-3.5-flash-lite', InferenceMode.ONLY_IN_CLOUD);
    const model1Cached = getOrCreateModelInstance(aiA, 'gemini-3.5-flash-lite', InferenceMode.ONLY_IN_CLOUD);

    // Same app, mode, model returns cached instance
    expect(model1).toBe(model1Cached);
    // Different mode returns different instance
    expect(model1).not.toBe(model2);
    // Different app returns different instance
    expect(model1).not.toBe(model3);
  });
});
