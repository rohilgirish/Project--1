import { z } from 'zod';

export const ProtocolStepSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  kind: z.string().min(1),
  required: z.boolean().optional(),
  quantityName: z.string().optional(),
  unit: z.string().optional(),
});

export const ProtocolSchema = z.object({
  id: z.string().min(1),
  templateId: z.string().optional(),
  title: z.string().min(1),
  discipline: z.string().min(1),
  version: z.string().min(1),
  description: z.string(),
  steps: z.array(ProtocolStepSchema),
  requiredTrials: z.number().int().positive(),
  nominal: z.number().nonnegative().optional(),
  tolerancePercent: z.number().nonnegative().optional(),
  formula: z.string().optional(),
  target: z.number().optional(),
  tolerance: z.number().optional(),
  toleranceKind: z.enum(['absolute', 'percent']).optional(),
  unit: z.string().optional(),
  fields: z.array(z.string()).optional(),
  assumptions: z.string().optional(),
});

export const MeasurementPairSchema = z.object({
  id: z.string().min(1),
  v: z.string(),
  i: z.string(),
});

export const EvidenceItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.string(),
  text: z.string().optional(),
  dataUrl: z.string().optional(),
  step: z.string().min(1),
  created: z.string(),
  extracted: z.any().optional(),
  runId: z.string().optional(),
  templateId: z.string().optional(),
  observationIndex: z.number().optional(),
});

export const FindingSchema = z.object({
  id: z.string().min(1),
  step: z.string().min(1),
  title: z.string().min(1),
  detail: z.string(),
  status: z.enum(['Open', 'Confirmed', 'Corrected', 'Dismissed', 'Reopened']),
  reviewNote: z.string().optional(),
  source: z.enum(['Rule-based check', 'AI semantic check']),
  evidenceIds: z.array(z.string()),
  runId: z.string().optional(),
  severity: z.enum(['error', 'warn', 'info']).optional(),
  fieldIndex: z.number().optional(),
  trialIndex: z.number().optional(),
});

export const DeterministicCheckSchema = z.object({
  id: z.string().min(1),
  step: z.string().min(1),
  ok: z.boolean(),
  title: z.string(),
  detail: z.string(),
});

export const ReviewEventSchema = z.object({
  id: z.string().min(1),
  findingId: z.string().min(1),
  date: z.string(),
  oldStatus: z.enum(['Open', 'Confirmed', 'Corrected', 'Dismissed', 'Reopened']).optional(),
  newStatus: z.enum(['Open', 'Confirmed', 'Corrected', 'Dismissed', 'Reopened']),
  reviewerNote: z.string(),
});

export const ExperimentRunSchema = z.object({
  id: z.string().min(1),
  protocolId: z.string().min(1),
  protocolVersion: z.string().min(1),
  protocolSnapshot: ProtocolSchema.optional(),
  title: z.string().min(1),
  created: z.string(),
  updated: z.string(),
  status: z.enum(['Draft', 'Reviewed', 'Completed']),
  resistor: z.string().default(''),
  settings: z.string().default(''),
  notes: z.string().default(''),
  revisionNumber: z.number().optional(),
  measurements: z.array(MeasurementPairSchema).default([]),
  evidence: z.array(EvidenceItemSchema).default([]),
  findings: z.array(FindingSchema).default([]),
  reviews: z.array(ReviewEventSchema).default([]),
  checks: z.array(DeterministicCheckSchema).default([]),
  // Multidisciplinary fields:
  templateId: z.string().optional(),
  discipline: z.string().optional(),
  formula: z.string().optional(),
  unit: z.string().optional(),
  target: z.number().optional(),
  tolerance: z.number().optional(),
  toleranceKind: z.enum(['absolute', 'percent']).optional(),
  fields: z.array(z.string()).optional(),
  trials: z.array(z.array(z.string())).optional(),
  trialResults: z
    .array(
      z.object({
        value: z.number().nullable(),
        status: z.enum(['within', 'outside', 'incomplete', 'invalid']),
      })
    )
    .optional(),
  assumptions: z.string().optional(),
  aiAnalysis: z
    .object({
      onDevice: z.string().optional(),
      inCloud: z.string().optional(),
      lastRun: z.string().optional(),
    })
    .optional(),
});

export const AuditLogSchema = z.object({
  id: z.string().min(1),
  date: z.string(),
  run: z.string(),
  mode: z.string(),
  result: z.string(),
});

export const WorkspaceStateSchema = z.object({
  protocols: z.array(ProtocolSchema),
  runs: z.array(ExperimentRunSchema),
  logs: z.array(AuditLogSchema),
  cloudPrivacyConsent: z.boolean(),
});
