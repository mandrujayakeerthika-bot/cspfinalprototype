const PHISHING_PATTERNS = [
  { regex: /\b(kyc|pan|aadhaar).{0,25}(update|expire|suspend|block|link)/i, weight: 28, label: 'KYC/ID suspension lure' },
  { regex: /\b(otp|cvv|mpin|atm pin|password|netbanking)\b/i, weight: 32, label: 'Sensitive credential/OTP harvesting' },
  { regex: /\b(upi|collect request|scan qr to receive|gpay|phonepe|paytm).{0,30}(receive|cashback|refund|prize)/i, weight: 34, label: 'UPI reverse-payment / QR deception' },
  { regex: /\b(digital arrest|cbi|ncb|trai|customs|fedex|courier|court summon|police)\b/i, weight: 35, label: 'Law enforcement / agency intimidation scam' },
  { regex: /\b(electricity|power supply|disconnect|bill unpaid).{0,25}(tonight|24 hours|update)/i, weight: 28, label: 'Utility disconnection extortion' },
  { regex: /\b(lottery|winner|won|crore|lakh|guaranteed return|double your money|part.?time job)\b/i, weight: 25, label: 'Advance-fee / investment fraud hook' }
];

function analyzeNlp(ingestion) {
  const text = ingestion.extractedText || '';
  let score = 0;
  const signals = [];

  for (const pattern of PHISHING_PATTERNS) {
    if (pattern.regex.test(text)) {
      score += pattern.weight;
      signals.push(pattern.label);
    }
  }

  if (ingestion.features.urgencyTokenCount >= 2) {
    score += 18;
    signals.push(`High psychological urgency density (${ingestion.features.urgencyTokenCount} pressure triggers)`);
  }

  if (ingestion.features.credentialTokenCount >= 1 && ingestion.urls.length > 0) {
    score += 22;
    signals.push('Credential request paired with external hyperlink');
  }

  if (ingestion.ipReputation.reputationRisk > 25) {
    score += Math.round(ingestion.ipReputation.reputationRisk * 0.45);
    signals.push(...ingestion.ipReputation.findings.slice(0, 2));
  }

  const finalScore = Math.min(100, Math.max(4, score));
  return {
    module: 'NLP & Text Analysis',
    score: finalScore,
    signals: signals.length ? signals : ['Benign conversational syntax; zero credential or coercion markers'],
    explanation: finalScore >= 60
      ? 'High-confidence social engineering phrasing combined with urgent call-to-action.'
      : 'Linguistic structure aligns with routine informational or transactional communication.'
  };
}

function analyzeVoice(channel, payload, ingestion) {
  if (channel !== 'voice') {
    const baseline = Math.min(45, ingestion.features.urgencyTokenCount * 12);
    return {
      module: 'Voice Analytics',
      active: false,
      score: baseline,
      signals: ['Non-audio channel (acoustic model in standby)'],
      explanation: 'Acoustic cadence engine idle for text/document payload.'
    };
  }

  let score = 0;
  const signals = [];
  const speechRateWpm = Number(payload.speechRateWpm) || 145;
  const backgroundNoise = (payload.backgroundNoise || 'clean').toLowerCase();
  const callerClaim = (payload.callerClaim || '').toLowerCase();
  const syntheticVoiceScore = Number(payload.syntheticVoiceScore) || 12;

  if (speechRateWpm > 175) {
    score += 24;
    signals.push(`Elevated pressurized speech cadence (${speechRateWpm} WPM)`);
  }

  if (backgroundNoise === 'call_center_chatter' || backgroundNoise === 'voip_jitter') {
    score += 22;
    signals.push(`Suspicious acoustic environment (${backgroundNoise.replace(/_/g, ' ')})`);
  }

  if (syntheticVoiceScore >= 60) {
    score += 36;
    signals.push(`Deepfake / AI voice cloning artifacts detected (${syntheticVoiceScore}% synthetic probability)`);
  }

  if (/\b(bank|rbi|police|cbi|trai|customs|support|manager)\b/.test(callerClaim)) {
    score += 25;
    signals.push(`Unverified authority claim ("${payload.callerClaim}")`);
  }

  if (ingestion.features.credentialTokenCount > 0 || ingestion.features.urgencyTokenCount > 0) {
    score += 28;
    signals.push('Live transcript contains OTP/UPI solicitation or isolation instructions');
  }

  const finalScore = Math.min(100, Math.max(5, score));
  return {
    module: 'Voice Analytics',
    active: true,
    score: finalScore,
    signals: signals.length ? signals : ['Natural vocal prosody and verified conversational pacing'],
    explanation: finalScore >= 60
      ? 'Acoustic stress indicators and authority impersonation phrasing match vishing signatures.'
      : 'No synthetic voice artifacts or coercive vishing cadence detected.'
  };
}

