import { initializeApp, type FirebaseApp, getApps } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check';
import {
  getAI,
  getGenerativeModel as getFirebaseGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type AI,
  type GenerativeModel,
} from 'firebase/ai';

export { InferenceMode, InferenceSource };

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  appCheckDebugToken?: string;
  reCaptchaEnterpriseSiteKey?: string;
  cloudModelId?: string;
}

export interface InitializedFirebaseSystem {
  app: FirebaseApp | null;
  ai: AI | null;
  appCheck: AppCheck | null;
  config: FirebaseClientConfig;
  status: 'INITIALIZED' | 'CONFIG_STANDBY' | 'ERROR';
  errorMessage?: string;
}

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  }
}

let firebaseSystem: InitializedFirebaseSystem | null = null;

/**
 * Reads Firebase configuration from Vite environment variables (VITE_FIREBASE_*).
 */
export function getFirebaseConfigFromEnv(): FirebaseClientConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId,
    appCheckDebugToken: import.meta.env.DEV
      ? (import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || undefined)
      : undefined,
    reCaptchaEnterpriseSiteKey:
      import.meta.env.VITE_FIREBASE_RECAPTCHA_KEY ||
      import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY ||
      undefined,
    cloudModelId: import.meta.env.VITE_FIREBASE_CLOUD_MODEL || 'gemini-3.5-flash-lite',
  };
}

/**
 * Official App Check Debug Provider Workflow:
 * In development mode, set self.FIREBASE_APPCHECK_DEBUG_TOKEN before initializing App Check.
 * In production mode, debug tokens are strictly disabled.
 */
export function initFirebaseSystem(
  overrideConfig?: FirebaseClientConfig
): InitializedFirebaseSystem {
  if (firebaseSystem && !overrideConfig) {
    return firebaseSystem;
  }

  const envConfig = getFirebaseConfigFromEnv();
  const config = overrideConfig || envConfig;
  const isStandby = !config;

  // Standby placeholder configuration for local test execution when credentials are not supplied
  const effectiveConfig: FirebaseClientConfig = config || {
    apiKey: 'STANDBY_CLIENT_KEY_LOCAL_DEV',
    projectId: 'labtrace-ai-standby',
    appId: '1:1234567890:web:standby-harness',
    cloudModelId: 'gemini-3.5-flash-lite',
  };

  try {
    // 1. Configure Official App Check Debug Token in Development BEFORE App Check init
    if (import.meta.env.DEV) {
      const debugToken = effectiveConfig.appCheckDebugToken || true;
      (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
      console.info(
        '[App Check Debug Provider] Development debug token configured:',
        typeof debugToken === 'string' ? '[Configured Token]' : '[Auto-generate]'
      );
    } else {
      // In production, ensure debug token is strictly absent
      delete (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN;
    }

    // 2. Initialize Firebase Web App
    const existingApps = getApps();
    const app =
      existingApps.length > 0
        ? existingApps[0]
        : initializeApp({
            apiKey: effectiveConfig.apiKey,
            authDomain: effectiveConfig.authDomain,
            projectId: effectiveConfig.projectId,
            storageBucket: effectiveConfig.storageBucket,
            messagingSenderId: effectiveConfig.messagingSenderId,
            appId: effectiveConfig.appId,
          });

    // 3. Initialize App Check with standard ReCaptchaEnterpriseProvider
    let appCheck: AppCheck | null = null;
    try {
      const siteKey = effectiveConfig.reCaptchaEnterpriseSiteKey || (import.meta.env.DEV ? 'debug-site-key' : '');
      if (siteKey) {
        appCheck = initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(siteKey),
          isTokenAutoRefreshEnabled: true,
        });
      }
    } catch (acErr: any) {
      console.warn('[App Check] Initialization note:', acErr?.message || acErr);
    }

    // 4. Initialize Firebase AI Logic with Google AI Backend
    const ai = getAI(app, {
      backend: new GoogleAIBackend(),
    });

    firebaseSystem = {
      app,
      ai,
      appCheck,
      config: effectiveConfig,
      status: isStandby ? 'CONFIG_STANDBY' : 'INITIALIZED',
      errorMessage: isStandby
        ? 'Firebase client credentials not found in .env.local. Harness is standing by awaiting configuration.'
        : undefined,
    };

    return firebaseSystem;
  } catch (err: any) {
    firebaseSystem = {
      app: null,
      ai: null,
      appCheck: null,
      config: effectiveConfig,
      status: 'ERROR',
      errorMessage: err?.message || String(err),
    };
    return firebaseSystem;
  }
}

// Cache of initialized GenerativeModel instances
const modelCache = new Map<string, GenerativeModel>();

/**
 * Returns a GenerativeModel for the requested inference mode and configured model ID.
 * Caches and reuses model instances.
 */
export function getModelForMode(
  system: InitializedFirebaseSystem,
  mode: InferenceMode,
  options?: { model?: string }
): GenerativeModel {
  if (!system.ai) {
    throw new Error(
      `Cannot create GenerativeModel: Firebase AI instance is not initialized. ${
        system.errorMessage || ''
      }`
    );
  }

  const modelName = options?.model || system.config.cloudModelId || 'gemini-3.5-flash-lite';
  const cacheKey = `${mode}:${modelName}`;
  const existing = modelCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const model = getFirebaseGenerativeModel(system.ai, {
    mode,
    model: modelName,
  });
  modelCache.set(cacheKey, model);
  return model;
}
