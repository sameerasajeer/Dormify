import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config();

// 1. Enforce required configuration - exit immediately if missing
const missingEnv = [];
if (!process.env.MONGODB_URI) missingEnv.push('MONGODB_URI');
if (!process.env.JWT_SECRET) missingEnv.push('JWT_SECRET');

if (missingEnv.length > 0) {
  console.error(`[FATAL CONFIG ERROR] Missing required environment variable(s): ${missingEnv.join(', ')}`);
  console.error('Please configure them before starting the Dormify server (see .env.example).');
  process.exit(1);
}

import { connectDB, getMongoStatus } from './config/db.js';
import errorHandler from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import residentRoutes from './routes/residentRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import visitorRoutes from './routes/visitorRoutes.js';
import noticeRoutes from './routes/noticeRoutes.js';
import messRoutes from './routes/messRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import roomTransferRoutes from './routes/roomTransferRoutes.js';
import { createRazorpayOrder, verifyRazorpayPayment } from './controllers/paymentController.js';
import { initOverdueCron } from './cron/overdueCron.js';

const app = express();
const PORT = process.env.PORT || 5001;

// 2. Security Middlewares
app.use(helmet());
app.use(mongoSanitize());

const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
app.use(
  cors({
    origin: clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// 3. Rate Limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP address. Please try again after 15 minutes.'
  }
});
app.use('/api', generalLimiter);

// 4. Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/residents', residentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/visitors', visitorRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/mess', messRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/room-transfers', roomTransferRoutes);

// Razorpay Direct Endpoints
app.post('/api/create-order', createRazorpayOrder);
app.post('/api/verify-payment', verifyRazorpayPayment);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    appName: 'Dormify Hostel Management API',
    mongoConnected: getMongoStatus(),
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// 5. Central Error Handling Middleware
app.use(errorHandler);

// 6. Connect Database & Start Server
let server;
const isMain = Boolean(process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href);
if (isMain && process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    initOverdueCron();
    server = app.listen(PORT, () => {
      console.log(`[Server] Dormify API running on http://localhost:${PORT}`);
    });
  });
}

// 7. Graceful Shutdown Handlers
const gracefulShutdown = (signal) => {
  console.log(`[Server] Received ${signal}. Starting graceful shutdown...`);
  if (server) {
    server.close(async () => {
      console.log('[Server] HTTP server closed.');
      try {
        await mongoose.connection.close(false);
        console.log('[MongoDB] Connection closed.');
        process.exit(0);
      } catch (err) {
        console.error('[MongoDB] Error closing connection:', err);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }

  // Force exit after 10s if shutdown hangs
  setTimeout(() => {
    console.error('[Server] Forced shutdown after timeout.');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default app;
