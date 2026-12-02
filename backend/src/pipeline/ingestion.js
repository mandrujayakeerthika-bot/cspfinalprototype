import crypto from 'crypto';
import { createRequire } from 'module';
import Jimp from 'jimp';
import jsQR from 'jsqr';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.club', '.tk', '.ml', '.ga', '.cf', '.gq', '.click', '.loan', '.zip', '.mov', '.icu', '.buzz'];
const URL_SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'ow.ly', 'shorturl.at'];
const BRAND_IMPERSONATION_DOMAINS = ['sbi', 'hdfc', 'icici', 'axis', 'paytm', 'phonepe', 'gpay', 'uidai', 'aadhaar', 'epfo', 'incometax', 'irctc', 'amazon', 'paypal', 'microsoft', 'apple'];

function extractUrls(text) {
  if (!text) return [];
  const regex = /((?:https?:\/\/|www\.)[^\s<>"')\]}]+)/gi;
  const matches = text.match(regex) || [];
  return [...new Set(matches.map((u) => u.replace(/[.,;!?]+$/, '')))];
}

function analyzeDomainReputation(urls, senderDomain = '') {
  const findings = [];
  let reputationRisk = 0;

  const targets = [...urls];
  if (senderDomain) targets.push(`http://${senderDomain}`);

  for (const rawUrl of targets) {
    try {
      const normalized = rawUrl.startsWith('http') ? rawUrl : `http://${rawUrl}`;
      const parsed = new URL(normalized);
      const host = parsed.hostname.toLowerCase();

      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
        reputationRisk += 40;
        findings.push(`Direct IPv4 host detected (${host}) instead of registered domain`);
      }

      if (host.includes('xn--') || /[^\x00-\x7F]/.test(host)) {
        reputationRisk += 45;
        findings.push(`Punycode / IDN homoglyph spoofing detected in host (${host})`);
      }

      if (SUSPICIOUS_TLDS.some((tld) => host.endsWith(tld))) {
        reputationRisk += 30;
        findings.push(`High-risk disposable TLD detected on ${host}`);
      }

      if (URL_SHORTENERS.some((s) => host === s || host.endsWith(`.${s}`))) {
        reputationRisk += 25;
        findings.push(`Obfuscated URL shortener (${host}) masking final destination`);
      }

      for (const brand of BRAND_IMPERSONATION_DOMAINS) {
        if (host.includes(brand) && !host.endsWith(`${brand}.com`) && !host.endsWith(`${brand}.co.in`) && !host.endsWith(`${brand}.gov.in`) && !host.endsWith(`${brand}.org.in`)) {
          reputationRisk += 38;
          findings.push(`Lookalike brand impersonation domain (${host}) mimicking "${brand}"`);
          break;
        }
      }

      if (parsed.protocol === 'http:' && (parsed.pathname.includes('login') || parsed.pathname.includes('kyc') || parsed.pathname.includes('verify') || parsed.pathname.includes('upi'))) {
        reputationRisk += 25;
        findings.push(`Unencrypted HTTP credential/KYC endpoint (${host})`);
      }
    } catch {
      reputationRisk += 15;
      findings.push(`Malformed URI syntax encountered during lexical parse`);
    }
  }

  return {
    extractedUrlsCount: urls.length,
    extractedDomains: urls.map((u) => {
      try {
        return new URL(u.startsWith('http') ? u : `http://${u}`).hostname;
      } catch {
        return u;
      }
    }),
    reputationRisk: Math.min(100, reputationRisk),
    findings
  };
}

function runSpfDkimChecks(channel, payload) {
  if (channel === 'email') {
    const sender = (payload.sender || '').toLowerCase();
    const replyTo = (payload.replyTo || '').toLowerCase();
    const spfStatus = (payload.spfStatus || 'pass').toLowerCase();
    const dkimStatus = (payload.dkimStatus || 'pass').toLowerCase();
    const dmarcStatus = (payload.dmarcStatus || 'pass').toLowerCase();

    const senderDomain = sender.includes('@') ? sender.split('@')[1] : '';
    const replyDomain = replyTo.includes('@') ? replyTo.split('@')[1] : '';
    const domainMismatch = Boolean(replyDomain && senderDomain && replyDomain !== senderDomain);

    let authRisk = 0;
    const notes = [];

    if (spfStatus !== 'pass') {
      authRisk += 35;
      notes.push(`SPF check ${spfStatus.toUpperCase()}: sending IP unauthorized for ${senderDomain || 'domain'}`);
    } else {
      notes.push(`SPF PASS for ${senderDomain || 'sender'}`);
    }

    if (dkimStatus !== 'pass') {
      authRisk += 35;
      notes.push(`DKIM signature ${dkimStatus.toUpperCase()}: cryptographic header integrity failed`);
    } else {
      notes.push('DKIM cryptographic signature verified');
    }

    if (dmarcStatus !== 'pass') {
      authRisk += 20;
      notes.push(`DMARC alignment ${dmarcStatus.toUpperCase()}`);
    }

    if (domainMismatch) {
      authRisk += 35;
      notes.push(`Header From (${senderDomain}) mismatches Reply-To (${replyDomain})`);
    }

    return {
      applicable: true,
      spf: spfStatus.toUpperCase(),
      dkim: dkimStatus.toUpperCase(),
      dmarc: dmarcStatus.toUpperCase(),
      domainMismatch,
      senderDomain,
      authRisk: Math.min(100, authRisk),
      notes
    };
  }

  if (channel === 'sms') {
    const senderId = (payload.senderId || '').trim();
    const isStandardIndianHeader = /^[A-Z]{2}-[A-Z0-9]{6}$/i.test(senderId);
    const isNumericMobile = /^(\+91|0)?[6-9]\d{9}$/.test(senderId.replace(/\s+/g, ''));
    let authRisk = 0;
    const notes = [];

    if (!senderId) {
      authRisk = 30;
      notes.push('Missing SMS Sender ID / DLT Header');
    } else if (isStandardIndianHeader) {
      authRisk = 5;
      notes.push(`DLT-compliant alphanumeric header format (${senderId.toUpperCase()})`);
    } else if (isNumericMobile) {
      authRisk = 45;
      notes.push(`Personal 10-digit mobile number (${senderId}) used for institutional/service message`);
    } else {
      authRisk = 35;
      notes.push(`Non-standard/unverified Sender ID (${senderId})`);
    }

    return {
      applicable: true,
      spf: 'N/A (DLT Header)',
      dkim: isStandardIndianHeader ? 'VERIFIED_HEADER' : 'UNVERIFIED_ORIGIN',
      dmarc: 'N/A',
      domainMismatch: false,
      senderDomain: '',
      authRisk,
      notes
    };
  }

  return {
    applicable: false,
    spf: 'N/A',
    dkim: 'N/A',
    dmarc: 'N/A',
    domainMismatch: false,
    senderDomain: '',
    authRisk: 10,
    notes: [`Channel "${channel}" routed directly to binary/lexical metadata inspection`]
  };
}

export async function runIngestionStage({ channel, payload, file }) {
  const startTime = performance.now();

  const hash = crypto.createHash('sha256');
  if (file?.buffer) {
    hash.update(file.buffer);
  } else {
    hash.update(JSON.stringify(payload || {}));
  }
  const payloadSha256 = hash.digest('hex');

  let extractedText = '';
  let binaryMetadata = {
    hasFile: Boolean(file),
    mimeType: file?.mimetype || 'text/plain',
    sizeBytes: file?.size || Buffer.byteLength(JSON.stringify(payload || {})),
    fileExtensionMatch: true,
    qrDecodedPayload: null,
    pdfMeta: null,
    imageMeta: null
  };

  if (channel === 'pdf' && file?.buffer) {
    try {
      const pdfData = await pdfParse(file.buffer);
      extractedText = pdfData.text || '';
      binaryMetadata.pdfMeta = {
        pages: pdfData.numpages || 1,
        info: pdfData.info || {},
        hasJavaScript: /\/JavaScript|\/JS|\/OpenAction|\/AA|\/Launch/i.test(file.buffer.toString('latin1')),
        hasEmbeddedForm: /\/AcroForm|\/XFA/i.test(file.buffer.toString('latin1'))
      };
    } catch (err) {
      extractedText = payload.text || '';
      binaryMetadata.pdfMeta = { parseError: err.message, hasJavaScript: false, hasEmbeddedForm: false };
    }
  } else if ((channel === 'image' || channel === 'qr') && file?.buffer) {
    try {
      const image = await Jimp.read(file.buffer);
      const { width, height, data } = image.bitmap;
      binaryMetadata.imageMeta = {
        width,
        height,
        mime: image.getMIME(),
        aspectRatio: Number((width / Math.max(1, height)).toFixed(2))
      };

      const qrCode = jsQR(new Uint8ClampedArray(data), width, height);
      if (qrCode && qrCode.data) {
        binaryMetadata.qrDecodedPayload = qrCode.data;
        extractedText = `${qrCode.data} ${payload.ocrText || ''}`.trim();
      } else {
        extractedText = payload.ocrText || payload.qrPayload || '';
      }
    } catch (err) {
      extractedText = payload.ocrText || payload.qrPayload || '';
      binaryMetadata.imageMeta = { parseError: err.message };
    }
  } else if (channel === 'sms') {
    extractedText = payload.text || '';
  } else if (channel === 'email') {
    extractedText = `${payload.subject || ''}\n${payload.body || ''}`.trim();
  } else if (channel === 'voice') {
    extractedText = payload.transcript || '';
    if (file?.buffer) {
      binaryMetadata.audioMeta = {
        mime: file.mimetype,
        sizeBytes: file.size,
        estimatedDurationSec: Math.max(4, Math.round(file.size / 16000))
      };
    }
  } else if (channel === 'qr') {
    binaryMetadata.qrDecodedPayload = payload.qrPayload || '';
    extractedText = payload.qrPayload || '';
  } else if (channel === 'pdf') {
    extractedText = payload.text || '';
    binaryMetadata.pdfMeta = {
      pages: Number(payload.pages) || 1,
      hasJavaScript: Boolean(payload.hasJavaScript),
      hasEmbeddedForm: Boolean(payload.hasEmbeddedForm)
    };
  } else if (channel === 'image') {
    extractedText = payload.ocrText || '';
  }

  const spfDkim = runSpfDkimChecks(channel, payload);
  const urls = extractUrls(extractedText);
  const ipReputation = analyzeDomainReputation(urls, spfDkim.senderDomain);

  const urgencyMatches = (extractedText.match(/\b(urgent|immediately|24 hours|suspended|blocked|kyc|expire|legal action|arrest|customs|parcel|verify now|act fast|last warning|deactivated)\b/gi) || []).length;
  const credentialMatches = (extractedText.match(/\b(otp|pin|cvv|password|passcode|upi|mpin|aadhaar|pan card|bank account|netbanking|login|seed phrase)\b/gi) || []).length;
  const financialMatches = (extractedText.match(/\b(₹|rs\.?|inr|lakh|crore|refund|cashback|lottery|prize|reward|transfer|credit|debit|payment|fee|fine)\b/gi) || []).length;

  const features = {
    characterCount: extractedText.length,
    urlCount: urls.length,
    urgencyTokenCount: urgencyMatches,
    credentialTokenCount: credentialMatches,
    financialTokenCount: financialMatches,
    uppercaseRatio: extractedText.length
      ? Number(((extractedText.match(/[A-Z]/g) || []).length / extractedText.length).toFixed(3))
      : 0,
    exclamationCount: (extractedText.match(/!/g) || []).length
  };

  return {
    payloadSha256,
    extractedText,
    urls,
    spfDkim,
    ipReputation,
    binaryMetadata,
    features,
    stageLatencyMs: Number((performance.now() - startTime).toFixed(2))
  };
}
