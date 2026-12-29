import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCareerDnaInput } from '../src/services/careerDna.service.js';
import {
  computeFreshnessLabel,
  computeJdSkillFrequencies,
  computeJobCompatibility,
  extractJobRequirements,
} from '../src/services/jobMarket.service.js';
import { getJobProviderStatus } from '../src/services/jobMarketProvider.service.js';

test('extractJobRequirements separates required vs preferred skills and extracts metadata', () => {
  const jdText = `
    Junior AI Engineer (Hybrid)
    Location: Bengaluru
    Responsibilities:
    - Build REST APIs with FastAPI and Python
    - Implement RAG evaluation pipelines
    Required Qualifications:
    - 1-2 years experience in Python, SQL, and Docker
    - Bachelor's degree in Computer Science
    Preferred / Nice to Have:
    - Experience with Kubernetes and PyTorch
  `;

  const extracted = extractJobRequirements(jdText, { title: 'Junior AI Engineer' });
  assert.ok(extracted.requiredSkills.includes('Python'));
  assert.ok(extracted.requiredSkills.includes('SQL'));
  assert.ok(extracted.requiredSkills.includes('Docker'));
  assert.ok(extracted.preferredSkills.includes('Kubernetes'));
  assert.ok(extracted.preferredSkills.includes('PyTorch'));
  assert.equal(extracted.experienceRequirement.minYears, 1);
  assert.equal(extracted.experienceRequirement.maxYears, 2);
  assert.equal(extracted.workMode, 'Hybrid');
  assert.equal(extracted.jobLevel, 'Junior');
  assert.equal(extracted.location, 'Bengaluru');
});

test('computeJobCompatibility evaluates skill coverage, evidence, experience mismatch, and provenance', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }],
      databases: [{ name: 'SQL', selfReportedLevel: 3 }],
    },
    projects: [
      {
        title: 'SQL Query Service',
        problemSolved: 'Fast analytics API',
        complexity: 'Intermediate',
        technologies: ['Python', 'SQL'],
      },
    ],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const jd = {
    title: 'Junior AI Engineer',
    company: 'Acme AI',
    provenance: { sourceType: 'manual_paste', sourceName: 'Manual User Input', retrievedAt: new Date() },
    extracted: extractJobRequirements(`
      Required:
      - 2+ years of experience
      - Python, SQL, Docker, FastAPI
      Preferred:
      - Kubernetes
    `),
  };

  const report = computeJobCompatibility(jd, dna, [], {
    score: 70,
    recommendations: { missingKeywords: ['Docker', 'Kubernetes'] },
  });

  assert.equal(report.mustHaveCoveragePercent, 50); // Python & SQL matched (backed=1 each), Docker & FastAPI missing
  assert.ok(report.missingMustHaveSkills.includes('Docker'));
  assert.ok(report.missingPreferredSkills.includes('Kubernetes'));
  assert.equal(report.experienceMismatch.hasMismatch, true);
  assert.equal(report.resumeAlignment.hasResumeScan, true);
  assert.ok(report.resumeAlignment.missingFromResume.includes('Docker'));
  assert.equal(report.freshnessLabel, 'User-Supplied JD');
});

test('computeJdSkillFrequencies and freshness labels work accurately', () => {
  const freqs = computeJdSkillFrequencies([
    { extracted: { requiredSkills: ['Python', 'SQL'], preferredSkills: ['Docker'] } },
    { extracted: { requiredSkills: ['Python', 'React'], preferredSkills: [] } },
  ]);
  assert.equal(freqs.python, 1);
  assert.equal(freqs.sql, 0.5);
  assert.equal(freqs.docker, 0.5);

  const fresh = computeFreshnessLabel('live_api', new Date());
  assert.ok(fresh.startsWith('Live API • Fresh'));
});

test('getJobProviderStatus honestly reports unconfigured live APIs without fabricating listings', () => {
  const status = getJobProviderStatus();
  assert.equal(status.manualFallbackSupported, true);
  assert.equal(typeof status.liveApiAvailable, 'boolean');
  assert.equal(status.providers.length, 2);
});
