import { PromptApiAvailability } from '../../domain/models/types';
import { FirebaseSystemState } from '../firebase/firebaseClient';
import { getGenerativeModel, GenerativeModel, InferenceMode } from 'firebase/ai';
import { z } from 'zod';

export { InferenceMode };

/**
 * Authoritative classification for prompt payloads to enforce privacy boundaries.
 * - private_raw_data: Raw bench measurements. Strictly barred from cloud-capable modes.
 * - public_protocol: Published, non-sensitive protocol definitions.
 * - synthetic_demo: Synthetic or simulated benchmark payloads.
 * - approved_sanitized_summary: Aggregated, de-identified summaries explicitly approved by user.
 */
export type PayloadClassification =
  | 'private_raw_data'
  | 'public_protocol'
  | 'synthetic_demo'
  | 'approved_sanitized_summary';

// Cache of initialized GenerativeModel instances keyed by `${ai.app.name}:${mode}:${modelName}`
const modelInstanceCache = new Map<string, GenerativeModel>();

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
 * Follows official Prompt API documentation returning the 4 authoritative states:
 * "available" | "downloadable" | "downloading" | "unavailable"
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

    // Map Chrome Prompt API status to the 4 standard authoritative states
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
 * Executes inference while strictly enforcing privacy rules:
 * - ONLY_ON_DEVICE: Fails closed locally if model is unavailable. 0 network calls.
 *   Never instantiates or invokes a cloud-configured model.
 * - PREFER_ON_DEVICE: Attempts local first. Private raw data is strictly barred from cloud-capable modes.
 *   Fallback to cloud strictly requires explicit user consent hash over sanitized summary.
 * - ONLY_IN_CLOUD: Private raw data is strictly barred. Requires exact matching cryptographic payload consent hash.
 * 
 * Source attribution is strictly obtained from SDK metadata; missing or unrecognized metadata is reported as "unknown".
 */
export async function executeInference(
  firebase: FirebaseSystemState,
  prompt: string,
  mode: 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD',
  consentPayloadHash?: string,
  payloadType: PayloadClassification = 'private_raw_data',
  overrideModelName?: string
): Promise<InferenceResult> {
  const t0 = performance.now();
  const modelName = overrideModelName || firebase.config.cloudModel || 'gemini-2.5-flash';

  // 1. Strict Fail-Closed Rule: Private raw bench data is strictly barred from cloud-capable modes
  if (payloadType === 'private_raw_data' && (mode === 'PREFER_ON_DEVICE' || mode === 'ONLY_IN_CLOUD')) {
    return {
      text: '',
      sanitizedText: '',
      source: 'none',
      durationMs: Math.round(performance.now() - t0),
      success: false,
      error: 'Privacy violation: Raw benchmark data (private_raw_data) is barred from cloud-capable inference modes (PREFER_ON_DEVICE, ONLY_IN_CLOUD). Must use ONLY_ON_DEVICE.',
    };
  }

  // 2. Strict Fail-Closed Rule for ONLY_ON_DEVICE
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

    // In a supported browser with LanguageModel available, attempt local Prompt API execution
    try {
      if (typeof (window as any).LanguageModel?.create === 'function') {
        const session = await (window as any).LanguageModel.create();
        const text = await session.prompt(prompt);
        session.destroy?.();
        return {
          text,
          sanitizedText: sanitizeAiText(text),
          source: 'on_device',
          durationMs: Math.round(performance.now() - t0),
          success: true,
        };
      }
    } catch (localErr: any) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: `Local LanguageModel execution failed: ${localErr?.message || localErr}`,
      };
    }

    return {
      text: '',
      sanitizedText: '',
      source: 'none',
      durationMs: Math.round(performance.now() - t0),
      success: false,
      error: 'Prompt API detected as available but session creation is not supported.',
    };
  }

  // 3. Fallback Protection for PREFER_ON_DEVICE
  if (mode === 'PREFER_ON_DEVICE') {
    const ready = await checkPromptApiAvailability();
    if (ready.availability === 'available') {
      try {
        if (typeof (window as any).LanguageModel?.create === 'function') {
          const session = await (window as any).LanguageModel.create();
          const text = await session.prompt(prompt);
          session.destroy?.();
          return {
            text,
            sanitizedText: sanitizeAiText(text),
            source: 'on_device',
            durationMs: Math.round(performance.now() - t0),
            success: true,
          };
        }
      } catch {
        // Fall through to cloud fallback check below
      }
    }

    // Local model is unavailable: check whether cloud fallback was authorized via explicit consent
    if (!consentPayloadHash) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: 'PREFER_ON_DEVICE fallback to cloud requires explicit user consent hash to prevent transmitting unapproved raw records.',
      };
    }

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

    if (consentPayloadHash !== expectedHash) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: `Fallback consent mismatch: Approved hash does not match payload (${consentPayloadHash} != ${expectedHash}).`,
      };
    }
  }

  // 4. Cryptographic Payload-Bound Cloud Consent for ONLY_IN_CLOUD
  if (mode === 'ONLY_IN_CLOUD') {
    if (!consentPayloadHash) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: 'Explicit user consent hash is required for cloud execution.',
      };
    }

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

    if (consentPayloadHash !== expectedHash) {
      return {
        text: '',
        sanitizedText: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: `Consent mismatch: Approved hash does not match prompt payload (${consentPayloadHash} != ${expectedHash}).`,
      };
    }
  }

  // 5. Cloud Execution via Firebase AI Logic
  if (firebase.status === 'INITIALIZED' && firebase.ai) {
    try {
      const sdkMode =
        mode === 'PREFER_ON_DEVICE'
          ? InferenceMode.PREFER_ON_DEVICE
          : InferenceMode.ONLY_IN_CLOUD;
      const model = getOrCreateModelInstance(firebase.ai, modelName, sdkMode);

      const res = await model.generateContent(prompt);
      const text = res.response.text();
      const sdkSource = (res.response as any)?.inferenceSource;
      const actualSource: 'in_cloud' | 'on_device' | 'unknown' =
        sdkSource === 'in_cloud' || sdkSource === 'on_device'
          ? sdkSource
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
 * Safely extracts JSON from markdown blocks and validates with safeParse.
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
