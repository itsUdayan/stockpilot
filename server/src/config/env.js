import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';

const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5001,
  useEmbeddedDb: process.env.USE_EMBEDDED_DB === 'true',
  mongoUri: process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/stockpilot',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5174',
};

export default env;
