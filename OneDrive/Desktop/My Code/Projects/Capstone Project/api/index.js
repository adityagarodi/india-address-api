const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const { PrismaClient } = require('@prisma/client');
const Redis = require('redis');

// Import routes
const authRoutes = require('./routes/auth');
const addressRoutes = require('./routes/address');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');

const app = express();
const prisma = new PrismaClient();

// Redis client for caching
const redis = Redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redis.on('error', (err) => console.error('Redis Client Error:', err));
redis.on('connect', () => console.log('Connected to Redis'));

// Connect to Redis
redis.connect().catch(console.error);

// Make Redis and Prisma available to other modules
app.set('redis', redis);
app.set('prisma', prisma);

// Security and performance middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(compression());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    process.env.ADMIN_URL || 'http://localhost:3001',
    'https://village-api-demo.vercel.app'
  ],
  credentials: true
}));

// Logging
app.use(morgan('combined'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'RATE_LIMITED',
    message: 'Too many requests from this IP, please try again later.',
    meta: {
      requestId: generateRequestId(),
      responseTime: 0
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// Generate unique request ID
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Response formatting middleware
app.use((req, res, next) => {
  const startTime = Date.now();
  const requestId = generateRequestId();
  
  // Store request info
  req.requestId = requestId;
  req.startTime = startTime;
  
  // Override res.json to add meta information
  const originalJson = res.json;
  res.json = function(data) {
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    const response = {
      success: true,
      ...data,
      meta: {
        requestId,
        responseTime,
        rateLimit: {
          remaining: res.get('X-RateLimit-Remaining') || 'N/A',
          limit: res.get('X-RateLimit-Limit') || 'N/A',
          reset: res.get('X-RateLimit-Reset') || 'N/A'
        }
      }
    };
    
    return originalJson.call(this, response);
  };
  
  next();
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/address', addressRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/admin', adminRoutes);

// Health check endpoint
app.get('/api/v1/health', async (req, res) => {
  try {
    const startTime = Date.now();
    
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    
    // Check Redis connection
    const redisStatus = redis.isOpen ? 'connected' : 'disconnected';
    
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    res.json({
      success: true,
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: 'connected',
        redis: redisStatus
      },
      meta: {
        requestId: req.requestId,
        responseTime,
        rateLimit: {
          remaining: 'N/A',
          limit: 'N/A',
          reset: 'N/A'
        }
      }
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      success: false,
      error: 'HEALTH_CHECK_FAILED',
      message: 'Service unavailable',
      meta: {
        requestId: req.requestId,
        responseTime: Date.now() - req.startTime,
        rateLimit: {
          remaining: 'N/A',
          limit: 'N/A',
          reset: 'N/A'
        }
      }
    });
  }
});

// API documentation endpoint
app.get('/api/v1', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'India Address Data API',
      version: '1.0.0',
      description: 'Production-grade SaaS platform for India\'s complete village-level geographical data',
      baseUrl: process.env.NODE_ENV === 'production' 
        ? 'https://api.villageapi.com/v1' 
        : 'http://localhost:3000/api/v1',
      endpoints: {
        auth: {
          'POST /auth/register': 'Register new B2B client',
          'POST /auth/login': 'Authenticate user',
          'POST /auth/refresh': 'Refresh JWT token',
          'POST /auth/logout': 'Logout user'
        },
        address: {
          'GET /address/states': 'Get all Indian states',
          'GET /address/districts/:stateId': 'Get districts by state',
          'GET /address/subdistricts/:districtId': 'Get sub-districts by district',
          'GET /address/villages/:subDistrictId': 'Get villages by sub-district',
          'GET /address/search': 'Search with autocomplete',
          'GET /address/autocomplete': 'Typeahead suggestions'
        },
        users: {
          'GET /users/profile': 'Get user profile',
          'PUT /users/profile': 'Update profile',
          'GET /users/api-keys': 'Get API keys',
          'POST /users/api-keys': 'Create API key',
          'DELETE /users/api-keys/:id': 'Delete API key',
          'GET /users/usage': 'Get usage statistics'
        }
      },
      authentication: {
        type: 'API Key + Secret',
        headers: {
          'X-API-Key': 'Your API key',
          'X-API-Secret': 'Your API secret (for write operations)'
        }
      }
    },
    meta: {
      requestId: req.requestId,
      responseTime: Date.now() - req.startTime,
      rateLimit: {
        remaining: 'N/A',
        limit: 'N/A',
        reset: 'N/A'
      }
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: `Cannot ${req.method} ${req.originalUrl}`,
    meta: {
      requestId: req.requestId,
      responseTime: Date.now() - req.startTime,
      rateLimit: {
        remaining: res.get('X-RateLimit-Remaining') || 'N/A',
        limit: res.get('X-RateLimit-Limit') || 'N/A',
        reset: res.get('X-RateLimit-Reset') || 'N/A'
      }
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error:', err);
  
  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'INVALID_QUERY',
      message: err.message,
      meta: {
        requestId: req.requestId,
        responseTime: Date.now() - req.startTime,
        rateLimit: {
          remaining: res.get('X-RateLimit-Remaining') || 'N/A',
          limit: res.get('X-RateLimit-Limit') || 'N/A',
          reset: res.get('X-RateLimit-Reset') || 'N/A'
        }
      }
    });
  }
  
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: 'INVALID_API_KEY',
      message: 'Invalid API key or token',
      meta: {
        requestId: req.requestId,
        responseTime: Date.now() - req.startTime,
        rateLimit: {
          remaining: res.get('X-RateLimit-Remaining') || 'N/A',
          limit: res.get('X-RateLimit-Limit') || 'N/A',
          reset: res.get('X-RateLimit-Reset') || 'N/A'
        }
      }
    });
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: 'INVALID_API_KEY',
      message: 'API key expired',
      meta: {
        requestId: req.requestId,
        responseTime: Date.now() - req.startTime,
        rateLimit: {
          remaining: res.get('X-RateLimit-Remaining') || 'N/A',
          limit: res.get('X-RateLimit-Limit') || 'N/A',
          reset: res.get('X-RateLimit-Reset') || 'N/A'
        }
      }
    });
  }
  
  res.status(err.status || 500).json({
    success: false,
    error: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
    meta: {
      requestId: req.requestId,
      responseTime: Date.now() - req.startTime,
      rateLimit: {
        remaining: res.get('X-RateLimit-Remaining') || 'N/A',
        limit: res.get('X-RateLimit-Limit') || 'N/A',
        reset: res.get('X-RateLimit-Reset') || 'N/A'
      }
    }
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  await redis.quit();
  process.exit(0);
});

module.exports = app;
