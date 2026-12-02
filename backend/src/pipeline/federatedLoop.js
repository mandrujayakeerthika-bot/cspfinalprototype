import { loadState, saveState, updateLogEntry } from '../store/telemetryStore.js';

export function applyFederatedFeedback({ scanId, verdict }) {
  const state = loadState();
  const model = state.federatedModel;
  const logEntry = state.auditLogs.find((item) => item.scanId === scanId);

  if (!logEntry) {
    throw new Error('Scan telemetry record not found');
  }

  if (logEntry.feedbackSubmitted) {
    return {
      alreadySubmitted: true,
      federatedModel: model,
      logEntry
    };
  }

  const lr = 0.015;
  const scores = logEntry.subScores || { nlp: 50, voice: 50, visionSandbox: 50, metadataAuth: 50 };

  if (verdict === 'FALSE_POSITIVE') {
    model.feedbackCounters.falsePositives += 1;
    model.blockThreshold = Math.min(82, Number((model.blockThreshold + 1.2).toFixed(1)));
    model.falsePositiveRate = Math.max(0.4, Number((model.falsePositiveRate - 0.08).toFixed(2)));
    model.globalAccuracy = Math.min(99.6, Number((model.globalAccuracy + 0.06).toFixed(2)));

    const dominantKey = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]?.[0] || 'nlp';
    model.weights[dominantKey] = Math.max(0.08, Number((model.weights[dominantKey] - lr).toFixed(4)));
  } else if (verdict === 'CONFIRMED_THREAT') {
    model.feedbackCounters.confirmedThreats += 1;
    if (logEntry.threatScore < model.blockThreshold + 8) {
      model.blockThreshold = Math.max(48, Number((model.blockThreshold - 0.8).toFixed(1)));
    }
    model.globalAccuracy = Math.min(99.7, Number((model.globalAccuracy + 0.09).toFixed(2)));

    const dominantKey = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]?.[0] || 'nlp';
    model.weights[dominantKey] = Math.min(0.60, Number((model.weights[dominantKey] + lr).toFixed(4)));
  } else {
    throw new Error('Invalid verdict. Must be CONFIRMED_THREAT or FALSE_POSITIVE');
  }

  const totalW = Object.values(model.weights).reduce((acc, v) => acc + v, 0);
  for (const key of Object.keys(model.weights)) {
    model.weights[key] = Number((model.weights[key] / totalW).toFixed(3));
  }

  model.feedbackCounters.totalReviews += 1;
  model.roundNumber += 1;

  const parts = model.modelVersion.replace('TS-FUSION-v', '').split('.').map(Number);
  parts[2] = (parts[2] || 0) + 1;
  model.modelVersion = `TS-FUSION-v${parts.join('.')}`;
  model.lastUpdated = new Date().toISOString();

  saveState(state);

  const updatedLog = updateLogEntry(scanId, {
    feedbackSubmitted: verdict,
    overrideStatus: verdict === 'FALSE_POSITIVE' ? 'RELEASED_BY_ANALYST' : 'CONFIRMED_BLOCKED'
  });

  return {
    alreadySubmitted: false,
    federatedModel: model,
    logEntry: updatedLog
  };
}
