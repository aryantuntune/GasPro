import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';

// Load environment variables
dotenv.config();

const app = express();
const PORT = Number(process.env['PORT'] ?? 3001);

// Security middleware
app.use(helmet());

const allowedOrigins = (process.env['CORS_ORIGIN'] || 'http://localhost:3000')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    console.warn(`CORS blocked request from origin: ${origin}`);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Rate limiting (increased for development)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        message: 'Too many requests from this IP, please try again later.'
      }
    });
  }
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env['NODE_ENV'] || 'development'
  });
});

// Import route modules (only existing routes)
import authRoutes from './routes/auth.routes';
import companyRoutes from './routes/company.routes';
import voucherRoutes from './routes/voucher.routes';
import transactionsRoutes from './routes/transactions.routes';
import reportsRoutes from './routes/reports.routes';
import ledgersRoutes from './routes/ledgers.routes';
import groupsRoutes from './routes/groups.routes';
import stockItemsRoutes from './routes/stockItems.routes';
import manufacturersRoutes from './routes/manufacturers.routes';
import consumersRoutes from './routes/consumers.routes';
import deliveryMenRoutes from './routes/deliveryMen.routes';
import agentsRoutes from './routes/agents.routes';
import vehiclesRoutes from './routes/vehicles.routes';
import mechanicsRoutes from './routes/mechanics.routes';
import employeesRoutes from './routes/employees.routes';
import staffRoutes from './routes/staff.routes';
import areasRoutes from './routes/areas.routes';
import parametersRoutes from './routes/parameters.routes';
import parameterMasterRoutes from './routes/parameter-master.routes';
import deliveriesRoutes from './routes/deliveries.routes';
import subscriptionVoucherRoutes from './routes/subscription-voucher.routes';
import mastersRoutes from './routes/masters.routes';

// API routes (only existing routes)
// NOTE: More specific routes must come BEFORE general routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/companies/:companyId/dashboard', companyRoutes); // Dashboard route must be before general company routes
app.use('/api/v1/companies', companyRoutes); // Company management routes
app.use('/api/v1/companies', stockItemsRoutes); // Multi-tenant - companyId must be numeric
app.use('/api/v1/companies', voucherRoutes);
app.use('/api/v1/companies', transactionsRoutes);
app.use('/api/v1/companies', reportsRoutes);
app.use('/api/v1/companies', ledgersRoutes);
app.use('/api/v1/companies', groupsRoutes);
app.use('/api/v1/companies', manufacturersRoutes);
app.use('/api/v1/companies', consumersRoutes);
app.use('/api/v1/companies', deliveryMenRoutes);
app.use('/api/v1/companies', agentsRoutes);
app.use('/api/v1/companies', vehiclesRoutes);
app.use('/api/v1/companies', mechanicsRoutes);
app.use('/api/v1/companies', employeesRoutes);
app.use('/api/v1/companies', staffRoutes);
app.use('/api/v1/companies', areasRoutes);
app.use('/api/v1/companies', parametersRoutes);
app.use('/api/v1/companies', parameterMasterRoutes);
app.use('/api/v1/companies', deliveriesRoutes);
app.use('/api/v1', subscriptionVoucherRoutes);
app.use('/api/v1', mastersRoutes);

// Error handling middleware (must be last)
app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env['NODE_ENV'] || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});

export default app;
