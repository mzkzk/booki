import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { transporter } from './utils/mail';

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

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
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

// Error handler
app.use(errorHandler);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = env.PORT;

app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Environment: ${env.NODE_ENV}`);

  // Verify SMTP connection
  try {
    await transporter.verify();
    console.log('[MAIL] SMTP connection verified successfully');
  } catch (err) {
    console.error('[MAIL] SMTP connection failed:', err);
    console.error('[MAIL] Check your SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in .env');
  }
});

export default app;
