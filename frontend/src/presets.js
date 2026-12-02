export const CHANNEL_PRESETS = {
  sms: {
    scam: {
      senderId: '+919820441920',
      text: 'URGENT: Dear SBI Customer, your YONO NetBanking & PAN KYC will be BLOCKED tonight! Click http://sbi-kyc-update.xyz/verify and enter OTP immediately to avoid suspension.'
    },
    safe: {
      senderId: 'AD-HDFCBK',
      text: 'HDFC Bank: Rs. 2,450.00 debited from A/c **4821 on 01-12-26 via UPI Ref 633519082311. Not you? Call 18002586161.'
    }
  },
  voice: {
    scam: {
      callerClaim: 'CBI & TRAI Enforcement Officer',
      speechRateWpm: 192,
      backgroundNoise: 'call_center_chatter',
      syntheticVoiceScore: 76,
      transcript: 'This is urgent notice from TRAI and CBI. A parcel with illegal drugs was seized under your Aadhaar number. Stay on Skype video call for digital arrest verification and transfer Rs. 1,50,000 security deposit via UPI right now or police will arrest you in 24 hours!'
    },
    safe: {
      callerClaim: 'Apollo Diagnostics Appointment Desk',
      speechRateWpm: 132,
      backgroundNoise: 'clean',
      syntheticVoiceScore: 8,
      transcript: 'Good evening, calling from Apollo Diagnostics Nuzividu to confirm your fasting blood test scheduled tomorrow at 8:30 AM. Please carry your booking ID. Thank you.'
    }
  },
  email: {
    scam: {
      sender: 'security-alert@incometax-efiling-refund.top',
      replyTo: 'claims-desk@gmail.com',
      spfStatus: 'fail',
      dkimStatus: 'fail',
      dmarcStatus: 'fail',
      subject: 'FINAL WARNING: Income Tax Refund of Rs. 48,920 Pending Verification',
      body: 'Dear Taxpayer, Your AY 2026-27 tax refund is on hold due to bank account mismatch. Verify your netbanking password and Aadhaar OTP within 24 hours at http://198.51.100.42/tax-refund or face legal penalty.'
    },
    safe: {
      sender: 'no-reply@irctc.co.in',
      replyTo: 'no-reply@irctc.co.in',
      spfStatus: 'pass',
      dkimStatus: 'pass',
      dmarcStatus: 'pass',
      subject: 'Electronic Reservation Slip (ERS) - PNR 4829104721',
      body: 'Dear Passenger, Your ticket on Train 12727 Godavari Express from Vijayawada Jn to Secunderabad Jn is confirmed. Coach B2, Berth 34. Have a pleasant journey.'
    }
  },
  pdf: {
    scam: {
      pages: 2,
      hasJavaScript: true,
      hasEmbeddedForm: true,
      text: 'CUSTOMS DUTY CLEARANCE INVOICE #9921. Your international courier is detained. Download embedded AcroForm and submit CVV, MPIN and UPI approval at https://bit.ly/customs-pay-now immediately.'
    },
    safe: {
      pages: 4,
      hasJavaScript: false,
      hasEmbeddedForm: false,
      text: 'Monthly Consolidated Mutual Fund Account Statement - Folio 91028471. Units allotted: 142.850 NAV Rs. 68.42. Distributed by CAMS Registrar.'
    }
  },
  image: {
    scam: {
      spoofedLogoDetected: true,
      exifStripped: true,
      ocrText: 'CONGRATULATIONS! PhonePe Diwali Cashback Rs. 9,999 Won! Scratch & enter your 6-digit UPI MPIN at http://phonepe-reward.icu/claim to receive money in bank!'
    },
    safe: {
      spoofedLogoDetected: false,
      exifStripped: false,
      ocrText: 'Nuzividu Mango Growers Cooperative - Annual Farmers Workshop on 12 Dec 2026 at Town Hall Auditorium. Entry Free.'
    }
  },
  qr: {
    scam: {
      qrPayload: 'upi://pay?pa=merchant.refund99@okicici&pn=RBI_KYC_Refund&am=14999.00&cu=INR&tn=Scan_To_Receive_Cashback'
    },
    safe: {
      qrPayload: 'https://www.onlinesbi.sbi/personal/faq.html'
    }
  }
};
