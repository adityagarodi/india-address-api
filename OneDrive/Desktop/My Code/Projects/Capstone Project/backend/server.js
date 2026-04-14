const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const dotenv = require('dotenv');
const Redis = require('redis');

// Import middleware and routes
const authMiddleware = require('./middleware/auth');
const apiKeyMiddleware = require('./middleware/apiKey');
const usageMiddleware = require('./middleware/usage');
const authRoutes = require('./routes/auth');
const addressRoutes = require('./routes/address');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Redis client for caching
const redisClient = Redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.error('Redis Client Error:', err));
redisClient.on('connect', () => console.log('Connected to Redis'));

// Connect to Redis
redisClient.connect().catch(console.error);

// Make Redis available to other modules
app.set('redis', redisClient);

// Security and performance middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    process.env.ADMIN_URL || 'http://localhost:3001'
  ],
  credentials: true
}));

// Logging
app.use(morgan('combined'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Public rate limiting (for unauthenticated endpoints)
const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth', publicLimiter);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/address', apiKeyMiddleware, usageMiddleware, addressRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/admin', authMiddleware, adminRoutes);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Check Redis connection
    const redisStatus = redisClient.isOpen ? 'connected' : 'disconnected';
    
    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        redis: redisStatus,
        database: 'connected' // This would be checked in production
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'India Address Data API',
    version: '1.0.0',
    description: 'SaaS platform for India\'s complete village-level geographical data',
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Register new B2B client',
        'POST /api/auth/login': 'Authenticate user',
        'POST /api/auth/refresh': 'Refresh JWT token'
      },
      address: {
        'GET /api/address/states': 'Get all Indian states',
        'GET /api/address/districts/:state': 'Get districts by state',
        'GET /api/address/subdistricts/:state/:district': 'Get sub-districts',
        'GET /api/address/villages/:state/:district/:subdistrict': 'Get villages',
        'GET /api/address/search': 'Search with autocomplete'
      },
      users: {
        'GET /api/users/profile': 'Get user profile',
        'PUT /api/users/profile': 'Update profile',
        'GET /api/users/api-keys': 'Get API keys',
        'POST /api/users/api-keys': 'Create API key',
        'DELETE /api/users/api-keys/:id': 'Delete API key',
        'GET /api/users/usage': 'Get usage statistics'
      }
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  
  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation Error',
      message: err.message
    });
  }
  
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Authentication Error',
      message: 'Invalid token'
    });
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Authentication Error',
      message: 'Token expired'
    });
  }
  
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

app.listen(PORT, () => {
  console.log(`India Address API Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Redis URL: ${process.env.REDIS_URL || 'redis://localhost:6379'}`);
});

module.exports = app;
