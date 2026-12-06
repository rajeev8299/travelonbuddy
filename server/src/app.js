import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { initDatabase, dbPath } from './db.js';
import { authRouter } from './routes/auth.js';
import { buddiesRouter } from './routes/buddies.js';
import { analyticsRouter } from './routes/analytics.js';
import { securityRouter } from './routes/security.js';
import { imagesRouter, uploadsDir } from './routes/images.js';
import { seoRouter } from './routes/seo.js';
import { buddyApplicationsRouter } from './routes/buddyApplications.js';
import { packagesRouter } from './routes/packages.js';
import { bookingsRouter } from './routes/bookings.js';
import { supportRouter } from './routes/support.js';

// Initialize SQLite database schema
initDatabase();

export const app = express();

// Prevent IP spoofing via X-Forwarded-For unless explicitly behind a trusted reverse proxy
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

// ─── ALLOWED ORIGINS ──────────────────────────────────────────────────────────
// Only trust verified TravelOnBuddy front-end origins. '*' is never allowed.
const ALLOWED_ORIGINS = (process.env.CORS_ALLOWED_ORIGINS || [
  'http://localhost:5173',
  'http://localhost:4173',
  'https://rajeev8299.github.io',
  'https://travelonbuddy.com',
  'https://www.travelonbuddy.com',
].join(','))
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// ─── SECURITY MIDDLEWARE ──────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'https:', 'data:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    hsts: {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true,
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    noSniff: true,
    xssFilter: true,
    frameguard: { action: 'deny' },
    hidePoweredBy: true,
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests (no Origin header) only in development
      if (!origin) {
        if (process.env.NODE_ENV !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Direct server-to-server requests blocked in production'));
      }
      if (ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      console.warn(`[CORS] Blocked request from unauthorized origin: ${origin}`);
      return callback(new Error('Not allowed by CORS policy'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600, // 10 minutes preflight cache
  })
);

// Route-specific body limit for image & identity document uploads
app.use('/api/images/admin/upload', express.json({ limit: '8mb' }));
app.use('/api/buddy-applications', express.json({ limit: '8mb' }));

// Body size limits — prevents request body size DoS
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));

// Remove server identity hints
app.disable('x-powered-by');
app.disable('etag'); // Prevents caching fingerprinting

// ─── SECURITY HEADERS ─────────────────────────────────────────────────────────
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  next();
});

// ─── GLOBAL API RATE LIMITER ──────────────────────────────────────────────────
const apiRateMap = new Map();
const API_RATE_WINDOW_MS = 60_000;
const API_RATE_MAX_REQUESTS = process.env.NODE_ENV === 'test' ? 1000 : 120;

app.use('/api', (req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = apiRateMap.get(ip);
  if (!entry || now - entry.windowStart > API_RATE_WINDOW_MS) {
    apiRateMap.set(ip, { count: 1, windowStart: now });
    return next();
  }
  entry.count += 1;
  if (entry.count > API_RATE_MAX_REQUESTS) {
    return res.status(429).json({ success: false, error: 'Rate limit exceeded. Please try again shortly.' });
  }
  return next();
});

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
// Expose minimal info — don't reveal DB paths in production
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV !== 'production' && { databasePath: dbPath }),
  });
});

// Serve uploaded images with safe caching & nosniff headers
app.use('/uploads/images', express.static(uploadsDir, {
  maxAge: '7d',
  etag: true,
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  },
}));

// ─── API ROUTERS ──────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/buddies', buddiesRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/admin/security', securityRouter);
app.use('/api/images', imagesRouter);
app.use('/api/seo', seoRouter);
app.use('/api/buddy-applications', buddyApplicationsRouter);
app.use('/api/packages', packagesRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/support', supportRouter);

// ─── 404 HANDLER ──────────────────────────────────────────────────────────────
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'API endpoint not found' });
});

// ─── GLOBAL ERROR HANDLER ─────────────────────────────────────────────────────
// Never expose stack traces or internal errors to clients
app.use((err, req, res, _next) => {
  if (err.message === 'Not allowed by CORS policy') {
    return res.status(403).json({ success: false, error: 'Origin not permitted' });
  }
  console.error('[SERVER ERROR]', err.message);
  res.status(500).json({
    success: false,
    error: 'Internal server error', // Never expose err.message in production
  });
});
