const db = require('../config/database');

const usageMiddleware = async (req, res, next) => {
  const startTime = Date.now();
  
  // Store original res.json to intercept response
  const originalJson = res.json;
  
  res.json = function(data) {
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    // Log usage asynchronously (don't block response)
    setImmediate(async () => {
      try {
        await logApiUsage(req, res, responseTime);
      } catch (error) {
        console.error('Failed to log API usage:', error);
      }
    });
    
    // Call original json method
    return originalJson.call(this, data);
  };
  
  next();
};

async function logApiUsage(req, res, responseTime) {
  const apiKeyId = req.apiKey.id;
  const endpoint = req.route.path;
  const method = req.method;
  const statusCode = res.statusCode;
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.get('User-Agent');
  
  // Insert usage record
  const insertQuery = `
    INSERT INTO api_usage (api_key_id, endpoint, method, response_status, response_time_ms, request_ip, user_agent)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
  `;
  
  await db.query(insertQuery, [
    apiKeyId, endpoint, method, statusCode, responseTime, ip, userAgent
  ]);
  
  // Update user's monthly usage if request was successful
  if (statusCode >= 200 && statusCode < 300) {
    await db.query(
      'UPDATE users SET current_month_requests = current_month_requests + 1 WHERE id = $1',
      [req.apiKey.userId]
    );
  }
}

// Cleanup old usage records (run periodically)
async function cleanupUsageRecords() {
  try {
    // Delete records older than 90 days
    await db.query(`
      DELETE FROM api_usage 
      WHERE requested_at < NOW() - INTERVAL '90 days'
    `);
    
    console.log('Usage records cleanup completed');
  } catch (error) {
    console.error('Usage records cleanup failed:', error);
  }
}

// Run cleanup daily
setInterval(cleanupUsageRecords, 24 * 60 * 60 * 1000);

module.exports = usageMiddleware;
