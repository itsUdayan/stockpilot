import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import env from './config/env.js';
import errorHandler from './middleware/errorHandler.js';
import notFound from './middleware/notFound.js';
import routes from './routes/index.js';

const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json({ limit: '100kb' }));
  if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      data: { status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' },
    });
  });

  app.use('/api', routes);
  app.use('/api', notFound);

  // In production the API also serves the built React app.
  if (env.isProduction && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('/{*splat}', (req, res) => res.sendFile('index.html', { root: clientDist }));
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
