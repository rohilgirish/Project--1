import { PromptApiAvailability } from '../../domain/models/types';
import { FirebaseSystemState } from '../firebase/firebaseClient';
import { getGenerativeModel, GenerativeModel, InferenceMode } from 'firebase/ai';
import { z } from 'zod';
import {
  createConsentGate,
  assessInferencePolicy,
  ConsentGrant,
  ConsentPreview,
  DataClass,
  RequestedMode,
  requestDigest,
} from '../../features/privacy/inferencePolicy';

export { InferenceMode, requestDigest };
export type { DataClass, RequestedMode, ConsentGrant, ConsentPreview };

export type PayloadClassification =
  | 'private_raw_data'
  | 'public_protocol'
  | 'synthetic_demo'
  | 'approved_sanitized_summary';

// Cache of initialized GenerativeModel instances keyed by `${ai.app.name}:${mode}:${modelName}`
const modelInstanceCache = new Map<string, GenerativeModel>();

/**
 * Global in-memory consent gate for one-use explicit cloud approvals.
 */
export const consentGate = createConsentGate();

/**
 * Clears the model instance cache (primarily used in testing).
 */
export function clearModelInstanceCache(): void {
  modelInstanceCache.clear();
}

/**
 * Retrieves or caches a GenerativeModel instance for the specified AI instance, model identifier, and inference mode.
 */
