import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, AppCheck } from 'firebase/app-check';
import { getAI, GoogleAIBackend } from 'firebase/ai';

export interface FirebaseEnvironmentConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  recaptchaKey?: string;
  appCheckDebugToken?: string;
  cloudModel?: string;
}

export interface FirebaseSystemState {
  app: FirebaseApp | null;
  appCheck: AppCheck | null;
  ai: ReturnType<typeof getAI> | null;
  status: 'UNINITIALIZED' | 'CONFIG_STANDBY' | 'INITIALIZED' | 'ERROR';
  appCheckStatus?: 'ACTIVE' | 'ERROR' | 'UNINITIALIZED';
  error?: string;
  config: FirebaseEnvironmentConfig;
}

export function readEnvironmentConfig(): FirebaseEnvironmentConfig {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'labtrace-ai-6bd20',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '913724678615',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
    recaptchaKey: import.meta.env.VITE_FIREBASE_RECAPTCHA_KEY || '',
    // Strict security rule: debug token is only ever read in local DEV mode
    appCheckDebugToken: import.meta.env.DEV ? import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN : undefined,
    cloudModel: import.meta.env.VITE_FIREBASE_CLOUD_MODEL || 'gemini-3.5-flash-lite',
  };
}

export function initFirebaseSystem(config: FirebaseEnvironmentConfig): FirebaseSystemState {
  if (!config.apiKey || !config.projectId || !config.appId) {
    return {
      app: null,
      appCheck: null,
      ai: null,
      status: 'CONFIG_STANDBY',
      config,
    };
  }

  try {
    const existing = getApps();
    const app = existing.length > 0 ? existing[0] : initializeApp({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      storageBucket: config.storageBucket,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId,
    });

    let appCheck: AppCheck | null = null;
    let appCheckError: string | undefined = undefined;
    let appCheckStatus: 'ACTIVE' | 'ERROR' | 'UNINITIALIZED' = 'UNINITIALIZED';

    if (typeof window !== 'undefined' && import.meta.env.MODE !== 'test') {
      try {
        if (import.meta.env.DEV) {
          const debugToken = config.appCheckDebugToken || true;
          (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
        } else {
          delete (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN;
        }

        const siteKey = config.recaptchaKey || (import.meta.env.DEV ? 'debug-site-key' : '');
        if (siteKey) {
          appCheck = initializeAppCheck(app, {
            provider: new ReCaptchaEnterpriseProvider(siteKey),
            isTokenAutoRefreshEnabled: true,
          });
          appCheckStatus = 'ACTIVE';
        }
      } catch (acErr: any) {
        appCheckError = acErr?.message || String(acErr);
        appCheckStatus = 'ERROR';
        console.warn('App Check initialization note:', appCheckError);
      }
    }

    const ai = getAI(app, { backend: new GoogleAIBackend() });

    return {
      app,
      appCheck,
      ai,
      status: 'INITIALIZED',
      appCheckStatus,
      error: appCheckError,
      config,
    };
  } catch (err: any) {
    return {
      app: null,
      appCheck: null,
      ai: null,
      status: 'ERROR',
      error: err?.message || String(err),
      config,
    };
  }
}
