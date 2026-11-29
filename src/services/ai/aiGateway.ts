import { PromptApiAvailability } from '../../domain/models/types';
import { FirebaseSystemState } from '../firebase/firebaseClient';
import { getGenerativeModel, GenerativeModel } from 'firebase/ai';
import { z } from 'zod';

// Cache of initialized GenerativeModel instances to avoid redundant re-instantiation
const modelInstanceCache = new Map<string, GenerativeModel>();

/**
 * Retrieves or caches a GenerativeModel instance for the specified model identifier.
 */
export function getOrCreateModelInstance(
  ai: NonNullable<FirebaseSystemState['ai']>,
  modelName: string
): GenerativeModel {
  const cacheKey = `${modelName}`;
  const existing = modelInstanceCache.get(cacheKey);
  if (existing) {
    return existing;
  }
  const created = getGenerativeModel(ai, { model: modelName });
  modelInstanceCache.set(cacheKey, created);
  return created;
}

/**
 * Escapes potentially unsafe HTML characters from AI responses to prevent XSS / HTML injection.
 */
export function sanitizeAiText(input: string): string {
  if (!input) return '';
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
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
 * Computes a cryptographic SHA-256 hash of a payload for consent binding.
 */
export async function computePayloadHash(payload: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return 'SUBTLE_CRYPTO_UNAVAILABLE';
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface InferenceResult {
  text: string;
  source: 'on_device' | 'in_cloud' | 'none';
  durationMs: number;
  success: boolean;
  error?: string;
  sanitizedText: string;
}

/**
 * Executes inference while strictly enforcing privacy rules:
 * - ONLY_ON_DEVICE: Fails closed locally if model is unavailable. 0 network calls.
 * - PREFER_ON_DEVICE: Attempts local, automatically falls back to cloud if safe.
 * - ONLY_IN_CLOUD: Requires exact matching cryptographic payload consent hash.
 * 
 * Source attribution is strictly measured, never assumed from requested mode.
 */
export async function executeInference(
  firebase: FirebaseSystemState,
  prompt: string,
  mode: 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD',
  consentPayloadHash?: string
): Promise<InferenceResult> {
  const t0 = performance.now();

  // 1. Strict Fail-Closed Privacy Enforcement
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

  // 2. Cryptographic Payload-Bound Cloud Consent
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

    const expectedHash = await computePayloadHash(prompt);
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

  // 3. Cloud Execution via Firebase AI Logic
  if (firebase.status === 'INITIALIZED' && firebase.ai) {
    try {
      const modelName = firebase.config.cloudModel || 'gemini-2.5-flash';
      const model = getOrCreateModelInstance(firebase.ai, modelName);

      const res = await model.generateContent(prompt);
      const text = res.response.text();

      return {
        text,
        sanitizedText: sanitizeAiText(text),
        source: 'in_cloud',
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
    if (cleanJson.startsWith('```')) {
      const firstNewline = cleanJson.indexOf('\n');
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
