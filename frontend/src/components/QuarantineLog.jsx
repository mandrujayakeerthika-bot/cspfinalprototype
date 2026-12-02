import React from 'react';
import { ShieldAlert, ShieldCheck, Unlock, Lock, Database } from 'lucide-react';

export default function QuarantineLog({ auditLogs, onOverride }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-5 shadow-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-white">Anonymized Audit & Quarantine Log</h2>
            <p className="text-xs text-slate-400">
              Persists SHA-256 fingerprints, risk scores, and reason codes only — zero raw message content stored
            </p>
          </div>
        </div>
        <span className="rounded border border-slate-700 bg-navy-950 px-2.5 py-1 font-mono text-xs text-slate-300">
          RECORDS: {auditLogs.length}
        </span>
      </div>

      {auditLogs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-800 bg-navy-950/60 p-6 text-center text-xs text-slate-500">
          No telemetry records yet. Run a scan above to populate the anonymized audit trail.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-3">Scan ID</th>
                <th className="py-2 pr-3">Channel</th>
                <th className="py-2 pr-3">Payload SHA-256</th>
                <th className="py-2 pr-3">Threat Score</th>
                <th className="py-2 pr-3">Routing Decision</th>
                <th className="py-2 pr-3">Reason Codes</th>
                <th className="py-2 text-right">Analyst Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {auditLogs.map((log) => {
                const blocked = log.decision === 'BLOCK_QUARANTINE';
                return (
                  <tr key={log.scanId} className="hover:bg-navy-950/60">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-cyan-300">{log.scanId}</td>
                    <td className="py-2.5 pr-3 uppercase text-slate-300">{log.channel}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">
                      {log.payloadSha256?.slice(0, 14)}...
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold">
                      <span className={blocked ? 'text-rose-400' : 'text-emerald-400'}>
                        {log.threatScore}/100
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      {blocked ? (
                        <span className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                          <ShieldAlert className="h-3 w-3" />
                          Quarantined
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          Safe Delivery
                        </span>
                      )}
                      {log.overrideStatus && (
                        <div className="mt-0.5 font-mono text-[10px] text-amber-300">{log.overrideStatus}</div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {(log.reasonCodes || []).slice(0, 2).map((rc) => (
                          <span key={rc} className="rounded bg-navy-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {rc}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 text-right">
                      {blocked ? (
                        <button
                          type="button"
                          onClick={() => onOverride(log.scanId, 'RELEASE')}
                          className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
                        >
                          <Unlock className="h-3 w-3" />
                          Release
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOverride(log.scanId, 'QUARANTINE')}
                          className="inline-flex items-center gap-1 rounded border border-slate-700 bg-navy-950 px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-rose-500/50 hover:text-rose-300"
                        >
                          <Lock className="h-3 w-3" />
                          Quarantine
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
