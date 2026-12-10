import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
  nodeEnv,
  isTest: nodeEnv === 'test',
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5001,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/testdeck',
  jwtSecret: process.env.JWT_SECRET || (nodeEnv === 'production' ? '' : 'dev-only-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  demoUserPassword: process.env.DEMO_USER_PASSWORD || '',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

if (env.isProduction && !env.jwtSecret) {
  throw new Error('JWT_SECRET must be set in production');
}
