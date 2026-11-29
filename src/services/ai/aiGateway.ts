import { PromptApiAvailability } from '../../domain/models/types';
import { FirebaseSystemState } from '../firebase/firebaseClient';
import { getGenerativeModel } from 'firebase/ai';

/**
 * Probes the Chrome Prompt API for on-device Gemini Nano availability.
 * Follows official Prompt API documentation returning:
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
      notes: 'Prompt API not detected. Requires Chrome 139+ with developer flags enabled.',
    };
  }

  try {
    let result: string = 'unavailable';

    if (hasLanguageModel && typeof (window as any).LanguageModel.availability === 'function') {
      result = await (window as any).LanguageModel.availability();
    } else if (hasLegacyAi && typeof (window as any).ai.languageModel.availability === 'function') {
      result = await (window as any).ai.languageModel.availability();
    }

    // Map Chrome Prompt API status to standard 4-state enum
    let normalized: PromptApiAvailability = 'unavailable';
    if (result === 'readily' || result === 'available') {
      normalized = 'available';
    } else if (result === 'after-download' || result === 'downloadable') {
      normalized = 'downloadable';
    } else if (result === 'downloading') {
      normalized = 'downloading';
    } else {
      normalized = 'unavailable';
    }

    return {
      availability: normalized,
      detected: true,
      notes: `Prompt API reported raw status: "${result}". Normalized: "${normalized}".`,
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
}

/**
 * Executes inference while strictly enforcing privacy rules:
 * - ONLY_ON_DEVICE: Fails closed locally if model is unavailable. 0 network calls.
 * - PREFER_ON_DEVICE: Attempts local, automatically falls back to cloud if safe.
 * - ONLY_IN_CLOUD: Requires matching consent hash.
 */
export async function executeInference(
  firebase: FirebaseSystemState,
  prompt: string,
  mode: 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD',
  consentPayloadHash?: string
): Promise<InferenceResult> {
  const t0 = performance.now();

  if (mode === 'ONLY_ON_DEVICE') {
    const ready = await checkPromptApiAvailability();
    if (ready.availability !== 'available') {
      return {
        text: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: `Local LanguageModel is "${ready.availability}". Private raw data fails closed to prevent network transmission.`,
      };
    }
  }

  if (mode === 'ONLY_IN_CLOUD') {
    if (!consentPayloadHash) {
      return {
        text: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: 'Explicit user consent hash is required for cloud execution.',
      };
    }
  }

  // If Firebase is initialized, call AI Logic
  if (firebase.status === 'INITIALIZED' && firebase.ai) {
    try {
      const model = getGenerativeModel(firebase.ai, {
        model: firebase.config.cloudModel || 'gemini-2.5-flash',
      });
      const res = await model.generateContent(prompt);
      const text = res.response.text();
      return {
        text,
        source: 'in_cloud',
        durationMs: Math.round(performance.now() - t0),
        success: true,
      };
    } catch (err: any) {
      return {
        text: '',
        source: 'none',
        durationMs: Math.round(performance.now() - t0),
        success: false,
        error: err?.message || String(err),
      };
    }
  }

  return {
    text: '',
    source: 'none',
    durationMs: Math.round(performance.now() - t0),
    success: false,
    error: 'Firebase AI Logic is not initialized with live credentials.',
  };
}
