# CareerPilot AI — REST API Reference

All protected routes require `Authorization: Bearer <token>`.
Errors return structured JSON: `{ "message": "...", "code": "ERROR_CODE", "details": [...] }`.

## Health & Auth
- `GET /api/health` — Public service & AI readiness probe (`{ status, service, environment, aiConfigured, timestamp }`).
- `POST /api/auth/register` — Register user (`{ name, email, password, confirmPassword }`, min 8 char password).
- `POST /api/auth/login` — Authenticate user and receive JWT.
- `GET /api/auth/me` — Get current user and Career DNA profile.
- `POST /api/auth/profile` — Backward-compatible Career DNA upsert.

## Career DNA (`/api/profile`)
- `GET /api/profile/dna` — Fetch Career DNA profile, completeness scores, self-reported vs. demonstrated summary, and targeted follow-up questions.
- `PUT /api/profile/dna` — Save/replace Career DNA profile (recalculates completeness and syncs `CompetencyRecord`).
- `PATCH /api/profile/dna` — Partial update of Career DNA sections.

## Deterministic Career Mapping (`/api/career`)
- `GET /api/career/roles` — List the 12 canonical role competency definitions.
- `POST /api/career/map` — Run deterministic 4-pillar mapping (`{ weights? }`) and save `CareerMatchReport`.
- `GET /api/career/report/latest` — Fetch or compute latest `CareerMatchReport`.
- `POST /api/career/compare` — Compare 2–4 role slugs (`{ roleSlugs }`).
- `POST /api/career/simulate` — What-If Career Simulator (`{ targetRoleSlug, hypotheticalSkills?, weeklyLearningTimeOverride? }`).

## Competency & Skill-Gap Intelligence (`/api/competencies`)
- `GET /api/competencies/matrix?roleSlug=...` — Return 0–5 proficiency framework, prioritized skill-gap matrix, "what to learn first" order, assessments, and evidence.
- `POST /api/competencies/self-assess` — Record unverified self-rating (0–5, confidence `'low'`).
- `POST /api/competencies/assessment/start` — Start `quiz`, `conceptual`, or `coding` assessment (answer keys stripped).
- `POST /api/competencies/assessment/submit` — Grade submission deterministically and update verified `CompetencyRecord`.
- `POST /api/competencies/evidence` — Submit artifact evidence for structured evaluation.

## Job Market Intelligence (`/api/jobs`)
- `GET /api/jobs` — External job API status, saved JDs, and compatibility reports.
- `POST /api/jobs/search` — Search configured live job API (Adzuna or JSearch; returns `connected: false` when unconfigured).
- `POST /api/jobs/analyze` — Extract requirements from pasted or live JD and compute compatibility report.
- `POST /api/jobs/:id/reevaluate` — Re-run compatibility against updated Career DNA/resume.
- `DELETE /api/jobs/:id` — Remove saved JD and linked reports.

## Adaptive Roadmaps & Project Intelligence (`/api/roadmap`)
- `POST /api/roadmap/generate` — Generate prerequisite-ordered roadmap from skill gaps.
- `GET /api/roadmap` — List user roadmaps.
- `PUT /api/roadmap/progress` — Toggle milestone completion, log learning hours, and save mastery proof.
- `POST /api/roadmap/:id/adapt` — Preserve completed milestones and regenerate remaining phases.
- `GET /api/roadmap/projects?targetCareer=...` — Get 12-part project blueprints targeting top gaps.
- `POST /api/roadmap/projects/evaluate` — Evaluate submitted project across 8 engineering dimensions.

## Resume & Portfolio Intelligence (`/api/resume`)
- `GET /api/resume` — List user's resume analysis history.
- `POST /api/resume/analyze` — Parse `.pdf` / `.docx` / `.txt` upload (`multipart/form-data`, `resume`) or pasted JSON `{ text }` and evaluate against target role / JD.
- `DELETE /api/resume/:id` — Delete scan record.

## AI Career Mentor & Mock Interviews (`/api/chat`, `/api/interview`)
- `GET /api/chat` | `GET /api/chat/:id` | `POST /api/chat` | `POST /api/chat/:id/regenerate` | `PATCH /api/chat/:id` | `DELETE /api/chat/:id`
- `GET /api/interview` | `POST /api/interview/start` | `POST /api/interview/answer` | `GET /api/interview/:id/report`

## Readiness Analytics (`/api/analytics`)
- `GET /api/analytics/dashboard` — Aggregated Career Readiness Index, separated Interest/Skill/Readiness scores, gaps, and historical snapshots.
- `POST /api/analytics/snapshot` — Record a manual `ProgressSnapshot`.
