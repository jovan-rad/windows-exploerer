import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';

import alfrescoRouter from './routes/alfresco.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'DMS Backend API',
    version: '1.0.0'
  });
});

app.use('/alfresco/api/-default-/public/alfresco/versions/1', alfrescoRouter);

app.get('/', (req, res) => {
  res.json({
    message: 'DMS Backend API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      files: '/api/files',
      folders: '/api/folders'
    }
  });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: {
      statusCode: 500,
      message: 'Internal server error',
      timestamp: new Date().toISOString()
    }
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    error: {
      statusCode: 404,
      message: 'Route not found',
      path: req.originalUrl,
      timestamp: new Date().toISOString()
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 DMS Backend API running on port ${PORT}`);
  console.log(`📁 Health check: http://localhost:${PORT}/health`);
  console.log(`📋 API Base: http://localhost:${PORT}/api`);
  console.log(`🌐 CORS enabled for: http://localhost:3000`);
});
