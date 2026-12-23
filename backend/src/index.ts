import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { prisma } from './config/database';
import { errorHandler } from './middleware/errorHandler';
import { transporter, isSmtpConfigured } from './utils/mail';
import { stopEmailWorker } from './services/emailWorker';

// Routes
import authRoutes from './routes/auth.routes';
import bookRoutes from './routes/book.routes';
import cartRoutes from './routes/cart.routes';
import walletRoutes from './routes/wallet.routes';
import orderRoutes from './routes/order.routes';
import redeemRoutes from './routes/redeem.routes';
import uploadRoutes from './routes/upload.routes';
import userRoutes from './routes/user.routes';
import settingRoutes from './routes/setting.routes';
import dashboardRoutes from './routes/dashboard.routes';
import notificationRoutes from './routes/notification.routes';
import exportRoutes from './routes/export.routes';

const app = express();

// Trust reverse proxy headers (HTTPS detection in AI Studio preview iframe)
app.set('trust proxy', 1);

// Security middleware (CSP disabled so Vite SPA, Google Fonts, and iframe embedding work)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  frameguard: false,
}));
app.use(cors({
  origin: true,
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// Serve uploaded images
const uploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Disable caching on dynamic API responses so UI always reflects latest DB state
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/redeem', redeemRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/users', userRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/export', exportRoutes);

// Error handler for API routes
app.use('/api', errorHandler);

// 404 handler for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Serve built frontend static assets
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// General error handler fallback
app.use(errorHandler);

const PORT = env.PORT;

const server = app.listen(PORT, '0.0.0.0', async () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`Environment: ${env.NODE_ENV}`);

  if (!env.DATABASE_URL) {
    console.warn('[DB] DATABASE_URL is not set — configure PostgreSQL in .env before handling database requests');
  }

  // Verify SMTP in the background when credentials are explicitly configured
  if (isSmtpConfigured()) {
    void transporter
      .verify()
      .then(() => {
        console.log('[MAIL] SMTP connection verified successfully');
      })
      .catch((err) => {
        console.warn('[MAIL] SMTP connection failed:', err);
      });
  } else {
    console.warn('[MAIL] SMTP credentials not configured — email sending disabled');
  }
});

const shutdown = async () => {
  server.close(async () => {
    await stopEmailWorker(5000);
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export default app;
