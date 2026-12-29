import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
});

// Interceptor to inject JWT token automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
  getMe: () => API.get('/auth/me'),
  saveProfile: (data) => API.post('/auth/profile', data),
};

export const analyticsAPI = {
  getDashboard: () => API.get('/analytics/dashboard'),
  recordSnapshot: () => API.post('/analytics/snapshot'),
};

export const profileAPI = {
  getDna: () => API.get('/profile/dna'),
  saveDna: (data) => API.put('/profile/dna', data),
  patchDna: (data) => API.patch('/profile/dna', data),
};

export const chatAPI = {
  getConversations: () => API.get('/chat'),
  getConversation: (id) => API.get(`/chat/${id}`),
  sendMessage: (message, conversationId) => API.post('/chat', { message, conversationId }),
  regenerate: (id) => API.post(`/chat/${id}/regenerate`),
  renameConversation: (id, title) => API.patch(`/chat/${id}`, { title }),
  deleteConversation: (id) => API.delete(`/chat/${id}`),
};

export const careerAPI = {
  getRoles: () => API.get('/career/roles'),
  runMapping: (weights) => API.post('/career/map', weights ? { weights } : {}),
  getLatestReport: () => API.get('/career/report/latest'),
  compareRoles: (roleSlugs) => API.post('/career/compare', { roleSlugs }),
  simulateWhatIf: (data) => API.post('/career/simulate', data),
  analyzeSkillGap: () => API.post('/career/analyze'),
  recommendCareers: () => API.post('/career/recommend'),
};

export const competencyAPI = {
  getMatrix: (roleSlug) => API.get('/competencies/matrix', { params: roleSlug ? { roleSlug } : {} }),
  selfAssess: (data) => API.post('/competencies/self-assess', data),
  startAssessment: (data) => API.post('/competencies/assessment/start', data),
  submitAssessment: (data) => API.post('/competencies/assessment/submit', data),
  startPersistentAssessment: (data) => API.post('/competencies/assessments/start', data),
  getActiveAttempts: () => API.get('/competencies/assessments/active'),
  getAttempt: (attemptId) => API.get(`/competencies/assessments/attempts/${attemptId}`),
  saveAttemptProgress: (attemptId, data) => API.patch(`/competencies/assessments/attempts/${attemptId}/progress`, data),
  runSampleTests: (attemptId, data) => API.post(`/competencies/assessments/attempts/${attemptId}/run-code`, data),
  submitAttempt: (attemptId, data) => API.post(`/competencies/assessments/attempts/${attemptId}/submit`, data),
  getHistory: (params) => API.get('/competencies/assessments/history', { params }),
  getResult: (resultId) => API.get(`/competencies/assessments/results/${resultId}`),
  getEvidence: (params) => API.get('/competencies/evidence', { params }),
  submitEvidence: (data) => API.post('/competencies/evidence', data),
  getLearningSyllabus: (skillId, roleSlug) => API.get(`/competencies/learn/${encodeURIComponent(skillId)}/syllabus`, { params: roleSlug ? { roleSlug } : {} }),
  getLearningTopicLesson: (skillId, topicSlug, level = 'Beginner', roleSlug = '') => API.get(`/competencies/learn/${encodeURIComponent(skillId)}/topics/${encodeURIComponent(topicSlug)}`, { params: { level, ...(roleSlug ? { roleSlug } : {}) } }),
  saveLearningProgress: (skillId, topicSlug, data) => API.post(`/competencies/learn/${encodeURIComponent(skillId)}/topics/${encodeURIComponent(topicSlug)}/progress`, data),
  submitKnowledgeCheck: (skillId, topicSlug, data) => API.post(`/competencies/learn/${encodeURIComponent(skillId)}/topics/${encodeURIComponent(topicSlug)}/knowledge-check`, data),
};

export const jobAPI = {
  getStatusAndSaved: () => API.get('/jobs'),
  searchLive: (data) => API.post('/jobs/search', data),
  analyzeJob: (data) => API.post('/jobs/analyze', data),
  reevaluate: (id) => API.post(`/jobs/${id}/reevaluate`),
  deleteJob: (id) => API.delete(`/jobs/${id}`),
};

export const roadmapAPI = {
  generateRoadmap: (data) => API.post('/roadmap/generate', data),
  getRoadmaps: () => API.get('/roadmap'),
  updateProgress: (data) => API.put('/roadmap/progress', data),
  adaptRoadmap: (id) => API.post(`/roadmap/${id}/adapt`),
  getProjects: (targetCareer) => API.get('/roadmap/projects', { params: targetCareer ? { targetCareer } : {} }),
  evaluateProject: (data) => API.post('/roadmap/projects/evaluate', data),
};

export const resumeAPI = {
  getHistory: () => API.get('/resume'),
  deleteAnalysis: (id) => API.delete(`/resume/${id}`),
  analyzeResume: (payload) => {
    if (payload instanceof FormData) {
      return API.post('/resume/analyze', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return API.post('/resume/analyze', payload);
  },
};

export const interviewAPI = {
  getSessions: () => API.get('/interview'),
  startInterview: (data) => API.post('/interview/start', data),
  submitAnswer: (data) => API.post('/interview/answer', data),
  getReport: (id) => API.get(`/interview/${id}/report`),
};
