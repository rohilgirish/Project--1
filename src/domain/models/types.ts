/**
 * LabTrace AI — Core Domain Types
 * Unified Multidisciplinary Scientific Specification V2.0.
 * Supports all 100 benchmark experiments across 9 disciplines, plus backwards compatibility for legacy runs.
 */

export const SCIENTIFIC_DISCIPLINES = [
  'Physics & Optical Sciences',
  'Chemistry & Analytical Sciences',
  'Electronics & Electrical Engineering',
  'Materials Science & Characterization',
  'Mechanical & Thermal Engineering',
  'Signal Processing & Control Systems',
  'Environmental Engineering',
  'Biomedical Engineering & Instrumentation',
  'Metrology & Quality Assurance',
] as const;

export function getDisciplineFilterOptions(presentDisciplines: string[] = []): string[] {
  const base: string[] = [...SCIENTIFIC_DISCIPLINES];
  for (const d of presentDisciplines) {
    if (d && !base.includes(d)) {
      base.push(d);
    }
  }
  return base;
}

export type Discipline =
  | 'Physics & Optical Sciences'
  | 'Electronics & Electrical Engineering'
  | 'Chemistry & Analytical Sciences'
  | 'Materials Science & Characterization'
  | 'Mechanical & Thermal Engineering'
  | 'Signal Processing & Control Systems'
  | 'Environmental Engineering'
  | 'Biomedical Engineering & Instrumentation'
  | 'Metrology & Quality Assurance'
  | 'Physics'
  | 'Electronics'
  | 'Chemistry'
  | 'Materials Science'
  | (string & {});

export type StepKind =
  | 'objective'
  | 'formula'
  | 'assumptions'
  | 'observations'
  | 'resistor'
  | 'settings'
  | 'trials'
  | 'evidence'
  | 'general'
  | (string & {});

export interface ProtocolStep {
  id: string; // e.g. "S1", "S2"
  text: string;
  kind: StepKind;
  required?: boolean;
  quantityName?: string;
  unit?: string;
}

export interface Protocol {
  id: string; // e.g. "P-001", "P-LAB-045"
  templateId?: string; // e.g. "LAB-045"
  title: string;
  discipline: Discipline;
  version: string; // e.g. "1.0"
  description: string;
  steps: ProtocolStep[];
  requiredTrials: number;
  nominal?: number; // legacy resistor nominal value in ohms
  tolerancePercent?: number; // legacy tolerance percentage
  // Generalized scientific attributes:
  formula?: string;
  target?: number;
  tolerance?: number;
  toleranceKind?: 'absolute' | 'percent';
  unit?: string;
  fields?: string[]; // Parameter field names
  assumptions?: string | string[];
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
  runId?: string; // Linked experiment run ID
  templateId?: string; // Linked template ID (e.g. LAB-045)
  observationIndex?: number; // Linked trial observation index if applicable
}

export type FindingStatus = 'Open' | 'Confirmed' | 'Corrected' | 'Dismissed' | 'Reopened';

export interface Finding {
  id: string; // e.g. "resistor", "settings", "trials", "evidence", or "f-trial-2"
  step: string;
  title: string;
  detail: string;
  status: FindingStatus;
  reviewNote?: string;
  source: 'Rule-based check' | 'AI semantic check';
  evidenceIds: string[];
  runId?: string;
  templateId?: string;
  severity?: 'error' | 'warn' | 'info';
  fieldIndex?: number;
  trialIndex?: number;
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
  id: string; // e.g. "LT-001", "RUN-LAB-045-1"
  protocolId: string; // e.g. "P-001", "P-LAB-045"
  protocolVersion: string; // e.g. "1.0"
  protocolSnapshot?: Protocol;
  title: string;
  created: string;
  updated: string;
  status: RunStatus;
  // Legacy fields preserved for backward compatibility:
  resistor: string;
  settings: string;
  notes: string;
  revisionNumber?: number;
  measurements: MeasurementPair[];
  evidence: EvidenceItem[];
  findings: Finding[];
  reviews: ReviewEvent[];
  checks: DeterministicCheck[];
  // Multidisciplinary fields:
  templateId?: string; // e.g. "LAB-045"
  discipline?: string;
  formula?: string;
  unit?: string;
  target?: number;
  tolerance?: number;
  toleranceKind?: 'absolute' | 'percent';
  fields?: string[]; // Parameter field names
  trials?: string[][]; // Matrix of trial values: trials[trialIndex][fieldIndex]
  trialResults?: Array<{ value: number | null; status: 'within' | 'outside' | 'incomplete' | 'invalid' }>;
  assumptions?: string | string[];
  aiAnalysis?: {
    onDevice?: string;
    inCloud?: string;
    lastRun?: string;
  };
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
