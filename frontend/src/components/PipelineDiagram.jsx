import React from 'react';
import {
  Smartphone,
  PhoneCall,
  Mail,
  FileText,
  Image as ImageIcon,
  QrCode,
  ShieldCheck,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowRight
} from 'lucide-react';

const INPUT_ICONS = [
  { id: 'sms', label: 'SMS', icon: Smartphone },
  { id: 'voice', label: 'Voice', icon: PhoneCall },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'pdf', label: 'PDF', icon: FileText },
  { id: 'image', label: 'Image', icon: ImageIcon },
  { id: 'qr', label: 'QR Code', icon: QrCode }
];

export default function PipelineDiagram({ activeChannel, scanResult, isScanning }) {
  const decision = scanResult?.stages?.decision?.decision;
  const isBlocked = decision === 'BLOCK_QUARANTINE';
  const isSafe = decision === 'SAFE_DELIVERY';

  return (
    <div className="rounded-xl border border-cyan-500/25 bg-navy-900/90 p-5 shadow-xl backdrop-blur">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-300">
            Real-Time Detection Pipeline Architecture
          </h2>
          <p className="text-xs text-slate-400">
            Live ephemeral execution path — zero raw payloads written to persistent storage
          </p>
        </div>
        {scanResult && (
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="rounded border border-slate-700 bg-navy-950 px-2.5 py-1 text-cyan-300">
              SCAN ID: {scanResult.scanId}
            </span>
            <span className="rounded border border-slate-700 bg-navy-950 px-2.5 py-1 text-slate-300">
              LATENCY: {scanResult.totalLatencyMs} ms
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-11 lg:items-stretch">
        <div className="rounded-lg border border-slate-700/80 bg-navy-950/90 p-3 lg:col-span-2">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            1. Inputs Layer
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {INPUT_ICONS.map(({ id, label, icon: Icon }) => {
              const active = activeChannel === id;
              return (
                <div
                  key={id}
                  className={`flex items-center gap-1.5 rounded border px-2 py-1.5 text-xs transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 font-semibold text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                      : 'border-slate-800 bg-navy-900/60 text-slate-500'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden items-center justify-center lg:flex">
          <ArrowRight className={`h-5 w-5 ${isScanning || scanResult ? 'text-cyan-400 flow-active' : 'text-slate-700'}`} />
        </div>

        <div
          className={`rounded-lg border p-3 transition lg:col-span-2 ${
            scanResult || isScanning
              ? 'border-cyan-500/60 bg-cyan-950/20 shadow-[0_0_16px_rgba(6,182,212,0.12)]'
              : 'border-slate-700/80 bg-navy-950/90'
          }`}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              2. Ingestion & Prep
            </span>
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
          </div>
          <ul className="space-y-1.5 text-[11px] text-slate-300">
            <li className="flex items-center justify-between rounded bg-navy-900/90 px-2 py-1">
              <span>SPF/DKIM Check</span>
              <span className="font-mono text-cyan-300">
                {scanResult ? scanResult.stages.ingestion.spfDkim.spf : 'READY'}
              </span>
            </li>
            <li className="flex items-center justify-between rounded bg-navy-900/90 px-2 py-1">
              <span>IP / URI Rep</span>
              <span className="font-mono text-cyan-300">
                {scanResult ? `${scanResult.stages.ingestion.ipReputation.reputationRisk}%` : 'READY'}
              </span>
            </li>
            <li className="flex items-center justify-between rounded bg-navy-900/90 px-2 py-1">
              <span>SHA-256 Hash</span>
              <span className="font-mono text-emerald-400">
                {scanResult ? 'WIPED_RAM' : 'EPHEMERAL'}
              </span>
            </li>
          </ul>
        </div>

        <div className="hidden items-center justify-center lg:flex">
          <ArrowRight className={`h-5 w-5 ${isScanning || scanResult ? 'text-cyan-400 flow-active' : 'text-slate-700'}`} />
        </div>

        <div
          className={`rounded-lg border p-3 transition lg:col-span-2 ${
            scanResult || isScanning
              ? 'border-cyan-400/70 bg-cyan-950/30 shadow-[0_0_20px_rgba(34,211,238,0.16)]'
              : 'border-slate-700/80 bg-navy-950/90'
          }`}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              3. Multi-Modal AI
            </span>
            <Cpu className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between rounded bg-navy-900/90 px-2 py-1">
              <span className="text-slate-300">NLP Engine</span>
              <span className="font-mono font-semibold text-cyan-300">
                {scanResult ? `${scanResult.stages.aiCore.modalities.nlp.score}/100` : '--'}
              </span>
            </div>
            <div className="flex justify-between rounded bg-navy-900/90 px-2 py-1">
              <span className="text-slate-300">Voice Analytics</span>
              <span className="font-mono font-semibold text-cyan-300">
                {scanResult ? `${scanResult.stages.aiCore.modalities.voice.score}/100` : '--'}
              </span>
            </div>
            <div className="flex justify-between rounded bg-navy-900/90 px-2 py-1">
              <span className="text-slate-300">Vision/Sandbox</span>
              <span className="font-mono font-semibold text-cyan-300">
                {scanResult ? `${scanResult.stages.aiCore.modalities.visionSandbox.score}/100` : '--'}
              </span>
            </div>
          </div>
        </div>

        <div className="hidden items-center justify-center lg:flex">
          <ArrowRight
            className={`h-5 w-5 ${
              isBlocked ? 'text-rose-400 flow-active' : isSafe ? 'text-emerald-400 flow-active' : 'text-slate-700'
            }`}
          />
        </div>

        <div className="flex flex-col justify-between gap-2 lg:col-span-2">
          <div
            className={`rounded-lg border p-2.5 transition ${
              isBlocked
                ? 'border-rose-500 bg-rose-950/40 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.25)]'
                : 'border-slate-800 bg-navy-950/70 text-slate-500'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                BLOCK / QUARANTINE
              </span>
              {isBlocked && <span className="font-mono text-[11px] text-rose-300">ACTIVE</span>}
            </div>
          </div>

          <div
            className={`rounded-lg border p-2.5 transition ${
              isSafe
                ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                : 'border-slate-800 bg-navy-950/70 text-slate-500'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                SAFE DELIVERY
              </span>
              {isSafe && <span className="font-mono text-[11px] text-emerald-300">ACTIVE</span>}
            </div>
          </div>

          <div className="rounded-lg border border-indigo-500/40 bg-indigo-950/20 px-2.5 py-1.5 text-[11px] text-indigo-300">
            <div className="flex items-center justify-between font-medium">
              <span className="flex items-center gap-1.5">
                <RefreshCw className="h-3.5 w-3.5 text-indigo-400" />
                5. Federated Loop
              </span>
              <span className="font-mono text-[10px]">ZERO-PII</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
