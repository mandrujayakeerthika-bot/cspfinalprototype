import React from 'react';
import { RefreshCw, Network, Sliders, CheckCircle } from 'lucide-react';

export default function FederatedPanel({ federatedModel }) {
  if (!federatedModel) return null;

  const weightEntries = [
    { key: 'nlp', label: 'NLP & Text Engine', value: federatedModel.weights.nlp, color: 'bg-cyan-400' },
    { key: 'visionSandbox', label: 'Vision & Sandbox', value: federatedModel.weights.visionSandbox, color: 'bg-indigo-400' },
    { key: 'voice', label: 'Voice Analytics', value: federatedModel.weights.voice, color: 'bg-amber-400' },
    { key: 'metadataAuth', label: 'SPF/DKIM & URI Rep', value: federatedModel.weights.metadataAuth, color: 'bg-emerald-400' }
  ];

  return (
    <div className="rounded-xl border border-indigo-500/30 bg-navy-900/90 p-5 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Network className="h-5 w-5 text-indigo-400" />
          <div>
            <h2 className="text-sm font-semibold text-white">Federated Learning & Global Model State</h2>
            <p className="text-xs text-slate-400">Aggregated differential weight updates across {federatedModel.participatingNodes} edge nodes</p>
          </div>
        </div>
        <span className="flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3 py-1 font-mono text-xs font-semibold text-indigo-200">
          <RefreshCw className="h-3 w-3" />
          {federatedModel.modelVersion}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-navy-950/90 p-2.5">
          <div className="text-[11px] text-slate-400">Global Accuracy</div>
          <div className="font-mono text-lg font-bold text-emerald-400">{federatedModel.globalAccuracy}%</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-950/90 p-2.5">
          <div className="text-[11px] text-slate-400">Block Threshold</div>
          <div className="font-mono text-lg font-bold text-cyan-300">{federatedModel.blockThreshold}/100</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-950/90 p-2.5">
          <div className="text-[11px] text-slate-400">False Positive Rate</div>
          <div className="font-mono text-lg font-bold text-amber-300">{federatedModel.falsePositiveRate}%</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-950/90 p-2.5">
          <div className="text-[11px] text-slate-400">Aggregation Round</div>
          <div className="font-mono text-lg font-bold text-indigo-300">#{federatedModel.roundNumber}</div>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span className="flex items-center gap-1.5 font-medium">
            <Sliders className="h-3.5 w-3.5 text-cyan-400" />
            Fusion Engine Modality Weights
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Reviews: {federatedModel.feedbackCounters.totalReviews} ({federatedModel.feedbackCounters.confirmedThreats} Threats / {federatedModel.feedbackCounters.falsePositives} FP)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {weightEntries.map((item) => (
            <div key={item.key} className="rounded-lg border border-slate-800/80 bg-navy-950/70 p-2">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-300">{item.label}</span>
                <span className="font-mono font-semibold text-white">{(item.value * 100).toFixed(1)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full ${item.color} transition-all duration-300`}
                  style={{ width: `${Math.min(100, item.value * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-400/90">
          <CheckCircle className="h-3.5 w-3.5" />
          <span>Privacy-Preserving FedAvg Active: Only gradient deltas & anonymized telemetry leave the edge.</span>
        </div>
      </div>
    </div>
  );
}
