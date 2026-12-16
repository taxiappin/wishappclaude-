import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';
if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET (>=32 chars) is required in production');
}

export const config = {
  isProd,
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-not-for-production',
  dbPath: process.env.DB_PATH || './data/wishapp.db',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  appUrl: process.env.APP_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  smtpUrl: process.env.SMTP_URL || '',            // e.g. smtps://user:pass@smtp.provider.com
  mailFrom: process.env.MAIL_FROM || 'Wishapp <no-reply@wishapp.in>',
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  vapid: { publicKey: process.env.VAPID_PUBLIC_KEY || '', privateKey: process.env.VAPID_PRIVATE_KEY || '', subject: process.env.VAPID_SUBJECT || 'mailto:admin@wishapp.in' },
  uploadDir: process.env.UPLOAD_DIR || './data/uploads',
  maxImages: 4,
  maxImageBytes: 5 * 1024 * 1024,
  retentionDays: Number(process.env.EXPIRED_RETENTION_DAYS || 30),
  radii: [10, 20, 50],
  categories: ['service', 'job', 'buy', 'sell', 'match', 'task', 'event', 'news', 'donation'],
  intents: ['request', 'offer'],
};
