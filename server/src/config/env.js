import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Ephemeral random dev secret per process if JWT_SECRET is omitted outside production,
// avoiding a predictable hardcoded secret while failing fast in production.
let resolvedJwtSecret = process.env.JWT_SECRET?.trim();
if (!resolvedJwtSecret) {
  if (isProduction) {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  resolvedJwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[SECURITY] JWT_SECRET is not set; generated an ephemeral development secret for this process.');
}

const rawCorsOrigins = process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173';
const corsOrigins = rawCorsOrigins
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/careerpilot',
  jwtSecret: resolvedJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  corsOrigins,
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash',
  isGeminiConfigured() {
    return Boolean(this.geminiApiKey && this.geminiApiKey !== 'YOUR_GEMINI_API_KEY');
  },
};
