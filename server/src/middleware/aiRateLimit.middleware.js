import rateLimit from 'express-rate-limit';

export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 45,
  keyGenerator: (req) => req.user?.id || req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'AI mentor/interview request limit reached. Please wait a few minutes before sending more requests.',
    code: 'AI_RATE_LIMITED',
  },
});
