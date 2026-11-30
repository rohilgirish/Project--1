import Dexie, { type Table } from 'dexie';
import {
  Discipline,
  FindingStatus,
  RunStatus,
  StepKind,
} from '../../domain/models/types';

export interface ProtocolRecord {
  id: string; // e.g. "P-001"
  title: string;
  discipline: Discipline;
  activeVersionId: string;
  createdAt: string;
  updatedAt: string;
  templateId?: string;
  formula?: string;
  target?: number;
  tolerance?: number;
  toleranceKind?: 'percent' | 'absolute';
  unit?: string;
  fields?: string[];
  assumptions?: string | string[];
}

export interface ProtocolVersionRecord {
  id: string; // e.g. "PV-P-001-v1.0"
  protocolId: string;
  version: string; // e.g. "1.0", "1.1"
  description: string;
  steps: Array<{ id: string; text: string; kind: StepKind }>;
  requiredTrials: number;
  nominal: number;
  tolerancePercent?: number;
  sourceHash: string;
  approvedAt: string;
  createdAt: string;
  templateId?: string;
  formula?: string;
  target?: number;
  tolerance?: number;
  toleranceKind?: 'percent' | 'absolute';
  unit?: string;
  fields?: string[];
  assumptions?: string | string[];
}

export interface RunRecord {
  id: string; // e.g. "LT-001"
  protocolVersionId: string;
  protocolId: string;
  title: string;
  status: RunStatus;
  resistor: string;
  settings: string;
  notes: string;
  revisionNumber: number;
  createdAt: string;
  updatedAt: string;
  templateId?: string;
  discipline?: Discipline;
  formula?: string;
  unit?: string;
  target?: number;
  tolerance?: number;
  toleranceKind?: 'percent' | 'absolute';
  fields?: string[];
  trials?: string[][];
  trialResults?: any[];
  assumptions?: string[];
  aiAnalysis?: any;
}

export interface RunRevisionRecord {
  id: string; // e.g. "REV-LT-001-1"
  runId: string;
  revisionNumber: number;
  createdAt: string;
  contentHash: string;
  evidenceHashes?: Array<{ id: string; hash: string }>;
  snapshot: any;
}

export interface MeasurementRecord {
  id: string; // e.g. "LT-001:m1"
  measurementId: string; // e.g. "m1"
  runId: string;
  stepId: string;
  trialNumber: number;
  v: string;
  i: string;
  recordedAt: string;
}

export interface EvidenceRecord {
  id: string; // e.g. "LT-001:E-001" (globally unique primary key)
  evidenceId: string; // e.g. "E-001" (run-local ID)
  runId: string;
  stepId: string;
  filename: string;
  mimeType: string;
  contentHash: string;
  blob: Blob;
  textContent?: string;
  createdAt: string;
  templateId?: string;
  observationIndex?: number;
}

export interface FindingRecord {
  id: string; // e.g. "LT-001:resistor" (globally unique primary key)
  findingId: string; // e.g. "resistor" (run-local ID)
  runId: string;
  requirementId: string;
  stepId: string;
  severity: 'error' | 'warn' | 'info';
  title: string;
  detail: string;
  status: FindingStatus;
  reviewNote?: string; // Faithfully preserved review rationale
  source: 'Rule-based check' | 'AI semantic check';
  evidenceIds: string[];
  createdAt: string;
  templateId?: string;
  trialIndex?: number;
  fieldIndex?: number;
}

export interface ReviewEventRecord {
  id: string;
  findingId: string;
  runId: string;
  previousStatus?: FindingStatus;
  newStatus: FindingStatus;
  reviewerNote: string;
  createdAt: string;
}

export interface InferenceEventRecord {
  id: string;
  runId: string;
  operation: string;
  requestedMode: string;
  actualSource: 'on_device' | 'in_cloud' | 'unknown' | 'none';
  success: boolean;
  errorMessage?: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  runId: string;
  runRevisionId: string;
  generatedAt: string;
  contentHash: string;
  markdownContent: string;
}

export interface SettingsRecord {
  id: string; // "app_settings"
  schemaVersion: number;
  cloudPrivacyConsent: boolean;
  legacyMigratedAt?: string;
  updatedAt: string;
}

export class LabTraceDatabase extends Dexie {
  public protocols!: Table<ProtocolRecord, string>;
  public protocolVersions!: Table<ProtocolVersionRecord, string>;
  public runs!: Table<RunRecord, string>;
  public runRevisions!: Table<RunRevisionRecord, string>;
  public measurements!: Table<MeasurementRecord, string>;
  public evidence!: Table<EvidenceRecord, string>;
  public findings!: Table<FindingRecord, string>;
  public reviewEvents!: Table<ReviewEventRecord, string>;
  public inferenceEvents!: Table<InferenceEventRecord, string>;
  public reports!: Table<ReportRecord, string>;
  public settings!: Table<SettingsRecord, string>;

  constructor(databaseName: string = 'LabTraceDatabase') {
    super(databaseName);

    // Schema indexing all 11 tables according to V2.0 Specification
    // Using globally unique run-scoped IDs to prevent cross-run collisions
    this.version(1).stores({
      protocols: 'id, title, activeVersionId, createdAt, updatedAt',
      protocolVersions: 'id, protocolId, version, sourceHash, approvedAt, createdAt',
      runs: 'id, protocolVersionId, title, status, createdAt, updatedAt, revisionNumber',
      runRevisions: 'id, runId, revisionNumber, createdAt, contentHash',
      measurements: 'id, runId, measurementId, stepId, trialNumber, recordedAt',
      evidence: 'id, runId, evidenceId, stepId, filename, mimeType, contentHash, createdAt',
      findings: 'id, runId, findingId, requirementId, severity, status, createdAt',
      reviewEvents: 'id, findingId, runId, previousStatus, newStatus, createdAt',
      inferenceEvents: 'id, runId, operation, requestedMode, actualSource, success, createdAt',
      reports: 'id, runId, runRevisionId, generatedAt, contentHash',
      settings: 'id, schemaVersion',
    });

    this.version(2).stores({
      runs: 'id, protocolVersionId, title, status, createdAt, updatedAt, revisionNumber, templateId',
    });
  }
}

// Global singleton instance for production usage
export const db = new LabTraceDatabase();
