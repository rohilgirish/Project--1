import { PromptApiAvailability } from '../../domain/models/types';
import { FirebaseSystemState } from '../firebase/firebaseClient';
import { getGenerativeModel, GenerativeModel, InferenceMode, InferenceSource } from 'firebase/ai';
import { z } from 'zod';
import { getToken } from 'firebase/app-check';
import {
  createConsentGate,
  assessInferencePolicy,
  ConsentGrant,
  ConsentPreview,
  DataClass,
  InferenceIntent,
  RequestedMode,
  requestDigest,
} from '../../features/privacy/inferencePolicy';

export { InferenceMode, InferenceSource, requestDigest };
export type { DataClass, InferenceIntent, RequestedMode, ConsentGrant, ConsentPreview };

export type PayloadClassification =
  | 'private_raw_data'
  | 'public_protocol'
  | 'synthetic_demo'
  | 'approved_sanitized_summary';

// Cache of initialized GenerativeModel instances keyed by `${ai.app.name}:${mode}:${modelName}`
let modelInstanceCache = new WeakMap<NonNullable<FirebaseSystemState['ai']>, Map<string, GenerativeModel>>();
let initializedModels = new WeakSet<GenerativeModel>();

/**
 * Global in-memory consent gate for one-use explicit cloud approvals.
 */
export const consentGate = createConsentGate();

/**
 * Clears the model instance cache (primarily used in testing).
 */
export function clearModelInstanceCache(): void {
  modelInstanceCache = new WeakMap();
  initializedModels = new WeakSet();
}

/**
 * Retrieves or caches a GenerativeModel instance for the specified AI instance, model identifier, and inference mode.
 */
export function getOrCreateModelInstance(
  ai: NonNullable<FirebaseSystemState['ai']>,
  modelName: string,
  mode: InferenceMode,
  multimodal = false
): GenerativeModel {
  const cacheKey = JSON.stringify([mode, mode === InferenceMode.ONLY_ON_DEVICE ? 'local' : modelName, multimodal]);
  let cache = modelInstanceCache.get(ai);
  if (!cache) { cache = new Map(); modelInstanceCache.set(ai, cache); }
  const existing = cache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const options: any = { mode };
  if (mode === InferenceMode.ONLY_IN_CLOUD || mode === InferenceMode.PREFER_ON_DEVICE) {
    options.inCloudParams = { model: modelName };
  }
  if (mode === InferenceMode.ONLY_ON_DEVICE || mode === InferenceMode.PREFER_ON_DEVICE) {
    options.onDeviceParams = { createOptions: { expectedInputs: multimodal ? [{ type: 'text', languages: ['en'] }, { type: 'image' }] : [{ type: 'text', languages: ['en'] }] } };
  }

  const created = getGenerativeModel(ai, options);
  cache.set(cacheKey, created);
  return created;
}

/**
 * Strips dangerous HTML tags and script injections from AI outputs without double-escaping
 * text that is rendered safely by React text nodes.
 */
