import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';

import authRoutes from './routes/auth.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import profileRoutes from './routes/profile.routes.js';
import chatRoutes from './routes/chat.routes.js';
import careerRoutes from './routes/career.routes.js';
import competencyRoutes from './routes/competency.routes.js';
import jobRoutes from './routes/job.routes.js';
import roadmapRoutes from './routes/roadmap.routes.js';
import resumeRoutes from './routes/resume.routes.js';
import interviewRoutes from './routes/interview.routes.js';

const app = express();

// Security configurations
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || env.corsOrigins.includes(origin)) {
      return callback(null, true);
    }
    if (!env.isProduction) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS policy'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Rate limiter for API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.', code: 'RATE_LIMITED' },
});

app.use('/api', apiLimiter);

// Health & readiness probe
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'CareerPilot AI API',
    environment: env.nodeEnv,
    aiConfigured: env.isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

// Bind Route layers
app.use('/api/auth', authRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/competencies', competencyRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/interview', interviewRoutes);

// Root test endpoint
app.get('/', (req, res) => {
  res.json({ message: 'CareerPilot AI Server Running Successfully.' });
});

// Centralized error handler
app.use((err, req, res, _next) => {
  const statusCode = err.statusCode || (err.name === 'CastError' ? 400 : err.name === 'ValidationError' ? 400 : 500);
  const code = err.code || (err.name === 'CastError' ? 'INVALID_ID' : err.name === 'ValidationError' ? 'MONGOOSE_VALIDATION_ERROR' : 'INTERNAL_ERROR');

  if (!env.isProduction || statusCode >= 500) {
    console.error(`[ERROR ${statusCode}] ${code}:`, err.message);
  }

  res.status(statusCode).json({
    message: statusCode >= 500 && env.isProduction ? 'Something went wrong. Please try again.' : err.message,
    code,
    ...(err.details ? { details: err.details } : {}),
  });
});

export default app;
