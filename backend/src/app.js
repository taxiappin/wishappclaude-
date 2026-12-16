import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { rateLimit as memRateLimit } from './middleware/rateLimit.js';
import pino from 'pino';
import pinoHttp from 'pino-http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { errorHandler } from './middleware/common.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import postRoutes from './routes/posts.js';
import proposalRoutes from './routes/proposals.js';
import chatRoutes from './routes/chats.js';
import donationRoutes from './routes/donations.js';
import imageRoutes from './routes/images.js';
import notificationRoutes from './routes/notifications.js';
import { createMailer } from './services/mailer.js';
import pushRoutes from './routes/push.js';
import { createPusher } from './services/push.js';
import { createGateway } from './services/payments.js';
import { createNotifier } from './services/notifier.js';
import adminRoutes from './routes/admin.js';
import discoverRoutes from './routes/discover.js';
import bookingRoutes from './routes/bookings.js';
import blockRoutes from './routes/blocks.js';
import reportRoutes from './routes/reports.js';
import referralRoutes from './routes/referrals.js';
import promoteRoutes from './routes/promote.js';
import sosRoutes from './routes/sos.js';
import savedSearchRoutes from './routes/savedSearches.js';
import languageRoutes from './routes/language.js';
import businessProfileRoutes from './routes/businessProfiles.js';
import skillExchangeRoutes from './routes/skillExchange.js';

export function createApp({ db, hub, mailer = createMailer(), gateway = createGateway(), pusher = createPusher(db) }) {
  const logger = pino({ level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info') });
  const app = express();
  app.set('trust proxy', 1);
  app.use(pinoHttp({ logger }));
  // Razorpay Checkout loads a script and an iframe from its own domains.
  app.use(helmet({ contentSecurityPolicy: { directives: {
    ...helmet.contentSecurityPolicy.getDefaultDirectives(),
    'script-src': ["'self'", 'https://checkout.razorpay.com'],
    'img-src': ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org', 'https://*.tile.openstreetmap.org'],
    'frame-src': ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
    'connect-src': ["'self'", 'https://lumberjack.razorpay.com', 'https://nominatim.openstreetmap.org'],
  } } }));
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb', verify: (req, _res, buf) => { req.rawBody = buf; } }));
  app.use(cookieParser());
  app.use('/api', rateLimit({ windowMs: 60_000, limit: Number(process.env.RATE_LIMIT_PER_MIN) || 300, standardHeaders: true, legacyHeaders: false }));

  // Uploaded images: random names, never executed/sniffed, cached.
  fs.mkdirSync(config.uploadDir, { recursive: true });
  app.use('/uploads', express.static(path.resolve(config.uploadDir), { immutable: true, maxAge: '30d', index: false, dotfiles: 'deny' }));

  app.locals.db = db;
  const notifier = createNotifier({ db, hub, mailer, pusher });
  const deps = { db, hub, mailer, notifier, gateway, pusher };
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  if (process.env.NODE_ENV !== 'test') {
    app.use('/api/auth', memRateLimit({ windowMs: 60000, max: 10, keyFn: r => r.ip }));
    app.use('/api/sos', memRateLimit({ windowMs: 300000, max: 3, keyFn: r => r.userId || r.ip }));
  }
  app.use('/api/auth', authRoutes(deps));
  app.use('/api/users', userRoutes(deps));
  app.use('/api/posts', imageRoutes(deps)); // multipart, before json-only post routes
  app.use('/api/posts', postRoutes(deps));
  app.use('/api', donationRoutes(deps)); // before proposals: webhook is unauthenticated
  app.use('/api/push', pushRoutes(deps)); // before the '/api' auth-guarded routers below
  app.use('/api/chats', chatRoutes(deps));
  app.use('/api', proposalRoutes(deps));
  app.use('/api/notifications', notificationRoutes(deps));
  app.use('/api/discover', discoverRoutes(deps));
  app.use('/api/bookings', bookingRoutes(deps));
  app.use('/api', blockRoutes(deps));
  app.use('/api', reportRoutes(deps));
  app.use('/api', referralRoutes(deps));
  app.use('/api', promoteRoutes(deps));
  app.use('/api', sosRoutes(deps));
  app.use('/api', savedSearchRoutes(deps));
  app.use('/api', languageRoutes(deps));
  app.use('/api', businessProfileRoutes(deps));
  app.use('/api', skillExchangeRoutes(deps));
  app.use('/api/admin', adminRoutes(deps));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // Serve the built SPA in production (single deployable).
  const dist = path.resolve(process.env.FRONTEND_DIST || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist'));
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use(errorHandler);
  return app;
}