export function sanitizeAiText(input: string): string {
  if (!input) return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/javascript:[^"'\s]+/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
}

/**
 * Probes the Chrome Prompt API for on-device Gemini Nano availability.
 * Returns the 4 authoritative states: "available" | "downloadable" | "downloading" | "unavailable"
 */
export async function checkPromptApiAvailability(): Promise<{
  availability: PromptApiAvailability;
  detected: boolean;
  notes: string;
}> {
  if (typeof window === 'undefined') {
    return { availability: 'unavailable', detected: false, notes: 'Non-browser environment' };
  }

  const hasLanguageModel = typeof (window as any).LanguageModel !== 'undefined';
  const hasLegacyAi = typeof (window as any).ai?.languageModel !== 'undefined';

  if (!hasLanguageModel && !hasLegacyAi) {
    return {
      availability: 'unavailable',
      detected: false,
      notes: 'Prompt API not detected. Requires Chrome Desktop with on-device model flags enabled.',
    };
  }

  try {
    let rawResult: string = 'unavailable';

    if (hasLanguageModel && typeof (window as any).LanguageModel.availability === 'function') {
      rawResult = await (window as any).LanguageModel.availability({ expectedInputs: [{ type: 'text', languages: ['en'] }] });
    } else if (hasLegacyAi && typeof (window as any).ai.languageModel.availability === 'function') {
      rawResult = await (window as any).ai.languageModel.availability({ expectedInputs: [{ type: 'text', languages: ['en'] }] });
    }

    let normalized: PromptApiAvailability = 'unavailable';
    if (rawResult === 'available' || rawResult === 'readily') {
      normalized = 'available';
    } else if (rawResult === 'downloadable' || rawResult === 'after-download') {
      normalized = 'downloadable';
    } else if (rawResult === 'downloading') {
      normalized = 'downloading';
    } else {
      normalized = 'unavailable';
    }

    return {
      availability: normalized,
      detected: true,
      notes: `Prompt API reported raw status: "${rawResult}". Normalized to standard state: "${normalized}".`,
    };
  } catch (err: any) {
    return {
      availability: 'unavailable',
      detected: true,
      notes: `Error probing LanguageModel: ${err?.message || err}`,
    };
  }
}

/**
 * Text-specific probe for Chrome Prompt API availability.
 */
export async function checkPromptApiTextAvailability(): Promise<{
  availability: PromptApiAvailability;
  detected: boolean;
  notes: string;
}> {
  return checkPromptApiAvailability();
}

/**
 * Multimodal-specific probe for Chrome Prompt API availability.
 * Evaluates whether image inputs are supported on the device model.
 */
export async function checkPromptApiMultimodalAvailability(): Promise<{
  availability: PromptApiAvailability;
  detected: boolean;
  notes: string;
}> {
  if (typeof window === 'undefined') {
    return { availability: 'unavailable', detected: false, notes: 'Non-browser environment' };
  }

  const hasLanguageModel = typeof (window as any).LanguageModel !== 'undefined';
  const hasLegacyAi = typeof (window as any).ai?.languageModel !== 'undefined';

  if (!hasLanguageModel && !hasLegacyAi) {
    return {
      availability: 'unavailable',
      detected: false,
      notes: 'Prompt API not detected. Requires Chrome Desktop with on-device model and multimodal flags.',
    };
  }

  try {
    let rawResult: string = 'unavailable';
    const inputOpts = { expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }] };

    if (hasLanguageModel && typeof (window as any).LanguageModel.availability === 'function') {
      rawResult = await (window as any).LanguageModel.availability(inputOpts);
    } else if (hasLegacyAi && typeof (window as any).ai.languageModel.availability === 'function') {
      rawResult = await (window as any).ai.languageModel.availability(inputOpts);
    }

    let normalized: PromptApiAvailability = 'unavailable';
    if (rawResult === 'available' || rawResult === 'readily') {
      normalized = 'available';
    } else if (rawResult === 'downloadable' || rawResult === 'after-download') {
      normalized = 'downloadable';
    } else if (rawResult === 'downloading') {
      normalized = 'downloading';
    } else {
      normalized = 'unavailable';
    }

    return {
      availability: normalized,
      detected: true,
      notes: `Prompt API multimodal status: "${rawResult}". Normalized state: "${normalized}".`,
    };
  } catch (err: any) {
    return {
      availability: 'unavailable',
      detected: true,
      notes: `Multimodal capability not supported on current LanguageModel (${err?.message || err}).`,
    };
  }
}

/**
 * Explicit user-interaction initialization and download for on-device Gemini Nano.
 * Official Firebase AI Logic SDK workflow for PREFER_ON_DEVICE / ONLY_ON_DEVICE.
 */
