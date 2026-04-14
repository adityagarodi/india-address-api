const jwt = require('jsonwebtoken');
const db = require('../config/database');

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication Error',
        message: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const query = `
      SELECT id, email, company_name, subscription_tier, 
             subscription_status, is_admin, is_verified
      FROM users 
      WHERE id = $1
    `;
    
    const result = await db.query(query, [decoded.userId]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Authentication Error',
        message: 'Invalid token. User not found.'
      });
    }

    const user = result.rows[0];

    // Check if user is active
    if (user.subscription_status !== 'active') {
      return res.status(403).json({
        error: 'Access Denied',
        message: 'Account is not active. Please contact support.'
      });
    }

    // Add user to request object
    req.user = user;
    next();
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Authentication Error',
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Authentication Error',
        message: 'Token expired.'
      });
    }
    
    console.error('Auth middleware error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication failed'
    });
  }
};

// Admin middleware
const adminMiddleware = (req, res, next) => {
  if (!req.user || !req.user.is_admin) {
    return res.status(403).json({
      error: 'Access Denied',
      message: 'Admin access required'
    });
  }
  next();
};

// Verified user middleware
const verifiedMiddleware = (req, res, next) => {
  if (!req.user || !req.user.is_verified) {
    return res.status(403).json({
      error: 'Access Denied',
      message: 'Email verification required'
    });
  }
  next();
};

module.exports = {
  authMiddleware,
  adminMiddleware,
  verifiedMiddleware
};
