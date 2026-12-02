import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import crypto from 'crypto';
import { runIngestionStage } from './pipeline/ingestion.js';
import { runMultiModalAiCore } from './pipeline/aiCore.js';
import { evaluateDecision } from './pipeline/decisionEngine.js';
import { applyFederatedFeedback } from './pipeline/federatedLoop.js';
import { appendAnonymizedLog, loadState, updateLogEntry } from './store/telemetryStore.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 }
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'OPERATIONAL',
    service: 'TrueShield Intelligence Detection Engine',
    privacyMode: 'EPHEMERAL_IN_MEMORY_ONLY',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/state', (_req, res) => {
  const state = loadState();
  res.json(state);
});

app.post('/api/scan', upload.single('file'), async (req, res) => {
  const pipelineStart = performance.now();
  try {
    const channel = (req.body.channel || 'sms').toLowerCase();
    let payload = {};

    if (typeof req.body.payload === 'string') {
      try {
        payload = JSON.parse(req.body.payload);
      } catch {
        payload = { text: req.body.payload };
      }
    } else if (req.body.payload && typeof req.body.payload === 'object') {
      payload = req.body.payload;
    } else {
      payload = { ...req.body };
    }

    const state = loadState();
    const scanId = `TS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const ingestion = await runIngestionStage({
      channel,
      payload,
      file: req.file || null
    });

    const aiResult = runMultiModalAiCore({
      channel,
      payload,
      ingestion,
      modelWeights: state.federatedModel.weights
    });

    const decisionResult = evaluateDecision({
      aiResult,
      blockThreshold: state.federatedModel.blockThreshold
    });

    const totalLatencyMs = Number((performance.now() - pipelineStart).toFixed(2));

    const persistedLog = appendAnonymizedLog({
      scanId,
      timestamp: new Date().toISOString(),
      channel,
      payloadSha256: ingestion.payloadSha256,
      threatScore: aiResult.threatScore,
      confidence: aiResult.confidence,
      decision: decisionResult.decision,
      subScores: {
        nlp: aiResult.modalities.nlp.score,
        voice: aiResult.modalities.voice.score,
        visionSandbox: aiResult.modalities.visionSandbox.score,
        metadataAuth: aiResult.modalities.metadataAuth.score
      },
      reasonCodes: aiResult.reasonCodes,
      latencyMs: totalLatencyMs
    });

    if (req.file?.buffer) {
      req.file.buffer.fill(0);
    }

    res.json({
      scanId,
      timestamp: persistedLog.timestamp,
      channel,
      privacyGuarantee: {
        rawPayloadStored: false,
        bufferWiped: true,
        persistedFingerprint: ingestion.payloadSha256
      },
      stages: {
        ingestion: {
          spfDkim: ingestion.spfDkim,
          ipReputation: ingestion.ipReputation,
          binaryMetadata: ingestion.binaryMetadata,
          features: ingestion.features,
          latencyMs: ingestion.stageLatencyMs
        },
        aiCore: aiResult,
        decision: decisionResult
      },
      totalLatencyMs,
      telemetryRecord: persistedLog
    });
  } catch (error) {
    if (req.file?.buffer) {
      req.file.buffer.fill(0);
    }
    res.status(500).json({
      error: 'Pipeline execution error',
      details: error.message
    });
  }
});

app.post('/api/feedback', (req, res) => {
  try {
    const { scanId, verdict } = req.body;
    if (!scanId || !verdict) {
      return res.status(400).json({ error: 'scanId and verdict are required' });
    }
    const result = applyFederatedFeedback({ scanId, verdict });
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/quarantine/override', (req, res) => {
  const { scanId, action } = req.body;
  if (!scanId || !action) {
    return res.status(400).json({ error: 'scanId and action are required' });
  }
  const updated = updateLogEntry(scanId, {
    decision: action === 'RELEASE' ? 'SAFE_DELIVERY' : 'BLOCK_QUARANTINE',
    overrideStatus: action === 'RELEASE' ? 'MANUAL_RELEASE_OVERRIDE' : 'MANUAL_QUARANTINE_LOCK'
  });
  if (!updated) {
    return res.status(404).json({ error: 'Telemetry record not found' });
  }
  res.json({ updated });
});

app.listen(PORT, () => {
  console.log(`[TrueShield Intelligence] Privacy-first pipeline active on http://localhost:${PORT}`);
});
