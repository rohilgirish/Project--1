export type DataClass = 'private_raw' | 'public_protocol' | 'synthetic' | 'minimized_summary';
export type RequestedMode = 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD';
export interface InferenceIntent {
  dataClass: DataClass;
  mode: RequestedMode;
  modelName?: string;
  config?: Record<string, any>;
}

/** Classification must come from the trusted application operation, not model output. */
export function assessInferencePolicy(intent: InferenceIntent): {
  allowed: boolean; requiresConsent: boolean; reason: string;
} {
  const { dataClass, mode } = intent;
  if (!['private_raw','public_protocol','synthetic','minimized_summary'].includes(dataClass) ||
      !['ONLY_ON_DEVICE','PREFER_ON_DEVICE','ONLY_IN_CLOUD'].includes(mode))
    return { allowed: false, requiresConsent: false, reason: 'Unknown classification or mode.' };
  if (dataClass === 'private_raw' && mode !== 'ONLY_ON_DEVICE')
    return { allowed: false, requiresConsent: false, reason: 'Private raw data cannot use a cloud-capable mode.' };
  if (mode === 'ONLY_IN_CLOUD' && dataClass === 'public_protocol')
    return { allowed: false, requiresConsent: false, reason: 'Protocol extraction should prefer local processing.' };
  if (mode === 'ONLY_ON_DEVICE') return { allowed: true, requiresConsent: false, reason: 'Local-only transport required.' };
  return { allowed: true, requiresConsent: true, reason: 'Explicit approval required before any cloud-capable operation.' };
}

export interface ConsentPreview {
  readonly id: string;
  readonly exactRequest: string;
  readonly intent: Readonly<InferenceIntent>;
  readonly digest: string;
  readonly expiresAt: number;
}
export type ConsentGrant = Readonly<{ id: string; digest: string }>;

export async function requestDigest(exactRequest: string, intent: InferenceIntent): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto unavailable; cloud authorization blocked.');
  const canonicalIntent = [
    intent.dataClass,
    intent.mode,
    intent.modelName || 'default',
    intent.config ? JSON.stringify(intent.config) : '{}',
    exactRequest,
  ];
  const bytes = new TextEncoder().encode(JSON.stringify(canonicalIntent));
  const hash = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * In-memory one-use approval gate. Never persist approval across reload.
 * Caller must supply the entire exact serialized outgoing request, including attachments
 * and model/configuration. Transport must send that same request, not rebuild it later.
 * Call approve exclusively from explicit user confirmation of the displayed preview.
 * This is an application guard, not a defense against compromised application code.
 */
export function createConsentGate(now: () => number = Date.now) {
  let preview: ConsentPreview | null = null;
  let approved: ConsentGrant | null = null;
  let epoch = 0;
  const revoke = () => { epoch++; preview = null; approved = null; };
  async function prepare(intent: InferenceIntent, exactRequest: string): Promise<ConsentPreview> {
    revoke();
    const generation = epoch;
    const policy = assessInferencePolicy(intent);
    if (!policy.allowed || !policy.requiresConsent) throw new Error(policy.reason);
    if (!exactRequest.trim() || exactRequest.length > 100_000) throw new Error('Invalid or oversized cloud request.');
    const intentCopy = Object.freeze({
      dataClass: intent.dataClass,
      mode: intent.mode,
      modelName: intent.modelName,
      config: intent.config ? Object.freeze({ ...intent.config }) : undefined,
    });
    if (!globalThis.crypto?.randomUUID) throw new Error('Secure consent identifiers unavailable.');
    const digest = await requestDigest(exactRequest, intentCopy);
    if (generation !== epoch) throw new Error('Preview superseded.');
    preview = Object.freeze({ id: globalThis.crypto.randomUUID(), exactRequest,
      intent: intentCopy, digest, expiresAt: now() + 5 * 60_000 });
    return preview;
  }
  function approve(id: string): ConsentGrant {
    if (!preview || preview.id !== id || now() >= preview.expiresAt || approved)
      throw new Error('Preview expired, missing or already approved.');
    approved = Object.freeze({ id, digest: preview.digest });
    return approved;
  }
  async function consume(grant: ConsentGrant, intent: InferenceIntent, exactRequest: string): Promise<void> {
    const p = preview, a = approved;
    // Invalidate synchronously before hashing or awaiting; prevents concurrent replay.
    revoke();
    const generation = epoch;
    const policy = assessInferencePolicy(intent);
    if (!policy.allowed || !policy.requiresConsent || !p || !a || grant !== a ||
        now() >= p.expiresAt || exactRequest !== p.exactRequest ||
        p.intent.mode !== intent.mode || p.intent.dataClass !== intent.dataClass)
      throw new Error('Cloud consent missing, expired, reused or changed.');
    if (p.intent.modelName && intent.modelName && p.intent.modelName !== intent.modelName)
      throw new Error('Cloud consent model mismatch.');
    if (await requestDigest(exactRequest, p.intent) !== p.digest || a.digest !== p.digest)
      throw new Error('Cloud request digest mismatch.');
    if (generation !== epoch || now() >= p.expiresAt) throw new Error('Cloud consent revoked, superseded or expired.');
  }
  return { prepare, approve, consume, revoke };
}
