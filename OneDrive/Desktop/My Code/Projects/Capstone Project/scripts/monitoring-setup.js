const fs = require('fs');
const path = require('path');

console.log('=== Setting up Production Monitoring ===');

// Create monitoring configuration
const monitoringConfig = {
  application: {
    name: 'India Address Data API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'production'
  },
  endpoints: [
    {
      name: 'Health Check',
      path: '/api/v1/health',
      method: 'GET',
      expectedStatus: 200,
      timeout: 5000,
      interval: 60000 // 1 minute
    },
    {
      name: 'States API',
      path: '/api/v1/address/states',
      method: 'GET',
      expectedStatus: 200,
      timeout: 10000,
      interval: 300000 // 5 minutes
    },
    {
      name: 'Search API',
      path: '/api/v1/address/search',
      method: 'GET',
      expectedStatus: 200,
      timeout: 5000,
      interval: 120000 // 2 minutes
    }
  ],
  alerts: {
    responseTime: {
      warning: 500, // ms
      critical: 1000 // ms
    },
    errorRate: {
      warning: 0.05, // 5%
      critical: 0.1 // 10%
    },
    uptime: {
      warning: 0.99, // 99%
      critical: 0.95 // 95%
    }
  },
  notifications: {
    email: {
      enabled: true,
      recipients: ['admin@villageapi.com', 'devops@villageapi.com'],
      smtp: {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: true,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      }
    },
    slack: {
      enabled: true,
      webhook: process.env.SLACK_WEBHOOK_URL,
      channel: '#alerts'
    }
  },
  dashboards: {
    main: {
      title: 'API Overview',
      metrics: [
        'request_count',
        'response_time_p95',
        'error_rate',
        'active_users',
        'api_keys_used'
      ]
    },
    performance: {
      title: 'Performance Metrics',
      metrics: [
        'response_time_p50',
        'response_time_p95',
        'response_time_p99',
        'cache_hit_rate',
        'database_query_time'
      ]
    },
    business: {
      title: 'Business Metrics',
      metrics: [
        'daily_requests',
        'active_subscriptions',
        'new_signups',
        'revenue_mrr'
      ]
    }
  }
};

// Write monitoring configuration
fs.writeFileSync('monitoring-config.json', JSON.stringify(monitoringConfig, null, 2));
console.log('Created monitoring configuration');

// Create health check script
const healthCheckScript = `#!/bin/bash

# Health Check Script for India Address API
# This script checks the health of all critical endpoints

API_BASE_URL="${API_BASE_URL:-https://api.villageapi.com}"
API_KEY="${API_KEY:-demo_api_key}"
API_SECRET="${API_SECRET:-demo_secret}"

# Colors for output
RED='\\033[0;31m'
GREEN='\\033[0;32m'
YELLOW='\\033[1;33m'
NC='\\033[0m' # No Color

# Function to check endpoint
check_endpoint() {
    local name="$1"
    local path="$2"
    local expected_status="$3"
    
    echo "Checking $name..."
    
    response=$(curl -s -w "%{http_code}" \\
        -o /dev/null \\
        -H "X-API-Key: $API_KEY" \\
        -H "X-API-Secret: $API_SECRET" \\
        "$API_BASE_URL$path")
    
    if [ "$response" = "$expected_status" ]; then
        echo -e "${GREEN}PASS${NC} - $name returned $response"
        return 0
    else
        echo -e "${RED}FAIL${NC} - $name returned $response (expected $expected_status)"
        return 1
    fi
}

# Function to check response time
check_response_time() {
    local name="$1"
    local path="$2"
    local max_time="$3"
    
    echo "Checking $name response time..."
    
    start_time=$(date +%s%3N)
    response=$(curl -s -w "%{http_code}" \\
        -o /dev/null \\
        -H "X-API-Key: $API_KEY" \\
        -H "X-API-Secret: $API_SECRET" \\
        "$API_BASE_URL$path")
    end_time=$(date +%s%3N)
    
    response_time=$((end_time - start_time))
    
    if [ "$response_time" -le "$max_time" ]; then
        echo -e "${GREEN}PASS${NC} - $name: ${response_time}ms (max: ${max_time}ms)"
        return 0
    else
        echo -e "${YELLOW}WARN${NC} - $name: ${response_time}ms (max: ${max_time}ms)"
        return 1
    fi
}

echo "=== API Health Check ==="
echo "Base URL: $API_BASE_URL"
echo "Timestamp: $(date)"
echo ""

# Check critical endpoints
failed_checks=0

# Health check endpoint
if ! check_endpoint "Health Check" "/api/v1/health" "200"; then
    ((failed_checks++))
fi

# States endpoint
if ! check_endpoint "States API" "/api/v1/address/states" "200"; then
    ((failed_checks++))
fi

# Search endpoint
if ! check_endpoint "Search API" "/api/v1/address/search?q=Delhi&limit=5" "200"; then
    ((failed_checks++))
fi

# Check response times
echo ""
echo "=== Response Time Checks ==="

if ! check_response_time "Health Check" "/api/v1/health" "100"; then
    ((failed_checks++))
fi

if ! check_response_time "States API" "/api/v1/address/states" "500"; then
    ((failed_checks++))
fi

if ! check_response_time "Search API" "/api/v1/address/search?q=Delhi&limit=5" "200"; then
    ((failed_checks++))
fi

# Summary
echo ""
echo "=== Health Check Summary ==="
if [ $failed_checks -eq 0 ]; then
    echo -e "${GREEN}All checks passed!${NC}"
    exit 0
else
    echo -e "${RED}$failed_checks checks failed!${NC}"
    exit 1
fi
`;

