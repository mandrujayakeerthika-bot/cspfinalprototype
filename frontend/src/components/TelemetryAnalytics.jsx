import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip
} from 'recharts';
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Cpu,
  Terminal,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';

export default function TelemetryAnalytics({ scanResult, onSubmitFeedback, feedbackSubmitting }) {
  if (!scanResult) {
    return (
      <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-xl border border-slate-800 bg-navy-900/70 p-6 text-center">
        <Cpu className="mb-3 h-10 w-10 text-cyan-400/60" />
        <h3 className="text-sm font-semibold text-slate-200">Awaiting Payload Inspection</h3>
        <p className="mt-1 max-w-md text-xs text-slate-400">
          Select any input channel on the left and click <span className="text-cyan-300">Sample Scam</span> or{' '}
          <span className="text-emerald-300">Sample Safe</span> to inspect live SPF/DKIM checks, multi-modal AI fusion scores, and privacy telemetry.
        </p>
      </div>
    );
  }

  const { stages, privacyGuarantee, scanId, telemetryRecord } = scanResult;
  const { aiCore, decision, ingestion } = stages;
  const isBlocked = decision.isBlocked;

  const radarData = [
    { subject: 'NLP & Lexical', score: aiCore.modalities.nlp.score },
    { subject: 'Voice Cadence', score: aiCore.modalities.voice.score },
    { subject: 'Vision/Sandbox', score: aiCore.modalities.visionSandbox.score },
    { subject: 'Auth/SPF/DKIM', score: aiCore.modalities.metadataAuth.score },
    { subject: 'URI/IP Rep', score: ingestion.ipReputation.reputationRisk }
  ];

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-navy-900/90 p-5 shadow-xl">
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
          isBlocked
            ? 'border-rose-500/60 bg-rose-950/35 text-rose-100'
            : 'border-emerald-500/60 bg-emerald-950/35 text-emerald-100'
        }`}
      >
        <div className="flex items-center gap-3">
          {isBlocked ? (
            <ShieldAlert className="h-8 w-8 shrink-0 text-rose-400" />
          ) : (
            <ShieldCheck className="h-8 w-8 shrink-0 text-emerald-400" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-wide">
                {isBlocked ? 'BLOCKED & QUARANTINED' : 'VERIFIED SAFE DELIVERY'}
              </span>
              <span className="rounded bg-black/30 px-2 py-0.5 font-mono text-[11px]">
                Confidence: {aiCore.confidence}%
              </span>
            </div>
            <p className="mt-0.5 text-xs opacity-90">{decision.actionTaken}</p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] uppercase tracking-wider opacity-75">Fused Threat Score</div>
          <div className="font-mono text-3xl font-extrabold">
            {aiCore.threatScore}
            <span className="text-sm font-normal opacity-70">/100</span>
          </div>
          <div className="font-mono text-[10px] opacity-75">Threshold: {decision.thresholdUsed}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-navy-950/80 p-3">
          <div className="mb-1 text-xs font-semibold text-cyan-300">Multi-Modal Risk Vector</div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar
                  name="Risk Score"
                  dataKey="score"
                  stroke={isBlocked ? '#f43f5e' : '#10b981'}
                  fill={isBlocked ? '#f43f5e' : '#10b981'}
                  fillOpacity={0.3}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a1324',
                    borderColor: '#334155',
                    fontSize: '12px',
                    color: '#f8fafc'
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-slate-800 bg-navy-950/80 p-3 text-xs">
          <div className="flex items-center justify-between font-semibold text-cyan-300">
            <span>Stage 2: Pre-Processing & Auth</span>
            <span className="font-mono text-[11px] text-slate-400">{ingestion.latencyMs} ms</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
            <div className="rounded bg-navy-900 p-1.5 text-center">
              <div className="text-[10px] text-slate-400">SPF</div>
              <div className={ingestion.spfDkim.spf === 'FAIL' ? 'text-rose-400' : 'text-emerald-400'}>
                {ingestion.spfDkim.spf}
              </div>
            </div>
            <div className="rounded bg-navy-900 p-1.5 text-center">
              <div className="text-[10px] text-slate-400">DKIM</div>
              <div className={ingestion.spfDkim.dkim === 'FAIL' ? 'text-rose-400' : 'text-emerald-400'}>
                {ingestion.spfDkim.dkim}
              </div>
            </div>
            <div className="rounded bg-navy-900 p-1.5 text-center">
              <div className="text-[10px] text-slate-400">URIs</div>
              <div className="text-cyan-300">{ingestion.ipReputation.extractedUrlsCount}</div>
            </div>
          </div>

          {ingestion.binaryMetadata?.qrDecodedPayload && (
            <div className="rounded border border-cyan-500/30 bg-cyan-950/20 p-2 font-mono text-[11px] text-cyan-200">
              QR Decoded: {ingestion.binaryMetadata.qrDecodedPayload}
            </div>
          )}

          <div className="rounded border border-slate-800 bg-navy-900/90 p-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
              <Lock className="h-3.5 w-3.5" />
              Privacy-First Ephemeral Guarantee
            </div>
            <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
              SHA-256: {privacyGuarantee.persistedFingerprint}
            </p>
            <p className="text-[10px] text-slate-500">Raw buffer zeroed in RAM; zero PII persisted.</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-navy-950/80 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
            <Terminal className="h-3.5 w-3.5" />
            Multi-Modal Explainability & Reason Codes
          </span>
          <div className="flex flex-wrap gap-1">
            {aiCore.reasonCodes.map((code) => (
              <span
                key={code}
                className="rounded border border-slate-700 bg-navy-900 px-2 py-0.5 font-mono text-[10px] text-amber-300"
              >
                {code}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {['nlp', 'voice', 'visionSandbox'].map((key) => {
            const mod = aiCore.modalities[key];
            return (
              <div key={key} className="rounded border border-slate-800/90 bg-navy-900/70 p-2.5 text-xs">
                <div className="flex items-center justify-between font-semibold text-slate-200">
                  <span>{mod.module}</span>
                  <span className="font-mono text-cyan-300">{mod.score}</span>
                </div>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-400">
                  {mod.signals.slice(0, 2).map((sig, i) => (
                    <li key={i} className="leading-snug">
                      • {sig}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-500/30 bg-indigo-950/20 px-3.5 py-2.5">
        <div className="text-xs">
          <span className="font-semibold text-indigo-200">Federated Learning Feedback Loop:</span>{' '}
          <span className="text-slate-400">
            Submit verdict to update global model weights without sharing raw message content.
          </span>
        </div>

        {telemetryRecord?.feedbackSubmitted ? (
          <span className="rounded-md border border-indigo-400/40 bg-indigo-500/20 px-2.5 py-1 font-mono text-xs text-indigo-200">
            VERDICT LOGGED: {telemetryRecord.feedbackSubmitted}
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={feedbackSubmitting}
              onClick={() => onSubmitFeedback(scanId, 'CONFIRMED_THREAT')}
              className="flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              Confirmed Threat
            </button>
            <button
              type="button"
              disabled={feedbackSubmitting}
              onClick={() => onSubmitFeedback(scanId, 'FALSE_POSITIVE')}
              className="flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
            >
              <ThumbsDown className="h-3.5 w-3.5" />
              False Positive
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
