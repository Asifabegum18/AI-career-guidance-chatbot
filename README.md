# CareerPilot AI — Evidence-Based AI Career Intelligence Platform

CareerPilot AI helps students, freshers, and early-career professionals evaluate their real readiness, map deterministic career fits across 12 technology roles, verify competencies through practical assessments, compare profiles against real job descriptions, and execute prerequisite-aware learning roadmaps.

---

## Core Capabilities

- **Career DNA Engine**: Structured 5-pillar profile covering academic background, 8 technical capability domains, verifiable project/GitHub/internship evidence, career constraints, and work-style preferences—explicitly separating self-reported skills from demonstrated proficiency and surfacing targeted follow-up questions.
- **Deterministic Career Mapping Engine**: 12-role competency database (`AI Engineer`, `Applied AI Engineer`, `Machine Learning Engineer`, `Data Scientist`, `Data Analyst`, `Data Engineer`, `Software Engineer`, `Backend Developer`, `Full Stack Developer`, `Cloud Engineer`, `MLOps Engineer`, `Business Intelligence Analyst`) with configurable 4-pillar scoring (**Interest Fit**, **Technical Competency Fit**, **Evidence Strength**, **Entry-Level Readiness**), side-by-side role comparison, progression maps, and a **What-If Career Simulator**.
- **Competency & Skill-Gap Intelligence**: 0–5 proficiency ledger, prerequisite-ordered skill-gap matrix, interactive **Quiz**, **Conceptual**, and sandboxed **Coding** assessments, plus artifact-based evidence verification.
- **Job Market Intelligence**: Extracts required vs. preferred skills, experience, education, location, and work mode from pasted JDs or configured live job APIs (Adzuna / JSearch), preserving source provenance and freshness without inventing vacancies.
- **Adaptive Roadmaps & Project Intelligence**: Prerequisite-aware phase generation, learning-hour logging, mastery-proof tracking, dynamic plan adaptation, 12-attribute gap-closing project blueprints, and an 8-dimension **Project Evidence Evaluator**.
- **Resume & Portfolio Intelligence**: Genuine PDF (`pdf-parse`) and DOCX (`mammoth`) text extraction with magic-byte validation, target-role & JD keyword alignment, unsupported-claim detection, portfolio completeness checks, and explicitly labeled internal heuristic scoring.
- **Context-Aware AI Mentor & Mock Interviews**: Authorized context injection across all user intelligence records, prompt versioning (`v2.0`), prompt-injection isolation, Zod output validation, per-user AI rate limiting, deterministic interview score rollups, and honest offline context fallbacks when `GEMINI_API_KEY` is absent.
- **Career Readiness Analytics Dashboard**: Real-data Career Readiness Index, separated Interest/Skill/Readiness indicators, historical SVG trend tracking, and deterministic recommended next actions.

---

## Architecture & Tech Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, Lucide React, Vitest + React Testing Library.
- **Backend**: Node.js 22 (ESM), Express 4, MongoDB + Mongoose 8, Zod 4, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `multer`, `pdf-parse`, `mammoth`, `@google/generative-ai`.
- **API Reference**: See [server/docs/API.md](server/docs/API.md).

---

## Local Setup & Installation

### Prerequisites
- **Node.js**: v18+ (tested on v22.17.0)
- **MongoDB**: Local MongoDB (`mongodb://127.0.0.1:27017/careerpilot`) or MongoDB Atlas URI.

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
```
Edit `server/.env` (required in production: `JWT_SECRET`, `MONGO_URI`, `CORS_ORIGINS`; optional: `GEMINI_API_KEY`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `JSEARCH_API_KEY`).

Start the API server:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Testing & Quality Checks

### Backend (`server/`)
```bash
npm test
```
Runs unit, persona scenario, PDF extraction, AI schema/security, and HTTP API integration/ownership tests using `node --test`.

### Frontend (`client/`)
```bash
npm run lint
npm test
npm run build
```

---

## Security & Integrity Guarantees
- Fails fast in production if `JWT_SECRET` is missing; restricts CORS via `CORS_ORIGINS`.
- Enforces file-extension and magic-byte validation on resume uploads (`5MB` max).
- Isolates untrusted user inputs inside `<untrusted_user_input>` prompt boundaries and validates structured AI outputs via Zod.
- Never fabricates hiring probabilities, vacancies, salary statistics, or resume metrics.
