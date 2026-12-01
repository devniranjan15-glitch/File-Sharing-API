
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';

import { fileURLToPath } from 'node:url';

import authRoutes from './routes/auth.js';
import fileRoutes from './routes/files.js';
import shareRoutes from './routes/shares.js';

import { notFound, errorHandler } from './middleware/errors.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: 'draft-7',
    legacyHeaders: false
  })
);

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'File Sharing API',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/shares', shareRoutes);

// Swagger documentation
const openapiPath = fileURLToPath(
  new URL('./docs/openapi.yaml', import.meta.url)
);

const openapiDocument = YAML.load(openapiPath);

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

app.use(notFound);
app.use(errorHandler);

export default app;
