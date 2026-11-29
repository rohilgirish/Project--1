import { z } from 'zod';

export const ProtocolStepSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  kind: z.enum(['resistor', 'settings', 'trials', 'evidence', 'general']),
});

export const ProtocolSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  discipline: z.enum(['Physics', 'Electronics', 'Chemistry', 'Materials Science']),
  version: z.string().min(1),
  description: z.string(),
  steps: z.array(ProtocolStepSchema),
  requiredTrials: z.number().int().positive(),
  nominal: z.number().nonnegative(),
  tolerancePercent: z.number().nonnegative().optional(),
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
  resistor: z.string(),
  settings: z.string(),
  notes: z.string(),
  measurements: z.array(MeasurementPairSchema),
  evidence: z.array(EvidenceItemSchema),
  findings: z.array(FindingSchema),
  reviews: z.array(ReviewEventSchema),
  checks: z.array(DeterministicCheckSchema),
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
