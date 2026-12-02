import React, { useState, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  PhoneCall,
  Mail,
  FileText,
  Image as ImageIcon,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Play,
  Mic,
  MicOff,
  Upload,
  Sparkles
} from 'lucide-react';
import { CHANNEL_PRESETS } from '../presets.js';

const CHANNELS = [
  { id: 'sms', label: 'SMS', icon: Smartphone },
  { id: 'voice', label: 'Voice Calls', icon: PhoneCall },
  { id: 'email', label: 'Emails', icon: Mail },
  { id: 'pdf', label: 'PDFs', icon: FileText },
  { id: 'image', label: 'Images', icon: ImageIcon },
  { id: 'qr', label: 'QR Codes', icon: QrCode }
];

export default function InputSimulator({ activeChannel, setActiveChannel, onRunScan, isScanning }) {
  const [formState, setFormState] = useState(() => structuredClone(CHANNEL_PRESETS));
  const [selectedFile, setSelectedFile] = useState(null);
  const [generatedQrPreview, setGeneratedQrPreview] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const currentData = formState[activeChannel];

  const updateField = (field, value) => {
    setFormState((prev) => ({
      ...prev,
      [activeChannel]: {
        ...prev[activeChannel],
        [field]: value
      }
    }));
  };

  const applyPreset = async (type) => {
    const preset = structuredClone(CHANNEL_PRESETS[activeChannel][type]);
    setSelectedFile(null);
    setGeneratedQrPreview('');

    setFormState((prev) => ({
      ...prev,
      [activeChannel]: preset
    }));

    if (activeChannel === 'qr' && preset.qrPayload) {
      try {
        const dataUrl = await QRCode.toDataURL(preset.qrPayload, { width: 240, margin: 2 });
        setGeneratedQrPreview(dataUrl);
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], `sample_${type}_qr.png`, { type: 'image/png' });
        setSelectedFile(file);
      } catch {
        // Fallback to text payload
      }
    }
  };

  const toggleSpeechCapture = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Browser Web Speech API is not supported in this browser. Use Chrome/Edge or edit transcript directly.');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      updateField('transcript', `${currentData.transcript ? currentData.transcript + ' ' : ''}${spoken}`);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onRunScan({
      channel: activeChannel,
      payload: currentData,
      file: selectedFile
    });
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-5 shadow-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Multi-Channel Input Simulator</h2>
          <p className="text-xs text-slate-400">
            Select a channel, load a 1-click demo preset or upload real files, and execute pipeline inspection.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset('scam')}
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Sample Scam
          </button>
          <button
            type="button"
            onClick={() => applyPreset('safe')}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Sample Safe
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {CHANNELS.map(({ id, label, icon: Icon }) => {
          const active = activeChannel === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveChannel(id);
                setSelectedFile(null);
                setGeneratedQrPreview('');
              }}
              className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition ${
                active
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-[0_0_15px_rgba(34,211,238,0.15)]'
                  : 'border-slate-800 bg-navy-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {activeChannel === 'sms' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Sender ID / DLT Header</label>
              <input
                type="text"
                value={currentData.senderId}
                onChange={(e) => updateField('senderId', e.target.value)}
                placeholder="e.g. AD-HDFCBK or +919820441920"
                className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">SMS Message Body</label>
              <textarea
                rows={4}
                value={currentData.text}
                onChange={(e) => updateField('text', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </>
        )}

        {activeChannel === 'voice' && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Claimed Caller Identity</label>
                <input
                  type="text"
                  value={currentData.callerClaim}
                  onChange={(e) => updateField('callerClaim', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Cadence ({currentData.speechRateWpm} WPM)
                </label>
                <input
                  type="range"
                  min="90"
                  max="230"
                  value={currentData.speechRateWpm}
                  onChange={(e) => updateField('speechRateWpm', Number(e.target.value))}
                  className="mt-2 w-full accent-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Synthetic / Deepfake Risk ({currentData.syntheticVoiceScore}%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={currentData.syntheticVoiceScore}
                  onChange={(e) => updateField('syntheticVoiceScore', Number(e.target.value))}
                  className="mt-2 w-full accent-rose-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Acoustic Environment</label>
                <select
                  value={currentData.backgroundNoise}
                  onChange={(e) => updateField('backgroundNoise', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="clean">Clean / Verified PSTN Line</option>
                  <option value="call_center_chatter">Spoofed Call Center Background Chatter</option>
                  <option value="voip_jitter">High-Jitter International VoIP Gateway</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Audio File (Optional Ephemeral Upload)</label>
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-300 hover:border-cyan-400">
                  <span className="truncate">{selectedFile ? selectedFile.name : 'Upload .wav / .mp3'}</span>
                  <Upload className="h-3.5 w-3.5 text-cyan-400" />
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Live Call Transcript (or Web Speech Mic)</label>
                <button
                  type="button"
                  onClick={toggleSpeechCapture}
                  className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                    isListening ? 'bg-rose-500/20 text-rose-300' : 'bg-cyan-500/15 text-cyan-300'
                  }`}
                >
                  {isListening ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                  {isListening ? 'Stop Mic' : 'Speak Live'}
                </button>
              </div>
              <textarea
                rows={3}
                value={currentData.transcript}
                onChange={(e) => updateField('transcript', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </>
        )}

        {activeChannel === 'email' && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">From Address</label>
                <input
                  type="text"
                  value={currentData.sender}
                  onChange={(e) => updateField('sender', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Reply-To Header</label>
                <input
                  type="text"
                  value={currentData.replyTo}
                  onChange={(e) => updateField('replyTo', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['spfStatus', 'dkimStatus', 'dmarcStatus'].map((authKey) => (
                <div key={authKey}>
                  <label className="mb-1 block text-[11px] font-medium uppercase text-slate-400">
                    {authKey.replace('Status', '')}
                  </label>
                  <select
                    value={currentData[authKey]}
                    onChange={(e) => updateField(authKey, e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-navy-950 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="pass">PASS</option>
                    <option value="softfail">SOFTFAIL</option>
                    <option value="fail">FAIL</option>
                  </select>
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Subject Line</label>
              <input
                type="text"
                value={currentData.subject}
                onChange={(e) => updateField('subject', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Email Body</label>
              <textarea
                rows={3}
                value={currentData.body}
                onChange={(e) => updateField('body', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </>
        )}

        {activeChannel === 'pdf' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Upload Real PDF Document (Parsed Ephemerally via `pdf-parse`)
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-cyan-500/40 bg-navy-950 px-3 py-2.5 text-xs text-slate-200 hover:border-cyan-400">
                <span className="truncate">
                  {selectedFile ? `Loaded: ${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)` : 'Choose .pdf file or use simulated PDF payload below'}
                </span>
                <Upload className="h-4 w-4 text-cyan-400" />
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(currentData.hasJavaScript)}
                  onChange={(e) => updateField('hasJavaScript', e.target.checked)}
                  className="accent-cyan-400"
                />
                Simulate Embedded `/JavaScript` Action
              </label>
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(currentData.hasEmbeddedForm)}
                  onChange={(e) => updateField('hasEmbeddedForm', e.target.checked)}
                  className="accent-cyan-400"
                />
                Simulate Interactive `AcroForm`
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Fallback Simulated PDF Text</label>
              <textarea
                rows={3}
                value={currentData.text}
                onChange={(e) => updateField('text', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </>
        )}

        {activeChannel === 'image' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Upload Image (Real Jimp Dimensions + QR/EXIF Heuristics)
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-cyan-500/40 bg-navy-950 px-3 py-2.5 text-xs text-slate-200 hover:border-cyan-400">
                <span className="truncate">
                  {selectedFile ? `Loaded: ${selectedFile.name}` : 'Choose .png / .jpg / .webp image'}
                </span>
                <Upload className="h-4 w-4 text-cyan-400" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(currentData.spoofedLogoDetected)}
                  onChange={(e) => updateField('spoofedLogoDetected', e.target.checked)}
                  className="accent-cyan-400"
                />
                Brand Voucher Visual Template
              </label>
              <label className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(currentData.exifStripped)}
                  onChange={(e) => updateField('exifStripped', e.target.checked)}
                  className="accent-cyan-400"
                />
                Stripped Camera EXIF Metadata
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Extracted / Simulated OCR Overlay Text</label>
              <textarea
                rows={3}
                value={currentData.ocrText}
                onChange={(e) => updateField('ocrText', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </>
        )}

        {activeChannel === 'qr' && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Upload QR Code Image (Real Pixel Decode via `jsQR`)
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-cyan-500/40 bg-navy-950 px-3 py-2.5 text-xs text-slate-200 hover:border-cyan-400">
                  <span className="truncate">
                    {selectedFile ? `QR Image Ready: ${selectedFile.name}` : 'Upload QR .png / .jpg'}
                  </span>
                  <Upload className="h-4 w-4 text-cyan-400" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      setGeneratedQrPreview('');
                      setSelectedFile(e.target.files?.[0] || null);
                    }}
                  />
                </label>

                <label className="mb-1 mt-3 block text-xs font-medium text-slate-300">
                  QR URI / Payload String
                </label>
                <input
                  type="text"
                  value={currentData.qrPayload}
                  onChange={(e) => updateField('qrPayload', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-col items-center justify-center rounded-lg border border-slate-800 bg-navy-950 p-2">
                {generatedQrPreview ? (
                  <>
                    <img src={generatedQrPreview} alt="Generated QR Sample" className="h-24 w-24 rounded bg-white p-1" />
                    <span className="mt-1 text-[10px] text-cyan-300">Live Pixel QR</span>
                  </>
                ) : (
                  <div className="text-center text-[11px] text-slate-500">
                    Click Sample Scam/Safe to generate real QR bitmap
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={isScanning}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-navy-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50"
        >
          {isScanning ? (
            <>
              <Sparkles className="h-4 w-4 animate-spin" />
              Executing Ephemeral Detection Pipeline...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              Run Real-Time Threat Inspection
            </>
          )}
        </button>
      </form>
    </div>
  );
}
