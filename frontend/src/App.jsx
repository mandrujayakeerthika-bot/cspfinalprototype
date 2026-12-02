import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Lock, Activity } from 'lucide-react';
import PipelineDiagram from './components/PipelineDiagram.jsx';
import InputSimulator from './components/InputSimulator.jsx';
import TelemetryAnalytics from './components/TelemetryAnalytics.jsx';
import FederatedPanel from './components/FederatedPanel.jsx';
import QuarantineLog from './components/QuarantineLog.jsx';

export default function App() {
  const [activeChannel, setActiveChannel] = useState('sms');
  const [scanResult, setScanResult] = useState(null);
  const [systemState, setSystemState] = useState({ federatedModel: null, auditLogs: [] });
  const [isScanning, setIsScanning] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const fetchSystemState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Unable to reach TrueShield backend API');
      const data = await res.json();
      setSystemState(data);
      setErrorBanner('');
    } catch (err) {
      setErrorBanner('Backend API offline. Start the Express server on http://localhost:4000.');
    }
  }, []);

  useEffect(() => {
    fetchSystemState();
  }, [fetchSystemState]);

  const handleRunScan = async ({ channel, payload, file }) => {
    setIsScanning(true);
    setErrorBanner('');
    try {
      const formData = new FormData();
      formData.append('channel', channel);
      formData.append('payload', JSON.stringify(payload));
      if (file) {
        formData.append('file', file);
      }

      const res = await fetch('/api/scan', {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.details || data.error || 'Scan failed');
      }

      setScanResult(data);
      await fetchSystemState();
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmitFeedback = async (scanId, verdict) => {
    setFeedbackSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scanId, verdict })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Feedback submission failed');

      setScanResult((prev) =>
        prev && prev.scanId === scanId
          ? { ...prev, telemetryRecord: data.logEntry }
          : prev
      );
      await fetchSystemState();
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const handleQuarantineOverride = async (scanId, action) => {
    try {
      const res = await fetch('/api/quarantine/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scanId, action })
      });
      if (!res.ok) throw new Error('Override failed');
      await fetchSystemState();
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  return (
    <div className="cyber-grid min-h-screen text-slate-100">
      <header className="sticky top-0 z-20 border-b border-cyan-500/20 bg-navy-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 shadow-[0_0_20px_rgba(34,211,238,0.25)]">
              <Shield className="h-6 w-6 text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  TrueShield <span className="text-cyan-400">Intelligence</span>
                </h1>
                <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  ZERO-TRUST PIPELINE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Multi-Modal Scam & Phishing Interception • Ephemeral In-Memory Processing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-300">
              <Lock className="h-3.5 w-3.5" />
              <span>Privacy Mode: No Raw Storage</span>
            </div>
            <div className="hidden items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-900 px-3 py-1.5 font-mono text-slate-300 sm:flex">
              <Activity className="h-3.5 w-3.5 text-cyan-400" />
              <span>{systemState.federatedModel?.modelVersion || 'TS-FUSION'}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {errorBanner && (
          <div className="rounded-lg border border-rose-500/50 bg-rose-950/50 px-4 py-3 text-xs text-rose-200">
            {errorBanner}
          </div>
        )}

        <PipelineDiagram
          activeChannel={activeChannel}
          scanResult={scanResult}
          isScanning={isScanning}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <InputSimulator
              activeChannel={activeChannel}
              setActiveChannel={setActiveChannel}
              onRunScan={handleRunScan}
              isScanning={isScanning}
            />
          </div>
          <div className="lg:col-span-7">
            <TelemetryAnalytics
              scanResult={scanResult}
              onSubmitFeedback={handleSubmitFeedback}
              feedbackSubmitting={feedbackSubmitting}
            />
          </div>
        </div>

        <FederatedPanel federatedModel={systemState.federatedModel} />

        <QuarantineLog
          auditLogs={systemState.auditLogs || []}
          onOverride={handleQuarantineOverride}
        />
      </main>
    </div>
  );
}
