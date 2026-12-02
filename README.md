# TrueShield Intelligence — Real-Time Multi-Modal Threat Detection Pipeline

Privacy-first cybersecurity detection platform processing SMS, Voice Calls, Emails, PDFs, Images, and QR Codes ephemerally in memory. Zero raw user payloads are persisted to disk; only SHA-256 hashes, structural feature vectors, anonymized telemetry, and federated model weights are stored.

## Local Setup & Run Instructions

### 1. Start the Backend API (Node.js + Express)
```bash
cd backend
npm install
cp ../.env.example .env
npm run dev
```
Backend runs on `http://localhost:4000`.

### 2. Start the Frontend Command Center (React + Vite + Tailwind)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.
