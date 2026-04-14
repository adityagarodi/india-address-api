const crypto = require('crypto');
const db = require('../config/database');

const apiKeyMiddleware = async (req, res, next) => {
  try {
    // Get API key and secret from headers
    const apiKey = req.header('X-API-Key');
    const apiSecret = req.header('X-API-Secret');
    
    if (!apiKey || !apiSecret) {
      return res.status(401).json({
        error: 'Authentication Error',
        message: 'API key and secret are required'
      });
    }

    // Find API key in database
    const query = `
      SELECT ak.*, u.email, u.company_name, u.subscription_tier, 
             u.subscription_status, u.monthly_request_limit, 
             u.current_month_requests, u.last_reset_date
      FROM api_keys ak
      JOIN users u ON ak.user_id = u.id
      WHERE ak.api_key = $1 AND ak.is_active = TRUE
    `;
    
    const result = await db.query(query, [apiKey]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Authentication Error',
        message: 'Invalid API key'
      });
    }

    const keyData = result.rows[0];

    // Verify API secret
    const secretHash = crypto.createHash('sha256').update(apiSecret).digest('hex');
    if (keyData.api_secret !== secretHash) {
      return res.status(401).json({
        error: 'Authentication Error',
        message: 'Invalid API secret'
      });
    }

    // Check user subscription status
    if (keyData.subscription_status !== 'active') {
      return res.status(403).json({
        error: 'Access Denied',
        message: 'Subscription is not active'
      });
    }

    // Reset monthly usage if needed
    const today = new Date();
    const lastReset = new Date(keyData.last_reset_date);
    const monthsDiff = (today.getFullYear() - lastReset.getFullYear()) * 12 + 
                      (today.getMonth() - lastReset.getMonth());
    
    if (monthsDiff >= 1) {
      await db.query(
        'UPDATE users SET current_month_requests = 0, last_reset_date = $1 WHERE id = $2',
        [today.toISOString().split('T')[0], keyData.user_id]
      );
      keyData.current_month_requests = 0;
    }

    // Check monthly limit (skip for unlimited tier)
    if (keyData.subscription_tier !== 'unlimited' && 
        keyData.current_month_requests >= keyData.monthly_request_limit) {
      return res.status(429).json({
        error: 'Rate Limit Exceeded',
        message: 'Monthly API request limit exceeded',
        limit: keyData.monthly_request_limit,
        reset_date: new Date(today.getFullYear(), today.getMonth() + 1, 1).toISOString()
      });
    }

    // Update last used timestamp
    await db.query(
      'UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP WHERE id = $1',
      [keyData.id]
    );

    // Add API key info to request
    req.apiKey = {
      id: keyData.id,
      userId: keyData.user_id,
      keyName: keyData.key_name,
      permissions: keyData.permissions,
      rateLimitPerMinute: keyData.rate_limit_per_minute,
      user: {
        email: keyData.email,
        companyName: keyData.company_name,
        subscriptionTier: keyData.subscription_tier,
        monthlyLimit: keyData.monthly_request_limit,
        currentUsage: keyData.current_month_requests
      }
    };

    next();
    
  } catch (error) {
    console.error('API key middleware error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'API authentication failed'
    });
  }
};

// Rate limiting per API key
const rateLimitMiddleware = (req, res, next) => {
  const redis = req.app.get('redis');
  const apiKeyId = req.apiKey.id;
  const rateLimit = req.apiKey.rateLimitPerMinute || 60;
  
  const key = `rate_limit:${apiKeyId}`;
  
  redis.get(key)
    .then(async (requests) => {
      const currentRequests = parseInt(requests || '0');
      
      if (currentRequests >= rateLimit) {
        return res.status(429).json({
          error: 'Rate Limit Exceeded',
          message: `Too many requests. Limit: ${rateLimit} per minute`,
          reset_in: '60 seconds'
        });
      }
      
      // Increment counter
      const pipeline = redis.multi();
      pipeline.incr(key);
      pipeline.expire(key, 60); // Reset after 60 seconds
      await pipeline.exec();
      
      next();
    })
    .catch((error) => {
      console.error('Rate limiting error:', error);
      // Continue without rate limiting if Redis fails
      next();
    });
};

module.exports = apiKeyMiddleware;
