const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('=== India Address API Production Deployment ===');
console.log('Starting automated deployment process...');

// Function to execute commands safely
function runCommand(command, description) {
  console.log(`\n${description}...`);
  try {
    const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
    console.log('Success!');
    return output;
  } catch (error) {
    console.error('Error:', error.message);
    return null;
  }
}

// Create Vercel configuration for production
function createVercelConfig() {
  const config = {
    version: 2,
    name: 'india-address-api',
    builds: [
      {
        src: 'api/**/*.js',
        use: '@vercel/node'
      },
      {
        src: 'frontend/package.json',
        use: '@vercel/static-build',
        config: {
          distDir: 'dist'
        }
      }
    ],
    routes: [
      {
        src: '/api/(.*)',
        dest: '/api/$1'
      },
      {
        src: '/(.*)',
        dest: '/frontend/$1'
      }
    ],
    env: {
      DATABASE_URL: '@database_url',
      REDIS_URL: '@redis_url',
      JWT_SECRET: '@jwt_secret',
      JWT_REFRESH_SECRET: '@jwt_refresh_secret',
      ADMIN_EMAIL: '@admin_email',
      ADMIN_PASSWORD_HASH: '@admin_password_hash',
      FRONTEND_URL: '@frontend_url',
      ADMIN_URL: '@admin_url'
    },
    functions: {
      'api/**/*.js': {
        maxDuration: 30
      }
    },
    regions: ['sin1'],
    framework: null
  };
  
  fs.writeFileSync('vercel.json', JSON.stringify(config, null, 2));
  console.log('Created Vercel configuration');
}

// Create demo client Vercel configuration
function createDemoConfig() {
  const config = {
    name: 'india-address-api-demo',
    version: 2,
    builds: [
      {
        src: 'package.json',
        use: '@vercel/static-build',
        config: {
          distDir: 'dist'
        }
      }
    ],
    routes: [
      {
        src: '/(.*)',
        dest: '/index.html'
      }
    ],
    env: {
      VITE_API_URL: '@demo_api_url',
      VITE_API_KEY: '@demo_api_key'
    },
    framework: 'vite',
    regions: ['sin1']
  };
  
  if (!fs.existsSync('demo-client')) {
    console.log('Demo client directory not found, skipping demo config');
    return;
  }
  
  fs.writeFileSync('demo-client/vercel.json', JSON.stringify(config, null, 2));
  console.log('Created demo client Vercel configuration');
}

// Main deployment process
async function deploy() {
  try {
    // Step 1: Create Vercel configurations
    console.log('\n=== Step 1: Creating Deployment Configurations ===');
    createVercelConfig();
    createDemoConfig();
    
    // Step 2: Install dependencies
    console.log('\n=== Step 2: Installing Dependencies ===');
    runCommand('npm install', 'Installing root dependencies');
    runCommand('cd frontend && npm install', 'Installing frontend dependencies');
    
    // Step 3: Build frontend
    console.log('\n=== Step 3: Building Frontend ===');
    runCommand('cd frontend && npm run build', 'Building frontend application');
    
    // Step 4: Build demo client
    if (fs.existsSync('demo-client')) {
      console.log('\n=== Step 4: Building Demo Client ===');
      runCommand('cd demo-client && npm install', 'Installing demo client dependencies');
      runCommand('cd demo-client && npm run build', 'Building demo client application');
    }
    
    // Step 5: Create deployment information
    console.log('\n=== Step 5: Creating Deployment Information ===');
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      project: 'India Address Data API',
      version: '1.0.0',
      components: {
        api: {
          name: 'API Server',
          technology: 'Node.js + Express + Prisma',
          endpoints: [
            '/api/v1/auth/*',
            '/api/v1/address/*',
            '/api/v1/users/*',
            '/api/v1/admin/*'
          ]
        },
        frontend: {
          name: 'B2B Client Portal',
          technology: 'React.js + Vite + Tailwind CSS',
          features: [
            'User Registration/Login',
            'API Key Management',
            'Usage Analytics',
            'Subscription Management'
          ]
        },
        admin: {
          name: 'Admin Panel',
          technology: 'React.js + Recharts',
          features: [
            'User Management',
            'System Analytics',
            'Data Browser',
            'Performance Monitoring'
          ]
        },
        demo: {
          name: 'Demo Client',
          technology: 'React.js + Vite',
          purpose: 'API showcase for B2B clients',
          features: [
            'Address Autocomplete',
            'Real-time Search',
            'Integration Examples'
          ]
        }
      },
      deployment: {
        platform: 'Vercel',
        architecture: 'Serverless Functions + Static Hosting',
        database: 'NeonDB (PostgreSQL)',
        cache: 'Upstash Redis',
        status: 'Ready for deployment'
      },
      nextSteps: [
        'Set up Vercel environment variables',
        'Deploy to Vercel using vercel --prod',
        'Configure custom domains',
        'Set up monitoring and alerting',
        'Test all API endpoints',
        'Run smoke tests on demo client'
      ]
    };
    
    fs.writeFileSync('DEPLOYMENT_INFO.json', JSON.stringify(deploymentInfo, null, 2));
    
    console.log('\n=== Deployment Preparation Complete ===');
    console.log('The project is ready for deployment to Vercel!');
    console.log('\nTo deploy, run:');
    console.log('1. vercel login');
    console.log('2. vercel --prod');
    console.log('\nEnvironment variables needed in Vercel:');
    console.log('- DATABASE_URL (NeonDB connection string)');
    console.log('- REDIS_URL (Upstash Redis connection string)');
    console.log('- JWT_SECRET (minimum 32 characters)');
    console.log('- JWT_REFRESH_SECRET (minimum 32 characters)');
    console.log('- ADMIN_EMAIL (admin email address)');
    console.log('- ADMIN_PASSWORD_HASH (bcrypt hash of admin password)');
    console.log('- FRONTEND_URL (https://villageapi.com)');
    console.log('- ADMIN_URL (https://admin.villageapi.com)');
    
    console.log('\nDemo client environment variables:');
    console.log('- VITE_API_URL (https://api.villageapi.com/v1)');
    console.log('- VITE_API_KEY (demo API key for public access)');
    
  } catch (error) {
    console.error('Deployment preparation failed:', error);
    process.exit(1);
  }
}

// Run deployment
deploy();