fs.writeFileSync('scripts/health-check.sh', healthCheckScript);
console.log('Created health check script');

// Create performance monitoring script
const performanceScript = `const axios = require('axios');

// Performance Monitoring Script
const API_BASE_URL = process.env.API_BASE_URL || 'https://api.villageapi.com';
const API_KEY = process.env.API_KEY || 'demo_api_key';
const API_SECRET = process.env.API_SECRET || 'demo_secret';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'X-API-Key': API_KEY,
    'X-API-Secret': API_SECRET
  }
});

async function measureEndpoint(endpoint, iterations = 10) {
  const times = [];
  
  for (let i = 0; i < iterations; i++) {
    const start = Date.now();
    try {
      await apiClient.get(endpoint);
      const end = Date.now();
      times.push(end - start);
    } catch (error) {
      console.error(\`Error measuring \${endpoint}: \${error.message}\`);
    }
  }
  
  if (times.length === 0) return null;
  
  times.sort((a, b) => a - b);
  
  return {
    min: times[0],
    max: times[times.length - 1],
    avg: times.reduce((a, b) => a + b, 0) / times.length,
    p50: times[Math.floor(times.length * 0.5)],
    p95: times[Math.floor(times.length * 0.95)],
    p99: times[Math.floor(times.length * 0.99)]
  };
}

async function runPerformanceTests() {
  console.log('=== Performance Monitoring ===');
  console.log(\`API Base URL: \${API_BASE_URL}\`);
  console.log(\`Timestamp: \${new Date().toISOString()}\`);
  console.log('');
  
  const endpoints = [
    { name: 'Health Check', path: '/api/v1/health' },
    { name: 'States API', path: '/api/v1/address/states' },
    { name: 'Search API', path: '/api/v1/address/search?q=Delhi&limit=10' }
  ];
  
  for (const endpoint of endpoints) {
    console.log(\`Testing \${endpoint.name}...\`);
    const metrics = await measureEndpoint(endpoint.path);
    
    if (metrics) {
      console.log(\`  Min: \${metrics.min}ms\`);
      console.log(\`  Max: \${metrics.max}ms\`);
      console.log(\`  Avg: \${Math.round(metrics.avg)}ms\`);
      console.log(\`  P50: \${metrics.p50}ms\`);
      console.log(\`  P95: \${metrics.p95}ms\`);
      console.log(\`  P99: \${metrics.p99}ms\`);
      
      // Performance warnings
      if (metrics.p95 > 500) {
        console.log(\`  \${'WARNING'.yellow}: P95 response time > 500ms\`);
      }
      if (metrics.p99 > 1000) {
        console.log(\`  \${'CRITICAL'.red}: P99 response time > 1000ms\`);
      }
    } else {
      console.log(\`  \${'ERROR'.red}: Failed to measure endpoint\`);
    }
    
    console.log('');
  }
}

// Add color support to console
const colors = {
  red: (text) => \`\x1b[31m\${text}\x1b[0m\`,
  yellow: (text) => \`\x1b[33m\${text}\x1b[0m\`,
  green: (text) => \`\x1b[32m\${text}\x1b[0m\`
};

String.prototype.red = function() { return colors.red(this); };
String.prototype.yellow = function() { return colors.yellow(this); };
String.prototype.green = function() { return colors.green(this); };

// Run performance tests
runPerformanceTests().catch(console.error);
`;

