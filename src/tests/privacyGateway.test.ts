import { describe, it, expect } from 'vitest';
import {
  computePayloadHash,
  sanitizeAiText,
  validateStructuredOutput,
  checkPromptApiAvailability,
  executeInference,
  consentGate,
} from '../services/ai/aiGateway';
import { z } from 'zod';
import { FirebaseSystemState } from '../services/firebase/firebaseClient';

describe('Privacy Gateway, Cryptographic Consent & Inference Routing', () => {
  const dummyFirebase: FirebaseSystemState = {
    app: null,
    appCheck: null,
    ai: null,
    status: 'CONFIG_STANDBY',
    config: {
      projectId: 'labtrace-test',
      cloudModel: 'gemini-3.5-flash-lite',
    },
  };

  describe('Cryptographic Payload-Bound Consent', () => {
    it('computes consistent deterministic SHA-256 hash for given payload', async () => {
      const payload = 'Run LT-001 (Ohm Law, nominal 220 ohm): 2 valid pairs, delta -0.22 ohm';
      const hash1 = await computePayloadHash(payload);
      const hash2 = await computePayloadHash(payload);
      expect(hash1).toBe(hash2);
      expect(hash1.length).toBe(64); // Standard SHA-256 hex string length
    });

    it('strictly invalidates consent if the payload is modified by even a single character', async () => {
      const originalPayload = 'Run LT-001: 220 ohm';
      const modifiedPayload = 'Run LT-001: 221 ohm'; // modified data

      const prep = await consentGate.prepare(
        {
          dataClass: 'minimized_summary',
          mode: 'ONLY_IN_CLOUD',
        },
        originalPayload
      );
      const grant = consentGate.approve(prep.id);

      // Attempting inference with modified payload and old consent grant MUST fail
      const result = await executeInference(
        dummyFirebase,
        modifiedPayload,
        'ONLY_IN_CLOUD',
        grant,
        'approved_sanitized_summary'
      );
      expect(result.success).toBe(false);
      expect(result.source).toBe('none');
      expect(result.error).toContain('Cloud consent missing, expired, reused or changed');
    });

    it('rejects ONLY_IN_CLOUD requests if consent hash is completely absent', async () => {
      const result = await executeInference(
        dummyFirebase,
        'Some summary',
        'ONLY_IN_CLOUD',
        undefined,
        'approved_sanitized_summary'
      );
      expect(result.success).toBe(false);
      expect(result.source).toBe('none');
      expect(result.error).toContain('Explicit one-use user ConsentGrant from consentGate is required');
    });

    it('ensures PREFER_ON_DEVICE cannot transmit unapproved records to cloud without consent', async () => {
      // In this environment, prompt API is unavailable. PREFER_ON_DEVICE should fail closed without consent
      const result = await executeInference(
        dummyFirebase,
        'Raw bench observation records',
        'PREFER_ON_DEVICE',
        undefined,
        'approved_sanitized_summary'
      );
      expect(result.success).toBe(false);
      expect(result.source).toBe('none');
      expect(result.error).toContain('requires explicit one-use user ConsentGrant');
    });
  });

  describe('Fail-Closed Privacy & Availability States', () => {
    it('strictly fails closed for ONLY_ON_DEVICE when model is unavailable (0 network calls)', async () => {
      const result = await executeInference(dummyFirebase, 'Private bench observations', 'ONLY_ON_DEVICE');
      expect(result.success).toBe(false);
      expect(result.source).toBe('none');
      expect(result.error).toContain('Private raw bench records strictly fail closed');
    });

    it('returns the 4 standard availability states without fabricating ready status', async () => {
      const diag = await checkPromptApiAvailability();
      expect(['available', 'downloadable', 'downloading', 'unavailable']).toContain(diag.availability);
      // In automated test environment, it must report unavailable honestly
      expect(diag.availability).toBe('unavailable');
    });
  });

  describe('AI Output Protection (Zero Injection & Clean React Text Rendering)', () => {
    it('strips dangerous executable script tags and handlers without double-escaping plain text', () => {
      const malicious = 'Normal observation text <script>alert("pwned")</script> with & symbol <iframe src="evil.com"></iframe>';
      const sanitized = sanitizeAiText(malicious);
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('alert');
      expect(sanitized).not.toContain('<iframe');
      // Must not double escape & to &amp; for React
      expect(sanitized).toContain('& symbol');
    });
  });

  describe('Structured Output Extraction & Validation', () => {
    const TestSchema = z.object({
      instrument: z.string(),
      reading: z.number(),
      unit: z.enum(['V', 'mA', 'ohm']),
    });

    it('parses valid JSON directly', () => {
      const raw = '{"instrument": "multimeter", "reading": 219.8, "unit": "ohm"}';
      const parsed = validateStructuredOutput(TestSchema, raw);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.reading).toBe(219.8);
      }
    });

    it('extracts JSON from markdown code blocks', () => {
      const raw = 'Here is the extracted reading:\n```json\n{"instrument": "multimeter", "reading": 219.8, "unit": "ohm"}\n```';
      const parsed = validateStructuredOutput(TestSchema, raw);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.unit).toBe('ohm');
      }
    });

    it('rejects malformed schema outputs safely with clear error', () => {
      const raw = '{"instrument": "multimeter", "reading": "not-a-number", "unit": "invalid-unit"}';
      const parsed = validateStructuredOutput(TestSchema, raw);
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error).toContain('Schema validation failed');
      }
    });
  });
});
