import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load monorepo-root .env first, then apps/api/.env.local for host dev (localhost DB).
// In Docker, Compose sets DATABASE_URL — do not override with .env.local.
const databaseUrlFromRuntime = !!process.env.DATABASE_URL;
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({
  path: path.resolve(__dirname, '../.env.local'),
  override: !databaseUrlFromRuntime,
});

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRouter from './routes/auth.js';
import dashboardsRouter from './routes/dashboards.js';
import modelsRouter from './routes/models.js';
import tagsRouter from './routes/tags.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = parseInt(process.env.API_PORT || '3001', 10);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || 'http://localhost:3000',
    credentials: true,
  })
);

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/dashboards', dashboardsRouter);
app.use('/api/v1/models', modelsRouter);
app.use('/api/v1/tags', tagsRouter);

app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[API] Server running on http://0.0.0.0:${PORT}`);
  console.log(`[API] Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
