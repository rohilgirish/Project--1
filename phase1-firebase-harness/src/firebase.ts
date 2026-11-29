import { initializeApp, type FirebaseApp, getApps } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  CustomProvider,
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
}

export interface InitializedFirebaseSystem {
  app: FirebaseApp;
  ai: AI;
  appCheck: AppCheck | null;
  config: FirebaseClientConfig;
  status: 'INITIALIZED' | 'CONFIG_MISSING' | 'ERROR';
  errorMessage?: string;
}

let firebaseSystem: InitializedFirebaseSystem | null = null;

/**
 * Reads Firebase configuration from Vite environment variables (prefixed with VITE_).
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
    appCheckDebugToken: import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || undefined,
    reCaptchaEnterpriseSiteKey: import.meta.env.VITE_FIREBASE_RECAPTCHA_KEY || undefined,
  };
}

/**
 * Initializes the Firebase Web App, App Check with debug token for localhost development,
 * and the Firebase AI Logic service with GoogleAIBackend.
 */
export function initFirebaseSystem(
  overrideConfig?: FirebaseClientConfig
): InitializedFirebaseSystem {
  if (firebaseSystem && !overrideConfig) {
    return firebaseSystem;
  }

  const config = overrideConfig || getFirebaseConfigFromEnv();

  if (!config) {
    firebaseSystem = {
      app: null as any,
      ai: null as any,
      appCheck: null,
      config: {
        apiKey: '',
        projectId: '',
        appId: '',
      },
      status: 'CONFIG_MISSING',
      errorMessage:
        'Missing Firebase credentials. Please configure VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID, and VITE_FIREBASE_APP_ID in .env.local.',
    };
    return firebaseSystem;
  }

  try {
    // 1. App Check Debug Token configuration for localhost / development
    if (import.meta.env.DEV) {
      const debugToken = config.appCheckDebugToken || true;
      (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
      console.info(
        '[Firebase App Check] Development debug token provider enabled:',
        typeof debugToken === 'string' ? '[Configured]' : '[Auto-generate]'
      );
    }

    // 2. Initialize Firebase App
    const existingApps = getApps();
    const app =
      existingApps.length > 0
        ? existingApps[0]
        : initializeApp({
            apiKey: config.apiKey,
            authDomain: config.authDomain,
            projectId: config.projectId,
            storageBucket: config.storageBucket,
            messagingSenderId: config.messagingSenderId,
            appId: config.appId,
          });

    // 3. Initialize Firebase App Check
    let appCheck: AppCheck | null = null;
    try {
      if (config.reCaptchaEnterpriseSiteKey) {
        appCheck = initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(config.reCaptchaEnterpriseSiteKey),
          isTokenAutoRefreshEnabled: true,
        });
      } else if (import.meta.env.DEV) {
        appCheck = initializeAppCheck(app, {
          provider: new CustomProvider({
            getToken: async () => {
              const token =
                typeof (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN === 'string'
                  ? (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN
                  : 'dev-local-debug-token';
              return {
                token,
                expireTimeMillis: Date.now() + 3600 * 1000,
              };
            },
          }),
          isTokenAutoRefreshEnabled: true,
        });
      }
    } catch (acErr: any) {
      console.warn('[Firebase App Check] Initialization note:', acErr?.message || acErr);
    }

    // 4. Initialize Firebase AI Logic with Google AI Backend
    const ai = getAI(app, {
      backend: new GoogleAIBackend(),
    });

    firebaseSystem = {
      app,
      ai,
      appCheck,
      config,
      status: 'INITIALIZED',
    };

    return firebaseSystem;
  } catch (err: any) {
    firebaseSystem = {
      app: null as any,
      ai: null as any,
      appCheck: null,
      config: config || ({} as any),
      status: 'ERROR',
      errorMessage: err?.message || String(err),
    };
    return firebaseSystem;
  }
}

/**
 * Returns a configured GenerativeModel from Firebase AI Logic for the specified inference mode.
 */
export function getModelForMode(
  system: InitializedFirebaseSystem,
  mode: InferenceMode,
  options?: { model?: string }
): GenerativeModel {
  if (system.status !== 'INITIALIZED' || !system.ai) {
    throw new Error(
      `Cannot create GenerativeModel: Firebase AI system is in ${system.status} state. ${
        system.errorMessage || ''
      }`
    );
  }

  return getFirebaseGenerativeModel(system.ai, {
    mode,
    model: options?.model || 'gemini-2.5-flash',
  });
}
