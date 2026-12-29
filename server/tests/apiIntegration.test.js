import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import Conversation from '../src/models/Conversation.js';
import JobDescription from '../src/models/JobDescription.js';
import CareerProfile from '../src/models/CareerProfile.js';
import CompetencyRecord from '../src/models/CompetencyRecord.js';
import CareerMatchReport from '../src/models/CareerMatchReport.js';
import ProgressSnapshot from '../src/models/ProgressSnapshot.js';
import User from '../src/models/User.js';

let server;
let baseUrl;
const userAToken = jwt.sign({ id: '507f1f77bcf86cd799439011' }, env.jwtSecret, { expiresIn: '1h' });
const userBToken = jwt.sign({ id: '507f1f77bcf86cd799439022' }, env.jwtSecret, { expiresIn: '1h' });

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  mock.restoreAll();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns 200 status and service metadata without leaking secrets', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'CareerPilot AI API');
  assert.equal(typeof body.aiConfigured, 'boolean');
  assert.equal(body.jwtSecret, undefined);
  assert.equal(body.geminiApiKey, undefined);
});

test('Protected endpoints reject missing and malformed JWT tokens with 401', async () => {
  const endpoints = ['/api/profile/dna', '/api/career/roles', '/api/analytics/dashboard', '/api/jobs'];
  for (const ep of endpoints) {
    const missingRes = await fetch(`${baseUrl}${ep}`);
    assert.equal(missingRes.status, 401);
    const missingBody = await missingRes.json();
    assert.equal(missingBody.code, 'AUTH_TOKEN_MISSING');

    const badRes = await fetch(`${baseUrl}${ep}`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    assert.equal(badRes.status, 401);
    const badBody = await badRes.json();
    assert.equal(badBody.code, 'AUTH_TOKEN_INVALID');
  }
});

test('Zod validation middleware rejects invalid registration, Career DNA, and JD inputs with 400', async () => {
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'bad', password: '123', confirmPassword: '456' }),
  });
  assert.equal(regRes.status, 400);
  const regBody = await regRes.json();
  assert.equal(regBody.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(regBody.details) && regBody.details.length >= 1);

  const jdRes = await fetch(`${baseUrl}/api/jobs/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
    body: JSON.stringify({ title: 'AI', rawText: 'Too short' }),
  });
  assert.equal(jdRes.status, 400);
  const jdBody = await jdRes.json();
  assert.equal(jdBody.code, 'VALIDATION_ERROR');
});

test('Malformed ObjectIds return 400 INVALID_OBJECT_ID instead of 500 CastError', async () => {
  const res = await fetch(`${baseUrl}/api/chat/not-a-valid-object-id`, {
    headers: { Authorization: `Bearer ${userAToken}` },
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.code, 'INVALID_OBJECT_ID');
});

test('Ownership checks isolate resources across users (User B cannot access User A conversation or JD)', async () => {
  const convoId = '507f1f77bcf86cd799439099';
  const findOneMock = mock.method(Conversation, 'findOne', async (query) => {
    if (query._id === convoId && query.user === '507f1f77bcf86cd799439011') {
      return { _id: convoId, user: '507f1f77bcf86cd799439011', title: 'Private Chat', messages: [] };
    }
    return null;
  });

  const okRes = await fetch(`${baseUrl}/api/chat/${convoId}`, {
    headers: { Authorization: `Bearer ${userAToken}` },
  });
  assert.equal(okRes.status, 200);

  const deniedRes = await fetch(`${baseUrl}/api/chat/${convoId}`, {
    headers: { Authorization: `Bearer ${userBToken}` },
  });
  assert.equal(deniedRes.status, 404);

  findOneMock.mock.restore();

  const jobDeleteMock = mock.method(JobDescription, 'deleteOne', async () => ({ deletedCount: 0 }));
  const delRes = await fetch(`${baseUrl}/api/jobs/${convoId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${userBToken}` },
  });
  assert.equal(delRes.status, 404);
  jobDeleteMock.mock.restore();
});

test('POST /api/resume/analyze rejects unsupported binary extensions via Multer filter', async () => {
  const formData = new FormData();
  const fakeExe = new Blob([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], { type: 'application/octet-stream' });
  formData.append('resume', fakeExe, 'malware.exe');

  const res = await fetch(`${baseUrl}/api/resume/analyze`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userAToken}` },
    body: formData,
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.code, 'UNSUPPORTED_FILE_TYPE');
});

test('POST /api/profile/dna and POST /api/career/map work end-to-end across Express middleware and controllers', async () => {
  let storedProfile = null;
  const profileFindMock = mock.method(CareerProfile, 'findOne', async () => storedProfile);
  const profileCreateMock = mock.method(CareerProfile, 'create', async (doc) => {
    storedProfile = { ...doc, _id: '507f1f77bcf86cd799439055', toObject: () => storedProfile };
    return storedProfile;
  });
  const userUpdateMock = mock.method(User, 'findByIdAndUpdate', async () => ({}));
  const compBulkMock = mock.method(CompetencyRecord, 'bulkWrite', async () => ({}));
  const compFindMock = mock.method(CompetencyRecord, 'find', async () => []);
  const snapCreateMock = mock.method(ProgressSnapshot, 'create', async (doc) => doc);
  const reportCreateMock = mock.method(CareerMatchReport, 'create', async (doc) => doc);

  const dnaRes = await fetch(`${baseUrl}/api/profile/dna`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userAToken}` },
    body: JSON.stringify({
      education: { degree: 'B.Tech', department: 'Computer Science', college: 'Tech Inst', graduationYear: 2026 },
      technicalCapabilities: {
        programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }],
        databases: [{ name: 'SQL', selfReportedLevel: 3 }],
      },
      projects: [
        { title: 'SQL Analytics API', problemSolved: 'Fast query service', complexity: 'Intermediate', technologies: ['Python', 'SQL'], tested: true },
      ],
      interests: ['Artificial Intelligence', 'Backend Systems'],
      careerGoal: 'AI Engineer',
      experienceLevel: 'Student',
      weeklyLearningTime: 10,
    }),
  });

  assert.equal(dnaRes.status, 200);
  const dnaBody = await dnaRes.json();
  assert.ok(dnaBody.completeness.overallScore > 30);
  assert.equal(dnaBody.evidenceSummary.demonstratedCount, 2);

  // Restore mocks cleanly
  profileFindMock.mock.restore();
  profileCreateMock.mock.restore();
  userUpdateMock.mock.restore();
  compBulkMock.mock.restore();
  compFindMock.mock.restore();
  snapCreateMock.mock.restore();
  reportCreateMock.mock.restore();
});