fs.writeFileSync('scripts/performance-monitor.js', performanceScript);
console.log('Created performance monitoring script');

// Create log monitoring configuration
const logConfig = {
  logging: {
    level: 'info',
    format: 'json',
    transports: [
      {
        type: 'console',
        colorize: true
      },
      {
        type: 'file',
        filename: 'logs/api.log',
        maxSize: '10m',
        maxFiles: 5,
        datePattern: 'YYYY-MM-DD'
      }
    ]
  },
  monitoring: {
    errorTracking: {
      enabled: true,
      sampleRate: 1.0,
      environment: 'production'
    },
    metrics: {
      enabled: true,
      interval: 60000, // 1 minute
      retention: '7d'
    },
    alerts: {
      enabled: true,
      thresholds: {
        errorRate: 0.05,
        responseTime: 1000,
        throughput: 1000
      }
    }
  },
  dashboards: {
    logs: {
      title: 'Application Logs',
      filters: ['level:error', 'level:warn'],
      refreshInterval: 30000
    },
    metrics: {
      title: 'System Metrics',
      charts: [
        'response_time',
        'request_count',
        'error_rate',
        'throughput'
      ],
      refreshInterval: 60000
    }
  }
};

fs.writeFileSync('logging-config.json', JSON.stringify(logConfig, null, 2));
console.log('Created logging configuration');

// Create package.json for monitoring
const monitoringPackage = {
  name: 'india-address-api-monitoring',
  version: '1.0.0',
  description: 'Monitoring and alerting for India Address Data API',
  scripts: {
    'health-check': 'bash scripts/health-check.sh',
    'performance-test': 'node scripts/performance-monitor.js',
    'monitor': 'node scripts/monitoring-service.js',
    'logs': 'tail -f logs/api.log'
  },
  dependencies: {
    'axios': '^1.6.2',
    'winston': '^3.11.0',
    'nodemailer': '^6.9.7',
    '@slack/web-api': '^6.9.0'
  },
  devDependencies: {
    'pm2': '^5.3.0'
  }
};

fs.writeFileSync('monitoring/package.json', JSON.stringify(monitoringPackage, null, 2));
console.log('Created monitoring package.json');

