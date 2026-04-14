const express = require('express');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

// Middleware to verify admin JWT token
const authenticateAdmin = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'MISSING_TOKEN',
      message: 'Admin access token is required'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err || user.email !== process.env.ADMIN_EMAIL) {
      return res.status(403).json({
        success: false,
        error: 'INVALID_ADMIN_TOKEN',
        message: 'Invalid or expired admin token'
      });
    }
    req.user = user;
    next();
  });
};

// Admin login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: errors.array()
      });
    }

    const { email, password } = req.body;

    if (email !== process.env.ADMIN_EMAIL) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password'
      });
    }

    const isValidPassword = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password'
      });
    }

    const token = jwt.sign(
      { email, isAdmin: true },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      data: {
        token,
        email,
        isAdmin: true
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      error: 'LOGIN_FAILED',
      message: 'Failed to authenticate admin'
    });
  }
});

// Get all users
router.get('/users', authenticateAdmin, async (req, res) => {
  try {
        
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        company: true,
        plan: true,
        apiRequests: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Users fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'USERS_FETCH_FAILED',
      message: 'Failed to fetch users'
    });
  }
});

// Get user by ID
router.get('/users/:id', authenticateAdmin, async (req, res) => {
  try {
        
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        email: true,
        company: true,
        plan: true,
        apiRequests: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        apiKeys: {
          select: {
            id: true,
            name: true,
            key: true,
            permissions: true,
            isActive: true,
            createdAt: true,
            lastUsed: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('User fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'USER_FETCH_FAILED',
      message: 'Failed to fetch user'
    });
  }
});

// Update user plan
router.put('/users/:id/plan', [
  authenticateAdmin,
  body('plan').isIn(['free', 'premium', 'pro', 'unlimited'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: errors.array()
      });
    }

        const { plan } = req.body;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { plan },
      select: {
        id: true,
        email: true,
        company: true,
        plan: true,
        apiRequests: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('User plan update error:', error);
    res.status(500).json({
      success: false,
      error: 'PLAN_UPDATE_FAILED',
      message: 'Failed to update user plan'
    });
  }
});

// Toggle user status
router.put('/users/:id/status', authenticateAdmin, async (req, res) => {
  try {
        
    const user = await prisma.user.findUnique({
      where: { id: req.params.id }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'User not found'
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        email: true,
        company: true,
        plan: true,
        isActive: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    console.error('User status update error:', error);
    res.status(500).json({
      success: false,
      error: 'STATUS_UPDATE_FAILED',
      message: 'Failed to update user status'
    });
  }
});

// Get system analytics
router.get('/analytics', authenticateAdmin, async (req, res) => {
  try {
        
    const totalUsers = await prisma.user.count();
    const activeUsers = await prisma.user.count({ where: { isActive: true } });
    const totalApiKeys = await prisma.apiKey.count();
    const activeApiKeys = await prisma.apiKey.count({ where: { isActive: true } });

    // Get user distribution by plan
    const usersByPlan = await prisma.user.groupBy({
      by: ['plan'],
      _count: { plan: true }
    });

    // Get recent registrations (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentRegistrations = await prisma.user.count({
      where: {
        createdAt: { gte: thirtyDaysAgo }
      }
    });

    // Get top API users
    const topUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        company: true,
        plan: true,
        apiRequests: true
      },
      orderBy: { apiRequests: 'desc' },
      take: 10
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          activeUsers,
          totalApiKeys,
          activeApiKeys,
          recentRegistrations
        },
        usersByPlan: usersByPlan.reduce((acc, item) => {
          acc[item.plan] = item._count.plan;
          return acc;
        }, {}),
        topUsers
      }
    });
  } catch (error) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'ANALYTICS_FETCH_FAILED',
      message: 'Failed to fetch analytics'
    });
  }
});

// Get API usage logs
router.get('/logs', authenticateAdmin, async (req, res) => {
  try {
        
    // Mock logs data for now
    const logs = [
      {
        id: '1',
        endpoint: '/api/v1/address/states',
        method: 'GET',
        status: 200,
        responseTime: 45,
        userId: 'user_1',
        timestamp: new Date().toISOString()
      },
      {
        id: '2',
        endpoint: '/api/v1/address/districts/1',
        method: 'GET',
        status: 200,
        responseTime: 32,
        userId: 'user_2',
        timestamp: new Date().toISOString()
      }
    ];

    res.json({
      success: true,
      data: logs
    });
  } catch (error) {
    console.error('Logs fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'LOGS_FETCH_FAILED',
      message: 'Failed to fetch logs'
    });
  }
});

module.exports = router;