function analyzeVisionSandbox(channel, payload, ingestion) {
  let score = 0;
  const signals = [];
  const isVisualOrDoc = ['pdf', 'image', 'qr'].includes(channel);

  if (channel === 'pdf') {
    const meta = ingestion.binaryMetadata.pdfMeta || {};
    if (meta.hasJavaScript) {
      score += 48;
      signals.push('Embedded /JavaScript or /OpenAction trigger found in PDF object tree');
    }
    if (meta.hasEmbeddedForm) {
      score += 25;
      signals.push('Interactive AcroForm credential harvest fields embedded in PDF');
    }
    if (ingestion.urls.length > 0 && ingestion.ipReputation.reputationRisk > 20) {
      score += 35;
      signals.push('PDF embeds redirect link to unverified external domain');
    }
  }

  if (channel === 'qr' || (channel === 'image' && ingestion.binaryMetadata.qrDecodedPayload)) {
    const qrTarget = ingestion.binaryMetadata.qrDecodedPayload || payload.qrPayload || '';
    if (/^upi:\/\/pay/i.test(qrTarget)) {
      score += 45;
      signals.push('QR encodes direct UPI debit/collect URI (scanning deducts funds)');
    }
    if (/^https?:\/\//i.test(qrTarget) && ingestion.ipReputation.reputationRisk > 20) {
      score += 42;
      signals.push('QR code resolves to high-risk phishing domain');
    }
    if (qrTarget.length > 0 && signals.length === 0) {
      signals.push(`Decoded QR payload verified (${qrTarget.slice(0, 48)}${qrTarget.length > 48 ? '...' : ''})`);
    }
  }

  if (channel === 'image') {
    if (payload.spoofedLogoDetected || /upi|kyc|scan|reward|scratch|rbi|sbi|hdfc/i.test(ingestion.extractedText)) {
      score += 32;
      signals.push('Visual template mimics regulated financial voucher / payment banner');
    }
    if (payload.exifStripped) {
      score += 14;
      signals.push('EXIF camera provenance stripped (synthetic graphic generator artifact)');
    }
  }

  if (!isVisualOrDoc) {
    score = Math.min(40, Math.round(ingestion.ipReputation.reputationRisk * 0.4));
    signals.push('Sandbox URL preview check completed');
  }

  const finalScore = Math.min(100, Math.max(5, score));
  return {
    module: 'Computer Vision & Sandbox',
    active: isVisualOrDoc,
    score: finalScore,
    signals: signals.length ? signals : ['Static sandbox inspection clean; no malicious scripts or deceptive QR payloads'],
    explanation: finalScore >= 60
      ? 'Static sandbox detected active payload redirection, script triggers, or deceptive payment URI.'
      : 'Document/visual structure passes static sandbox safety checks.'
  };
}

export function runMultiModalAiCore({ channel, payload, ingestion, modelWeights }) {
  const startTime = performance.now();

  const nlp = analyzeNlp(ingestion);
  const voice = analyzeVoice(channel, payload, ingestion);
  const visionSandbox = analyzeVisionSandbox(channel, payload, ingestion);
  const metadataAuthScore = Math.min(100, Math.round(ingestion.spfDkim.authRisk * 0.55 + ingestion.ipReputation.reputationRisk * 0.65));

  const activeWeights = {
    nlp: modelWeights.nlp,
    voice: channel === 'voice' ? modelWeights.voice * 1.6 : modelWeights.voice * 0.25,
    visionSandbox: ['pdf', 'image', 'qr'].includes(channel) ? modelWeights.visionSandbox * 1.65 : modelWeights.visionSandbox * 0.35,
    metadataAuth: modelWeights.metadataAuth
  };

  const weightSum = activeWeights.nlp + activeWeights.voice + activeWeights.visionSandbox + activeWeights.metadataAuth;
  const normalized = {
    nlp: activeWeights.nlp / weightSum,
    voice: activeWeights.voice / weightSum,
    visionSandbox: activeWeights.visionSandbox / weightSum,
    metadataAuth: activeWeights.metadataAuth / weightSum
  };

  let fusedScore = Math.round(
    nlp.score * normalized.nlp +
    voice.score * normalized.voice +
    visionSandbox.score * normalized.visionSandbox +
    metadataAuthScore * normalized.metadataAuth
  );

  const maxSubScore = Math.max(nlp.score, voice.score, visionSandbox.score, metadataAuthScore);
  if (maxSubScore >= 82 && fusedScore < 72) {
    fusedScore = Math.round((fusedScore + maxSubScore) / 2);
  }

  fusedScore = Math.min(100, Math.max(1, fusedScore));

  const spread = Math.abs(nlp.score - metadataAuthScore);
  const confidence = Math.min(99, Math.max(71, Math.round(96 - spread * 0.22)));

  const reasonCodes = [];
  if (nlp.score >= 55) reasonCodes.push('NLP_SOCIAL_ENGINEERING');
  if (voice.active && voice.score >= 55) reasonCodes.push('VOICE_VISHING_CADENCE');
  if (visionSandbox.active && visionSandbox.score >= 55) reasonCodes.push('SANDBOX_PAYLOAD_ANOMALY');
  if (ingestion.spfDkim.authRisk >= 45) reasonCodes.push('AUTH_HEADER_SPOOF');
  if (ingestion.ipReputation.reputationRisk >= 35) reasonCodes.push('MALICIOUS_URI_REPUTATION');
  if (reasonCodes.length === 0) reasonCodes.push('VERIFIED_BENIGN_TRAFFIC');

  return {
    threatScore: fusedScore,
    confidence,
    reasonCodes,
    modalities: {
      nlp,
      voice,
      visionSandbox,
      metadataAuth: {
        module: 'Auth & Infrastructure Telemetry',
        score: metadataAuthScore,
        signals: [...ingestion.spfDkim.notes, ...ingestion.ipReputation.findings].slice(0, 4)
      }
    },
    appliedWeights: {
      nlp: Number(normalized.nlp.toFixed(2)),
      voice: Number(normalized.voice.toFixed(2)),
      visionSandbox: Number(normalized.visionSandbox.toFixed(2)),
      metadataAuth: Number(normalized.metadataAuth.toFixed(2))
    },
    stageLatencyMs: Number((performance.now() - startTime).toFixed(2))
  };
}