// Create monitoring service
const monitoringService = `const winston = require('winston');
const nodemailer = require('nodemailer');
const axios = require('axios');

// Configure logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({
      filename: 'logs/api.log',
      maxsize: 10485760, // 10MB
      maxFiles: 5
    })
  ]
});

// Configure email notifications
const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Alert thresholds
const thresholds = {
  errorRate: 0.05, // 5%
  responseTime: 1000, // 1 second
  uptime: 0.95 // 95%
};

// Metrics storage
let metrics = {
  totalRequests: 0,
  errorCount: 0,
  responseTimes: [],
  lastCheck: new Date()
};

// Monitoring functions
async function checkHealth() {
  try {
    const response = await axios.get('\${process.env.API_BASE_URL}/api/v1/health', {
      headers: {
        'X-API-Key': process.env.API_KEY,
        'X-API-Secret': process.env.API_SECRET
      },
      timeout: 5000
    });
    
    logger.info('Health check passed', {
      status: response.status,
      responseTime: response.headers['x-response-time']
    });
    
    return { healthy: true, responseTime: response.headers['x-response-time'] };
  } catch (error) {
    logger.error('Health check failed', { error: error.message });
    return { healthy: false, error: error.message };
  }
}

function calculateMetrics() {
  const errorRate = metrics.totalRequests > 0 ? metrics.errorCount / metrics.totalRequests : 0;
  const avgResponseTime = metrics.responseTimes.length > 0 
    ? metrics.responseTimes.reduce((a, b) => a + b, 0) / metrics.responseTimes.length 
    : 0;
  
  return {
    errorRate,
    avgResponseTime,
    totalRequests: metrics.totalRequests,
    errorCount: metrics.errorCount
  };
}

async function sendAlert(type, message, metrics) {
  const alertData = {
    type,
    message,
    timestamp: new Date(),
    metrics,
    environment: process.env.NODE_ENV
  };
  
  logger.warn('Alert triggered', alertData);
  
  // Send email alert
  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: process.env.ALERT_EMAIL,
      subject: \`[\${type.toUpperCase()}] India Address API Alert\`,
      html: \`
        <h2>\${type.toUpperCase()} Alert</h2>
        <p><strong>Message:</strong> \${message}</p>
        <p><strong>Time:</strong> \${new Date().toLocaleString()}</p>
        <h3>Metrics:</h3>
        <ul>
          <li>Error Rate: \${(metrics.errorRate * 100).toFixed(2)}%</li>
          <li>Avg Response Time: \${metrics.avgResponseTime.toFixed(2)}ms</li>
          <li>Total Requests: \${metrics.totalRequests}</li>
          <li>Error Count: \${metrics.errorCount}</li>
        </ul>
      \`
    });
  } catch (error) {
    logger.error('Failed to send alert email', { error: error.message });
  }
  
  // Send Slack notification
  if (process.env.SLACK_WEBHOOK_URL) {
    try {
      await axios.post(process.env.SLACK_WEBHOOK_URL, {
        text: \`[\${type.toUpperCase()}] India Address API Alert\`,
        attachments: [{
          color: type === 'critical' ? 'danger' : 'warning',
          fields: [
            { title: 'Message', value: message, short: false },
            { title: 'Error Rate', value: \`\${(metrics.errorRate * 100).toFixed(2)}%\`, short: true },
            { title: 'Avg Response Time', value: \`\${metrics.avgResponseTime.toFixed(2)}ms\`, short: true },
            { title: 'Total Requests', value: metrics.totalRequests.toString(), short: true }
          ]
        }]
      });
    } catch (error) {
      logger.error('Failed to send Slack notification', { error: error.message });
    }
  }
}

async function runMonitoring() {
  logger.info('Starting monitoring service');
  
  // Run health check
  const healthResult = await checkHealth();
  
  if (!healthResult.healthy) {
    await sendAlert('critical', 'Health check failed', calculateMetrics());
    return;
  }
  
  // Update metrics
  metrics.totalRequests++;
  if (healthResult.responseTime) {
    metrics.responseTimes.push(parseInt(healthResult.responseTime));
    // Keep only last 1000 response times
    if (metrics.responseTimes.length > 1000) {
      metrics.responseTimes = metrics.responseTimes.slice(-1000);
    }
  }
  
  // Check thresholds
  const currentMetrics = calculateMetrics();
  
  if (currentMetrics.errorRate > thresholds.errorRate) {
    await sendAlert('warning', 'Error rate threshold exceeded', currentMetrics);
  }
  
  if (currentMetrics.avgResponseTime > thresholds.responseTime) {
    await sendAlert('warning', 'Response time threshold exceeded', currentMetrics);
  }
  
  logger.info('Monitoring cycle completed', currentMetrics);
}

// Start monitoring service
if (require.main === module) {
  setInterval(runMonitoring, 60000); // Run every minute
  runMonitoring(); // Run immediately
}

module.exports = { runMonitoring, checkHealth, sendAlert };
`;

fs.writeFileSync('monitoring/monitoring-service.js', monitoringService);
console.log('Created monitoring service');

// Create PM2 configuration for production
const pm2Config = {
  apps: [
    {
      name: 'api-monitoring',
      script: 'monitoring/monitoring-service.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production'
      },
      error_file: 'logs/monitoring-error.log',
      out_file: 'logs/monitoring-out.log',
      log_file: 'logs/monitoring-combined.log',
      time: true
    }
  ]
};

fs.writeFileSync('ecosystem.config.json', JSON.stringify(pm2Config, null, 2));
console.log('Created PM2 configuration');

console.log('\n=== Monitoring Setup Complete ===');
console.log('Components created:');
console.log('- Health check script');
console.log('- Performance monitoring');
console.log('- Logging configuration');
console.log('- Alert system');
console.log('- PM2 configuration');
console.log('\nTo start monitoring:');
console.log('cd monitoring && npm install');
console.log('npm run health-check');
console.log('npm run performance-test');
console.log('pm2 start ecosystem.config.json');
