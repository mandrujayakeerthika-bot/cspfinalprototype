import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../../data');
const STATE_FILE = path.join(DATA_DIR, 'trueshield_anonymized_state.json');

const DEFAULT_STATE = {
  privacyPolicy: {
    rawPayloadPersistence: false,
    ephemeralBufferZeroed: true,
    storageFormat: 'SHA256_HASH_AND_FEATURE_TELEMETRY_ONLY'
  },
  federatedModel: {
    modelVersion: 'TS-FUSION-v2.4.0',
    roundNumber: 142,
    participatingNodes: 18,
    globalAccuracy: 97.4,
    falsePositiveRate: 1.8,
    blockThreshold: Number(process.env.DEFAULT_BLOCK_THRESHOLD) || 62,
    weights: {
      nlp: 0.36,
      voice: 0.24,
      visionSandbox: 0.26,
      metadataAuth: 0.14
    },
    feedbackCounters: {
      confirmedThreats: 412,
      falsePositives: 19,
      totalReviews: 431
    },
    lastUpdated: new Date().toISOString()
  },
  auditLogs: []
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadState() {
  ensureDataDir();
  if (!fs.existsSync(STATE_FILE)) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(DEFAULT_STATE, null, 2), 'utf-8');
    return structuredClone(DEFAULT_STATE);
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  ensureDataDir();
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

export function appendAnonymizedLog(logEntry) {
  const state = loadState();
  const sanitizedEntry = {
    scanId: logEntry.scanId,
    timestamp: logEntry.timestamp,
    channel: logEntry.channel,
    payloadSha256: logEntry.payloadSha256,
    threatScore: logEntry.threatScore,
    confidence: logEntry.confidence,
    decision: logEntry.decision,
    overrideStatus: logEntry.overrideStatus || null,
    subScores: logEntry.subScores,
    reasonCodes: logEntry.reasonCodes,
    latencyMs: logEntry.latencyMs,
    feedbackSubmitted: null
  };

  state.auditLogs.unshift(sanitizedEntry);
  if (state.auditLogs.length > 200) {
    state.auditLogs = state.auditLogs.slice(0, 200);
  }
  saveState(state);
  return sanitizedEntry;
}

export function updateLogEntry(scanId, updates) {
  const state = loadState();
  const idx = state.auditLogs.findIndex((item) => item.scanId === scanId);
  if (idx === -1) return null;
  state.auditLogs[idx] = { ...state.auditLogs[idx], ...updates };
  saveState(state);
  return state.auditLogs[idx];
}
