import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeResumeContent,
  extractTextFromUploadedFile,
} from '../src/services/resumeIntelligence.service.js';

/**
 * Generates a minimal valid single-page PDF 1.4 buffer containing selectable text.
 */
const buildMinimalPdfBuffer = (text) => {
  const safeText = text.replace(/[()\\]/g, '');
  const stream = `BT\n/F1 12 Tf\n72 720 Td\n(${safeText}) Tj\nET\n`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
};

test('extractTextFromUploadedFile genuinely parses valid PDF text and rejects spoofed binaries', async () => {
  const pdfBuf = buildMinimalPdfBuffer('Jane Doe Education B.Tech Computer Science Skills Python SQL FastAPI Docker Projects Built REST API');
  const extracted = await extractTextFromUploadedFile({
    originalname: 'resume.pdf',
    mimetype: 'application/pdf',
    buffer: pdfBuf,
  });

  assert.equal(extracted.extractionMethod, 'pdf-parse');
  assert.ok(extracted.text.includes('Python'));
  assert.ok(extracted.text.includes('FastAPI'));

  await assert.rejects(
    () => extractTextFromUploadedFile({
      originalname: 'fake.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('MZ_NOT_A_REAL_PDF_BINARY_PAYLOAD'),
    }),
    (err) => err.code === 'INVALID_PDF'
  );

  await assert.rejects(
    () => extractTextFromUploadedFile({
      originalname: 'fake.docx',
      mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('NOT_A_ZIP_DOCX'),
    }),
    (err) => err.code === 'INVALID_DOCX'
  );
});

test('analyzeResumeContent evaluates role/JD keywords, weak bullets, unsupported claims, and labels heuristic rubric', () => {
  const resumeText = `
    Alex Candidate
    alex@example.com | https://github.com/alexcandidate
    Summary: Expert in Python, Docker, Kubernetes
    Education:
    B.Tech in Computer Science, State University (2025)
    Experience:
    - Responsible for writing backend code and helping team with database tasks
    Projects:
    - Built a REST API with Python and SQL serving 500 requests/sec with automated pytest tests
  `;

  const result = analyzeResumeContent({
    resumeText,
    targetRoleSlug: 'ai-engineer',
    jobDescription: {
      extracted: { requiredSkills: ['Python', 'SQL', 'REST APIs', 'Large Language Models'] },
    },
  });

  assert.equal(result.scoreType, 'INTERNAL_HEURISTIC_RUBRIC');
  assert.ok(result.scoringDisclaimer.includes('NOT proprietary'));
  assert.ok(result.keywordAnalysis.matchedKeywords.includes('Python'));
  assert.ok(result.keywordAnalysis.missingKeywords.includes('Large Language Models'));
  assert.ok(result.recommendations.weakBulletPoints.some((b) => b.includes('passive phrasing')));
  assert.ok(result.unsupportedClaims.some((c) => c.claim.includes('superlative') || c.claim.includes('Kubernetes')));
  assert.ok(result.portfolioCompleteness.score >= 75);
});