export async function initializeOnDeviceModel(
  firebase: FirebaseSystemState,
  onProgress?: (progress: number) => void,
  multimodal = false
): Promise<{ success: boolean; error?: string }> {
  if (firebase.status !== 'INITIALIZED' || !firebase.ai) {
    return { success: false, error: 'Firebase AI Logic is not initialized.' };
  }

  try {
    const model = getOrCreateModelInstance(firebase.ai, 'gemini-nano', InferenceMode.ONLY_ON_DEVICE, multimodal);
    if (typeof (model as any).initializeDeviceModel === 'function') {
      await (model as any).initializeDeviceModel(onProgress);
      initializedModels.add(model);
      return { success: true };
    }
    return { success: false, error: 'initializeDeviceModel is not supported by current SDK runtime.' };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Utility helper to enforce strict operation timeouts and avoid indefinite loading.
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, operationName: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${operationName} timed out after ${timeoutMs / 1000}s. Please check your connection and try again.`));
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * Computes a cryptographic SHA-256 hash of a payload bound to its classification type and model.
 * Fails closed by throwing an error if the Web Crypto API is unavailable.
 */
export async function computePayloadHash(
  prompt: string,
  payloadType: PayloadClassification = 'approved_sanitized_summary',
  modelName: string = 'gemini-3.5-flash-lite'
): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API unavailable: Cannot compute cryptographic payload consent hash.');
  }
  const payloadString = `${payloadType}:${prompt}:${modelName}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(payloadString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface InferenceResult {
  text: string;
  source: 'on_device' | 'in_cloud' | 'unknown' | 'none';
  durationMs: number;
  success: boolean;
  error?: string;
  sanitizedText: string;
}

/**
 * Maps legacy payload classification string to DataClass.
 */
function mapToDataClass(classification: PayloadClassification): DataClass {
  switch (classification) {
    case 'private_raw_data':
      return 'private_raw';
    case 'public_protocol':
      return 'public_protocol';
    case 'synthetic_demo':
      return 'synthetic';
    case 'approved_sanitized_summary':
      return 'minimized_summary';
    default:
      return 'private_raw';
  }
}

/**
 * Prepares and previews a cloud inference request, returning a function to approve it via explicit user gesture.
 */
export function serializeCloudRequest(prompt: string, modelName = 'gemini-3.5-flash-lite', projectId = ''): string {
  return JSON.stringify({ projectId, model: modelName, content: prompt });
}

export async function requestCloudConsent(
  intent: InferenceIntent,
  exactRequest: string
): Promise<{ preview: ConsentPreview; approve: () => ConsentGrant }> {
  const preview = await consentGate.prepare(intent, exactRequest);
  return {
    preview,
    approve: () => consentGate.approve(preview.id),
  };
}

/**
 * Executes inference using genuine Firebase AI Logic Web SDK while enforcing privacy policies:
 * - ONLY_ON_DEVICE: Initialized with Firebase SDK ONLY_ON_DEVICE mode and initializeDeviceModel().
 *   Fails closed locally if Gemini Nano is not available on device. 0 network calls.
 * - PREFER_ON_DEVICE: Strictly bars raw bench data. Requires explicit one-use ConsentGrant
 *   from consentGate before invoking hybrid SDK model.
 * - ONLY_IN_CLOUD: Strictly bars raw bench data. Requires explicit one-use ConsentGrant
 *   from consentGate before invoking cloud SDK model.
 * 
 * Source attribution is strictly obtained from SDK response metadata (InferenceSource); missing or unrecognized metadata
 * is recorded as "unknown" (never fabricated or defaulted to PASS).
 */
export async function executeInference(
  firebase: FirebaseSystemState,
  content: string | Array<string | any>,
  mode: 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD',
  consentGrant?: ConsentGrant,
  payloadType: PayloadClassification = 'private_raw_data',
  overrideModelName?: string
): Promise<InferenceResult> {
  const t0 = performance.now();
  const modelName = overrideModelName || firebase.config.cloudModel || 'gemini-3.5-flash-lite';
  const dataClass = mapToDataClass(payloadType);

  // 1. Policy Assessment
  const policy = assessInferencePolicy({ dataClass, mode });
  if (!policy.allowed) {
    return {
      text: '',
      sanitizedText: '',
      source: 'none',
      durationMs: Math.round(performance.now() - t0),
      success: false,
      error: `Privacy violation: ${policy.reason}`,
    };
  }

  // Current cloud workflows only allow approved text; attachments stay local.
  if (policy.requiresConsent && typeof content !== 'string') {
    return { text: '', sanitizedText: '', source: 'none', durationMs: Math.round(performance.now() - t0), success: false, error: 'Cloud requests must be minimized text, not attachments.' };
  }
  const exactRequest = serializeCloudRequest(typeof content === 'string' ? content : JSON.stringify(content), modelName, firebase.config.projectId || '');
  const isImageRequest = Array.isArray(content) && content.some(p => p && typeof p === 'object' && p.inlineData);

  // 2. Strict Fail-Closed Privacy Check for ONLY_ON_DEVICE:
  // If local Prompt API is not ready/available, fail closed immediately with zero network requests
  if (mode === 'ONLY_ON_DEVICE') {
    const isMultimodal = Array.isArray(content) && content.some((p) => typeof p === 'object' && p.inlineData);
    const ready = isMultimodal
      ? await checkPromptApiMultimodalAvailability()
      : await checkPromptApiTextAvailability();

    if (ready.availability !== 'available') {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: `Local LanguageModel is "${ready.availability}". Private raw bench ${isMultimodal ? 'photographs' : 'records'} strictly fail closed to prevent network transmission.`,
      };
    }
  }

  // 3. Consent Enforcement for Cloud-capable Modes
  if (policy.requiresConsent) {
    if (!consentGrant || typeof consentGrant !== 'object' || !('id' in consentGrant)) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: mode === 'PREFER_ON_DEVICE'
          ? 'PREFER_ON_DEVICE fallback to cloud requires explicit one-use user ConsentGrant.'
          : 'Explicit one-use user ConsentGrant from consentGate is required for cloud execution. Hash-only bypass has been removed.',
      };
    }

    // Consume one-use grant through the in-memory consent gate
    try {
      await consentGate.consume(consentGrant, { dataClass, mode }, exactRequest);
    } catch (gateErr: any) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: `Consent gate error: ${gateErr?.message || gateErr}`,
      };
    }
  }

  // 4. Execution via genuine Firebase AI Logic Web SDK
  if (firebase.status === 'INITIALIZED' && firebase.ai) {
    try {
      if (mode === 'ONLY_ON_DEVICE') {
        const sdkModel = getOrCreateModelInstance(firebase.ai, modelName, InferenceMode.ONLY_ON_DEVICE, isImageRequest);
        // User gesture / device model initialization as specified in official Firebase docs
        if (!initializedModels.has(sdkModel)) {
          try {
            await sdkModel.initializeDeviceModel();
            initializedModels.add(sdkModel);
          } catch (devInitErr: any) {
            return {
              text: '',
              sanitizedText: '',
              source: 'none',
              durationMs: Math.round(performance.now() - t0),
              success: false,
              error: `Local on-device model initialization failed: ${devInitErr?.message || devInitErr}`,
            };
          }
        }

        const res = await sdkModel.generateContent(content as any);
        const text = res.response.text();
        const rawSource = (res.response as any)?.inferenceSource;
        const actualSource =
          rawSource === InferenceSource.ON_DEVICE
            ? 'on_device'
            : rawSource === InferenceSource.IN_CLOUD
            ? 'in_cloud'
            : 'unknown';

        if (actualSource !== 'on_device') {
          return { text: '', sanitizedText: '', source: actualSource, durationMs: Math.round(performance.now() - t0), success: false, error: 'On-device inference source was not verified.' };
        }
        return {
          text,
          sanitizedText: sanitizeAiText(text),
          source: actualSource,
          durationMs: Math.round(performance.now() - t0),
          success: true,
        };
      }

      // Cloud-capable operations require a real App Check token. Never log it.
      if (!firebase.appCheck) throw new Error('App Check is not initialized; cloud request blocked.');
      const attestation = await withTimeout(getToken(firebase.appCheck), 15000, 'App Check token acquisition');
      if (!attestation.token) throw new Error('App Check attestation unavailable; cloud request blocked.');
      // Hybrid PREFER_ON_DEVICE or Cloud ONLY_IN_CLOUD
      const sdkMode = mode === 'PREFER_ON_DEVICE' ? InferenceMode.PREFER_ON_DEVICE : InferenceMode.ONLY_IN_CLOUD;
      const sdkModel = getOrCreateModelInstance(firebase.ai, modelName, sdkMode);
      if (sdkMode === InferenceMode.PREFER_ON_DEVICE && !initializedModels.has(sdkModel)) {
        try { await sdkModel.initializeDeviceModel(); initializedModels.add(sdkModel); } catch { /* authorized fallback is allowed */ }
      }

      const res = await withTimeout(sdkModel.generateContent(content as any), 60000, 'Cloud inference request');
      const text = res.response.text();
      const rawSource = (res.response as any)?.inferenceSource;
      const actualSource =
        rawSource === InferenceSource.IN_CLOUD
          ? 'in_cloud'
          : rawSource === InferenceSource.ON_DEVICE
          ? 'on_device'
          : 'unknown';

      return {
        text,
        sanitizedText: sanitizeAiText(text),
        source: actualSource,
        durationMs: Math.round(performance.now() - t0),
        success: true,
      };
    } catch (err: any) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: err?.message || String(err),
      };
    }
  }

  // If Firebase AI is not initialized
  if (mode === 'ONLY_ON_DEVICE') {
    const isMultimodal = Array.isArray(content) && content.some((p) => typeof p === 'object' && p.inlineData);
    const ready = isMultimodal
      ? await checkPromptApiMultimodalAvailability()
      : await checkPromptApiTextAvailability();
    return {
      text: '',
      sanitizedText: '',
      source: 'none',
      durationMs: Math.round(performance.now() - t0),
      success: false,
      error: `Local LanguageModel is "${ready.availability}". Private raw bench ${isMultimodal ? 'photographs' : 'records'} strictly fail closed to prevent network transmission.`,
    };
  }

  return {
    text: '',
    sanitizedText: '',
    source: 'none',
    durationMs: Math.round(performance.now() - t0),
    success: false,
    error: 'Firebase AI Logic is not initialized with live credentials and App Check.',
  };
}

/**
 * Validates and extracts structured JSON output using Zod schemas.
 */
export function validateStructuredOutput<T>(
  schema: z.ZodType<T>,
  rawText: string
): { success: true; data: T } | { success: false; error: string } {
  try {
    let cleanJson = rawText.trim();
    const startTriple = cleanJson.indexOf('```');
    if (startTriple !== -1) {
      const firstNewline = cleanJson.indexOf('\n', startTriple);
      const lastTriple = cleanJson.lastIndexOf('```');
      if (firstNewline !== -1 && lastTriple > firstNewline) {
        cleanJson = cleanJson.substring(firstNewline + 1, lastTriple).trim();
      }
    }

    const parsed = JSON.parse(cleanJson);
    const result = schema.safeParse(parsed);
    if (result.success) {
      return { success: true, data: result.data };
    }
    return {
      success: false,
      error: `Schema validation failed: ${result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`,
    };
  } catch (err: any) {
    return {
      success: false,
      error: `JSON parsing failed: ${err?.message || err}`,
    };
  }
}
