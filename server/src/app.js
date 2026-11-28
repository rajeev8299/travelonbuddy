import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { initDatabase, dbPath } from './db.js';
import { authRouter } from './routes/auth.js';
import { buddiesRouter } from './routes/buddies.js';
import { analyticsRouter } from './routes/analytics.js';

// Initialize SQLite database schema
initDatabase();

export const app = express();

// Security and utility middleware
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: 'SQLite (WAL mode)',
    databasePath: dbPath,
  });
});

// Mount modular API routers
app.use('/api/auth', authRouter);
app.use('/api/buddies', buddiesRouter);
app.use('/api/analytics', analyticsRouter);

// Global 404 handler for unmatched backend API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, error: 'API endpoint not found' });
});

// Centralized error handler (no stack trace exposure in production)
app.use((err, req, res, next) => {
  console.error('Unhandled server exception:', err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});
