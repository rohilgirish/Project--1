/**
 * LabTrace AI — Core Domain Types
 * Adheres to authoritative Specification V2.0 and approved prototype schema.
 */

export type Discipline = 'Physics' | 'Electronics' | 'Chemistry' | 'Materials Science';

export type StepKind = 'resistor' | 'settings' | 'trials' | 'evidence' | 'general';

export interface ProtocolStep {
  id: string; // e.g. "S1", "S2"
  text: string;
  kind: StepKind;
}

export interface Protocol {
  id: string; // e.g. "P-001"
  title: string;
  discipline: Discipline;
  version: string; // e.g. "1.0"
  description: string;
  steps: ProtocolStep[];
  requiredTrials: number;
  nominal: number; // nominal resistor value in ohms
  tolerancePercent?: number; // e.g. 5 for ±5%
}

export interface MeasurementPair {
  id: string; // e.g. "m1"
  v: string; // voltage in volts (string input to preserve user formatting)
  i: string; // current in milliamps (string input)
}

export interface EvidenceItem {
  id: string; // e.g. "E-001"
  name: string;
  type: string; // "image/png" | "image/jpeg" | "text/plain"
  text?: string; // plain text content if note
  dataUrl?: string; // data URL for preview/storage
  step: string; // linked step id e.g. "S4"
  created: string; // ISO 8601
  extracted?: any; // Instrument extraction result
}

export type FindingStatus = 'Open' | 'Confirmed' | 'Corrected' | 'Dismissed' | 'Reopened';

export interface Finding {
  id: string; // e.g. "resistor", "settings", "trials", "evidence"
  step: string;
  title: string;
  detail: string;
  status: FindingStatus;
  reviewNote?: string;
  source: 'Rule-based check' | 'AI semantic check';
  evidenceIds: string[];
}

export interface DeterministicCheck {
  id: string;
  step: string;
  ok: boolean;
  title: string;
  detail: string;
}

export interface ReviewEvent {
  id: string;
  findingId: string;
  date: string;
  oldStatus?: FindingStatus;
  newStatus: FindingStatus;
  reviewerNote: string;
}

export type RunStatus = 'Draft' | 'Reviewed' | 'Completed';

export interface ExperimentRun {
  id: string; // e.g. "LT-001"
  protocolId: string; // e.g. "P-001"
  protocolVersion: string; // e.g. "1.0"
  protocolSnapshot?: Protocol;
  title: string;
  created: string;
  updated: string;
  status: RunStatus;
  resistor: string; // nominal resistor value recorded on bench
  settings: string; // instrument configuration
  notes: string; // observation notes
  revisionNumber?: number; // actual database persisted revision number
  measurements: MeasurementPair[];
  evidence: EvidenceItem[];
  findings: Finding[];
  reviews: ReviewEvent[];
  checks: DeterministicCheck[];
}

export interface AuditLog {
  id: string;
  date: string;
  run: string;
  mode: string;
  result: string;
}

export interface WorkspaceState {
  protocols: Protocol[];
  runs: ExperimentRun[];
  logs: AuditLog[];
  cloudPrivacyConsent: boolean;
}

/**
 * Prompt API Model Availability
 * Mandated specification: returns "available", "downloadable", "downloading", or "unavailable"
 */
export type PromptApiAvailability = 'available' | 'downloadable' | 'downloading' | 'unavailable';

export type InferenceMode = 'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD';
