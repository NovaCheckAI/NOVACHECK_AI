import type { ScanBandEvidence } from "@shared/scan-evidence";
import type { CassetteKitId } from "@shared/cassette-kits";

export type ResultValue = 'positive' | 'negative' | 'invalid';

export interface TestResults {
  controlLine: 'valid' | 'invalid';
  kitProfileId?: CassetteKitId;
  kitCode?: string;
  panelName?: string;
  cassetteType?: 'single' | 'multiplex';
  windowCount?: number;
  abbreviationCount?: number;
  lineCount?: number;
  printedAbbreviations?: string[];
  confidence?: number;
  // canonical disease keys this cassette tests for (from shared/diseases.ts)
  detected: string[];
  // reading per detected disease key
  results: Record<string, ResultValue>;
  notes?: string;
  collectionProof?: string;
}

export interface PatientIdentity {
  mode: 'anonymous' | 'named';
  // anonymous fields
  sex?: 'Male' | 'Female';
  age?: number;
  province?: string;
  municipality?: string;
  suburb?: string;
  // named fields
  firstName?: string;
  surname?: string;
  idOrPhone?: string;
}

export interface TestSession {
  selectedKitId?: CassetteKitId;
  verifiedKitCode?: string;
  consented?: boolean;
  identity?: PatientIdentity;
  treatmentStatus?: 'completed' | 'missed' | 'untreated';
  stillHasSymptoms?: boolean;
  lastDoseDate?: string;
  scenario?: 'too-early' | 'suspected-failure' | 'routine-rescreen' | 'proceed' | 'untreated';
  scanComplete?: boolean;
  // Kept in memory only. Large base64 images can exceed the browser's
  // localStorage quota when included in the full session object.
  scanImage?: string;
  // Pixel candidates remain transient with the image; they are advisory only.
  scanBandEvidence?: ScanBandEvidence;
  testResults?: TestResults;
  selectedDiseaseKeys?: string[];
  currentDiseaseIndex?: number;
  diseaseScanResults?: Record<string, TestResults>;
  dataCollectionId?: string;
  dataCollectionUpdateToken?: string;
  backendSaved?: boolean;
  safetyCategory?: 'standard' | 'pregnant' | 'allergy';
  redFlags?: {
    abdominalPain: boolean;
    swollenJoints: boolean;
  };
}

const KEY = 'nhx_session';

let transientScanImage: string | undefined;
let transientScanBandEvidence: ScanBandEvidence | undefined;

const readStoredSession = (): TestSession => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '{}') as TestSession;

    // Migrate sessions written by the old implementation. Do not keep the
    // large image in localStorage, but preserve it for the current SPA flow.
    if (typeof parsed.scanImage === 'string') {
      transientScanImage = parsed.scanImage;
      delete parsed.scanImage;
      try {
        localStorage.setItem(KEY, JSON.stringify(parsed));
      } catch {
        // The migration is best-effort; the image is still available in memory.
      }
    }
    if (parsed.scanBandEvidence) {
      transientScanBandEvidence = parsed.scanBandEvidence;
      delete parsed.scanBandEvidence;
      try {
        localStorage.setItem(KEY, JSON.stringify(parsed));
      } catch {
        // Best-effort migration; evidence remains in memory for this SPA flow.
      }
    }

    return parsed;
  } catch {
    return {};
  }
};

export const getSession = (): TestSession => {
  const stored = readStoredSession();
  return {
    ...stored,
    ...(transientScanImage ? { scanImage: transientScanImage } : {}),
    ...(transientScanBandEvidence ? { scanBandEvidence: transientScanBandEvidence } : {}),
  };
};

export const updateSession = (updates: Partial<TestSession>): void => {
  const current = readStoredSession();
  if ('scanImage' in updates) {
    transientScanImage = updates.scanImage;
  }
  if ('scanBandEvidence' in updates) {
    transientScanBandEvidence = updates.scanBandEvidence;
  }

  // Persist the small session metadata only. The scan image remains available
  // between scan and processing through the module-level transient cache.
  const { scanImage: _scanImage, scanBandEvidence: _scanBandEvidence, ...persistedUpdates } = updates;
  const nextSession = { ...current, ...persistedUpdates };
  delete nextSession.scanImage;
  delete nextSession.scanBandEvidence;

  try {
    localStorage.setItem(KEY, JSON.stringify(nextSession));
  } catch (error) {
    // Do not crash the patient flow if the browser storage is full. The
    // current scan image and in-memory state remain usable for this flow.
    console.warn('Unable to persist NovaCheck session metadata:', error);
  }
};

export const clearSession = (): void => {
  transientScanImage = undefined;
  transientScanBandEvidence = undefined;
  localStorage.removeItem(KEY);
};
