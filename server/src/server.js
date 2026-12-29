import app from './app.js';
import mongoose from 'mongoose';
import { env } from './config/env.js';

mongoose.connect(env.mongoUri)
  .then(() => {
    console.log('MongoDB connected successfully.');
    app.listen(env.port, () => {
      console.log(`Server is running on port ${env.port} (${env.nodeEnv})`);
    });
  })
  .catch((err) => {
    console.error('Database connection failed:', err);
    process.exit(1);
  });
