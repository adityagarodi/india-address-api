const express = require('express');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'MISSING_TOKEN',
      message: 'Access token is required'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        error: 'INVALID_TOKEN',
        message: 'Invalid or expired token'
      });
    }
    req.user = user;
    next();
  });
};

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
        
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        email: true,
        company: true,
        plan: true,
        apiRequests: true,
        createdAt: true,
        updatedAt: true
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
    console.error('Profile fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'PROFILE_FETCH_FAILED',
      message: 'Failed to fetch profile'
    });
  }
});

// Update user profile
router.put('/profile', [
  authenticateToken,
  body('company').optional().isString().trim(),
  body('email').optional().isEmail().normalizeEmail()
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

        const { company, email } = req.body;

    const updateData = {};
    if (company) updateData.company = company;
    if (email) updateData.email = email;

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        company: true,
        plan: true,
        apiRequests: true,
        createdAt: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      error: 'PROFILE_UPDATE_FAILED',
      message: 'Failed to update profile'
    });
  }
});

// Get API keys
router.get('/api-keys', authenticateToken, async (req, res) => {
  try {
        
    const apiKeys = await prisma.apiKey.findMany({
      where: { userId: req.user.userId },
      select: {
        id: true,
        name: true,
        key: true,
        permissions: true,
        isActive: true,
        createdAt: true,
        lastUsed: true
      }
    });

    res.json({
      success: true,
      data: apiKeys
    });
  } catch (error) {
    console.error('API keys fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'API_KEYS_FETCH_FAILED',
      message: 'Failed to fetch API keys'
    });
  }
});

// Create API key
router.post('/api-keys', [
  authenticateToken,
  body('name').isString().trim().isLength({ min: 1, max: 100 }),
  body('permissions').isArray().isIn(['read', 'write'])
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

        const { name, permissions } = req.body;

    // Generate API key
    const apiKey = `vk_${uuidv4().replace(/-/g, '')}`;
    const apiSecret = `vs_${uuidv4().replace(/-/g, '')}`;

    const newApiKey = await prisma.apiKey.create({
      data: {
        name,
        key: apiKey,
        secret: apiSecret,
        permissions,
        userId: req.user.userId
      },
      select: {
        id: true,
        name: true,
        key: true,
        secret: true,
        permissions: true,
        isActive: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      data: newApiKey
    });
  } catch (error) {
    console.error('API key creation error:', error);
    res.status(500).json({
      success: false,
      error: 'API_KEY_CREATION_FAILED',
      message: 'Failed to create API key'
    });
  }
});

// Delete API key
router.delete('/api-keys/:id', authenticateToken, async (req, res) => {
  try {
        
    // Verify ownership
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.userId
      }
    });

    if (!apiKey) {
      return res.status(404).json({
        success: false,
        error: 'API_KEY_NOT_FOUND',
        message: 'API key not found'
      });
    }

    await prisma.apiKey.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: 'API key deleted successfully'
    });
  } catch (error) {
    console.error('API key deletion error:', error);
    res.status(500).json({
      success: false,
      error: 'API_KEY_DELETION_FAILED',
      message: 'Failed to delete API key'
    });
  }
});

// Get usage statistics
router.get('/usage', authenticateToken, async (req, res) => {
  try {
        
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        plan: true,
        apiRequests: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'User not found'
      });
    }

    // Get monthly usage (mock data for now)
    const monthlyUsage = [];
    for (let i = 0; i < 12; i++) {
      monthlyUsage.push({
        month: new Date(Date.now() - i * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7),
        requests: Math.floor(Math.random() * 1000) + 100
      });
    }

    const planLimits = {
      free: 1000,
      premium: 10000,
      pro: 100000,
      unlimited: Infinity
    };

    res.json({
      success: true,
      data: {
        currentPlan: user.plan,
        totalRequests: user.apiRequests,
        monthlyLimit: planLimits[user.plan] || 1000,
        monthlyUsage: monthlyUsage.reverse()
      }
    });
  } catch (error) {
    console.error('Usage fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'USAGE_FETCH_FAILED',
      message: 'Failed to fetch usage statistics'
    });
  }
});

module.exports = router;