export function getOrCreateModelInstance(
  ai: NonNullable<FirebaseSystemState['ai']>,
  modelName: string,
  mode: InferenceMode
): GenerativeModel {
  const appName = ai.app?.name || 'default';
  const cacheKey = `${appName}:${mode}:${modelName}`;
  const existing = modelInstanceCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const options: any = { mode };
  if (mode === InferenceMode.ONLY_IN_CLOUD || mode === InferenceMode.PREFER_ON_DEVICE) {
    options.inCloudParams = { model: modelName };
  }
  if (mode === InferenceMode.ONLY_ON_DEVICE || mode === InferenceMode.PREFER_ON_DEVICE) {
    options.onDeviceParams = {};
  }

  const created = getGenerativeModel(ai, options);
  modelInstanceCache.set(cacheKey, created);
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
      rawResult = await (window as any).LanguageModel.availability();
    } else if (hasLegacyAi && typeof (window as any).ai.languageModel.availability === 'function') {
      rawResult = await (window as any).ai.languageModel.availability();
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
 * Computes a cryptographic SHA-256 hash of a payload bound to its classification type and model.
 * Fails closed by throwing an error if the Web Crypto API is unavailable.
 */
export async function computePayloadHash(
  prompt: string,
  payloadType: PayloadClassification = 'approved_sanitized_summary',
  modelName: string = 'gemini-2.5-flash'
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
 * Executes inference using genuine Firebase AI Logic Web SDK while enforcing privacy policies:
 * - ONLY_ON_DEVICE: Initialized with Firebase SDK ONLY_ON_DEVICE mode and initializeDeviceModel().
 *   Fails closed locally if Gemini Nano is not available on device. 0 network calls.
 * - PREFER_ON_DEVICE: Strictly bars raw bench data. Requires explicit one-use consent grant
 *   or matching cryptographic hash before invoking hybrid SDK model.
 * - ONLY_IN_CLOUD: Strictly bars raw bench data. Requires explicit one-use consent grant
 *   or matching cryptographic hash before invoking cloud SDK model.
 * 
 * Source attribution is strictly obtained from SDK response metadata; missing or unrecognized metadata
 * is recorded as "unknown" (never fabricated).
 */
export async function executeInference(
  firebase: FirebaseSystemState,
  prompt: string,
  mode: 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD',
  consentGrantOrHash?: ConsentGrant | string,
  payloadType: PayloadClassification = 'private_raw_data',
  overrideModelName?: string
): Promise<InferenceResult> {
  const t0 = performance.now();
  const modelName = overrideModelName || firebase.config.cloudModel || 'gemini-2.5-flash';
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

  // 2. Strict Fail-Closed Privacy Check for ONLY_ON_DEVICE:
  // If local Prompt API is not ready/available, fail closed immediately with zero network requests
  if (mode === 'ONLY_ON_DEVICE') {
    const ready = await checkPromptApiAvailability();
    if (ready.availability !== 'available') {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: `Local LanguageModel is "${ready.availability}". Private raw bench data strictly fails closed to prevent network transmission.`,
      };
    }
  }

  // 3. Consent Enforcement for Cloud-capable Modes
  if (policy.requiresConsent) {
    if (!consentGrantOrHash) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: mode === 'PREFER_ON_DEVICE'
          ? 'PREFER_ON_DEVICE fallback to cloud requires explicit user consent hash to prevent transmitting unapproved raw records.'
          : 'Explicit user consent hash is required for cloud execution.',
      };
    }

    if (typeof consentGrantOrHash === 'object' && 'id' in consentGrantOrHash) {
      // Consume one-use grant through the in-memory consent gate
      try {
        await consentGate.consume(consentGrantOrHash, { dataClass, mode }, prompt);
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
    } else {
      // Legacy / hash-based verification
      let expectedHash: string;
      try {
        expectedHash = await computePayloadHash(prompt, payloadType, modelName);
      } catch (cryptoErr: any) {
        return {
          text: '',
          sanitizedText: '',
          source: 'none',
          durationMs: Math.round(performance.now() - t0),
          success: false,
          error: cryptoErr?.message || 'Crypto failure',
        };
      }

      if (consentGrantOrHash !== expectedHash) {
        return {
          text: '',
          sanitizedText: '',
          source: 'none',
          durationMs: Math.round(performance.now() - t0),
          success: false,
          error: mode === 'PREFER_ON_DEVICE'
            ? `Fallback consent mismatch: Approved hash does not match payload (${consentGrantOrHash} != ${expectedHash}).`
            : `Consent mismatch: Approved hash does not match prompt payload (${consentGrantOrHash} != ${expectedHash}).`,
        };
      }
    }
  }

  // 3. Execution via genuine Firebase AI Logic Web SDK
  if (firebase.status === 'INITIALIZED' && firebase.ai) {
    try {
      if (mode === 'ONLY_ON_DEVICE') {
        const sdkModel = getOrCreateModelInstance(firebase.ai, modelName, InferenceMode.ONLY_ON_DEVICE);
        // User gesture / device model initialization as specified in official Firebase docs
        if (typeof sdkModel.initializeDeviceModel === 'function') {
          try {
            await sdkModel.initializeDeviceModel();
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

        const res = await sdkModel.generateContent(prompt);
        const text = res.response.text();
        const sdkSource = (res.response as any)?.inferenceSource;
        const actualSource = sdkSource === 'on_device' || sdkSource === 'in_cloud' ? sdkSource : 'unknown';

        return {
          text,
          sanitizedText: sanitizeAiText(text),
          source: actualSource,
          durationMs: Math.round(performance.now() - t0),
          success: true,
        };
      }

      // Hybrid PREFER_ON_DEVICE or Cloud ONLY_IN_CLOUD
      const sdkMode = mode === 'PREFER_ON_DEVICE' ? InferenceMode.PREFER_ON_DEVICE : InferenceMode.ONLY_IN_CLOUD;
      const sdkModel = getOrCreateModelInstance(firebase.ai, modelName, sdkMode);

      const res = await sdkModel.generateContent(prompt);
      const text = res.response.text();
      const sdkSource = (res.response as any)?.inferenceSource;
      const actualSource = sdkSource === 'in_cloud' || sdkSource === 'on_device' ? sdkSource : 'unknown';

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
    const ready = await checkPromptApiAvailability();
    return {
      text: '',
      sanitizedText: '',
      source: 'none',
      durationMs: Math.round(performance.now() - t0),
      success: false,
      error: `Local LanguageModel is "${ready.availability}". Private raw bench data strictly fails closed to prevent network transmission.`,
    };
  }

  return {
    text: '',
    sanitizedText: '',
    source: 'none',
    durationMs: Math.round(performance.now() - t0),
    success: false,
    error: 'Firebase AI Logic is not initialized with live credentials.',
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
