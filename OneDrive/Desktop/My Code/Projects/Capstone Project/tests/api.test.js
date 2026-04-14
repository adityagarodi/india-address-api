const axios = require('axios');

// Test configuration
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api/v1';
const TEST_API_KEY = process.env.TEST_API_KEY || 'test_api_key';
const TEST_API_SECRET = process.env.TEST_API_SECRET || 'test_api_secret';

// Test client setup
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'X-API-Key': TEST_API_KEY,
    'X-API-Secret': TEST_API_SECRET,
    'Content-Type': 'application/json'
  }
});

// Test utilities
const expect = (actual) => ({
  toBe: (expected) => {
    if (actual !== expected) {
      throw new Error(`Expected ${expected}, but got ${actual}`);
    }
  },
  toEqual: (expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`Expected ${JSON.stringify(expected)}, but got ${JSON.stringify(actual)}`);
    }
  },
  toBeDefined: () => {
    if (actual === undefined) {
      throw new Error('Expected value to be defined');
    }
  },
  toBeNull: () => {
    if (actual !== null) {
      throw new Error('Expected value to be null');
    }
  },
  toBeTruthy: () => {
    if (!actual) {
      throw new Error('Expected value to be truthy');
    }
  },
  toContain: (expected) => {
    if (!actual.includes(expected)) {
      throw new Error(`Expected ${actual} to contain ${expected}`);
    }
  }
});

// Test runner
class TestRunner {
  constructor() {
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
  }

  test(name, testFn) {
    this.tests.push({ name, testFn });
  }

  async run() {
    console.log('=== API Test Suite ===\n');
    
    for (const test of this.tests) {
      try {
        console.log(`Running: ${test.name}`);
        await test.testFn();
        console.log(`  PASSED\n`);
        this.passed++;
      } catch (error) {
        console.log(`  FAILED: ${error.message}\n`);
        this.failed++;
      }
    }

    console.log(`=== Test Results ===`);
    console.log(`Passed: ${this.passed}`);
    console.log(`Failed: ${this.failed}`);
    console.log(`Total: ${this.tests.length}`);
    
    return this.failed === 0;
  }
}

// Create test runner
const runner = new TestRunner();

// API Tests
runner.test('Health Check Endpoint', async () => {
  const response = await apiClient.get('/health');
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.status).toBe('OK');
  expect(response.data.services).toBeDefined();
});

runner.test('API Documentation Endpoint', async () => {
  const response = await apiClient.get('/');
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.data.name).toBe('India Address Data API');
  expect(response.data.data.endpoints).toBeDefined();
});

runner.test('Get All States', async () => {
  const response = await apiClient.get('/address/states');
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.data).toBeDefined();
  expect(Array.isArray(response.data.data)).toBe(true);
  expect(response.data.count).toBeDefined();
  expect(response.data.count).toBeGreaterThan(0);
});

runner.test('Get Districts by State', async () => {
  // First get a state
  const statesResponse = await apiClient.get('/address/states');
  const firstState = statesResponse.data.data[0];
  expect(firstState).toBeDefined();
  
  // Get districts for that state
  const response = await apiClient.get(`/address/districts/${firstState.id}`);
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.data).toBeDefined();
  expect(Array.isArray(response.data.data)).toBe(true);
});

runner.test('Get Sub-Districts by District', async () => {
  // Get a state first
  const statesResponse = await apiClient.get('/address/states');
  const firstState = statesResponse.data.data[0];
  
  // Get districts
  const districtsResponse = await apiClient.get(`/address/districts/${firstState.id}`);
  const firstDistrict = districtsResponse.data.data[0];
  expect(firstDistrict).toBeDefined();
  
  // Get sub-districts
  const response = await apiClient.get(`/address/subdistricts/${firstDistrict.id}`);
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.data).toBeDefined();
  expect(Array.isArray(response.data.data)).toBe(true);
});

runner.test('Get Villages by Sub-District', async () => {
  // Navigate through hierarchy
  const statesResponse = await apiClient.get('/address/states');
  const firstState = statesResponse.data.data[0];
  
  const districtsResponse = await apiClient.get(`/address/districts/${firstState.id}`);
  const firstDistrict = districtsResponse.data.data[0];
  
  const subdistrictsResponse = await apiClient.get(`/address/subdistricts/${firstDistrict.id}`);
  const firstSubdistrict = subdistrictsResponse.data.data[0];
  expect(firstSubdistrict).toBeDefined();
  
  // Get villages
  const response = await apiClient.get(`/address/villages/${firstSubdistrict.id}`);
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.data).toBeDefined();
  expect(Array.isArray(response.data.data)).toBe(true);
});

runner.test('Search Villages', async () => {
  const response = await apiClient.get('/address/search?q=Delhi&limit=5');
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.query).toBe('Delhi');
  expect(response.data.results).toBeDefined();
});

runner.test('Autocomplete Suggestions', async () => {
  const response = await apiClient.get('/address/autocomplete?q=Delhi&limit=5');
  expect(response.status).toBe(200);
  expect(response.data.success).toBe(true);
  expect(response.data.query).toBe('Delhi');
  expect(response.data.suggestions).toBeDefined();
  expect(Array.isArray(response.data.suggestions)).toBe(true);
});

runner.test('Rate Limiting Headers', async () => {
  const response = await apiClient.get('/address/states');
  expect(response.headers['x-ratelimit-limit']).toBeDefined();
  expect(response.headers['x-ratelimit-remaining']).toBeDefined();
  expect(response.headers['x-ratelimit-reset']).toBeDefined();
});

runner.test('Response Format Consistency', async () => {
  const response = await apiClient.get('/address/states');
  expect(response.data.success).toBe(true);
  expect(response.data.meta).toBeDefined();
  expect(response.data.meta.requestId).toBeDefined();
  expect(response.data.meta.responseTime).toBeDefined();
  expect(response.data.meta.rateLimit).toBeDefined();
});

runner.test('Error Handling - Invalid Endpoint', async () => {
  try {
    await apiClient.get('/invalid-endpoint');
  } catch (error) {
    expect(error.response.status).toBe(404);
    expect(error.response.data.success).toBe(false);
    expect(error.response.data.error).toBe('NOT_FOUND');
  }
});

runner.test('Error Handling - Invalid Query', async () => {
  try {
    await apiClient.get('/address/search?q=');
  } catch (error) {
    expect(error.response.status).toBe(400);
    expect(error.response.data.success).toBe(false);
    expect(error.response.data.error).toBe('INVALID_QUERY');
  }
});

// Performance Tests
runner.test('Response Time - States Endpoint', async () => {
  const startTime = Date.now();
  const response = await apiClient.get('/address/states');
  const endTime = Date.now();
  const responseTime = endTime - startTime;
  
  expect(response.status).toBe(200);
  expect(responseTime).toBeLessThan(1000); // Should be under 1 second
  expect(response.data.meta.responseTime).toBeLessThan(1000);
});

runner.test('Response Time - Search Endpoint', async () => {
  const startTime = Date.now();
  const response = await apiClient.get('/address/search?q=Delhi&limit=10');
  const endTime = Date.now();
  const responseTime = endTime - startTime;
  
  expect(response.status).toBe(200);
  expect(responseTime).toBeLessThan(500); // Should be under 500ms for search
});

// Data Validation Tests
runner.test('State Data Structure', async () => {
  const response = await apiClient.get('/address/states');
  const firstState = response.data.data[0];
  
  expect(firstState.id).toBeDefined();
  expect(firstState.name).toBeDefined();
  expect(typeof firstState.name).toBe('string');
  expect(firstState.name.length).toBeGreaterThan(0);
});

runner.test('Village Data Structure', async () => {
  // Get a village through search
  const response = await apiClient.get('/address/search?q=Delhi&limit=1&type=village');
  
  if (response.data.results.villages && response.data.results.villages.length > 0) {
    const village = response.data.results.villages[0];
    expect(village.id).toBeDefined();
    expect(village.name).toBeDefined();
    expect(village.subDistrict).toBeDefined();
    expect(village.district).toBeDefined();
    expect(village.state).toBeDefined();
    expect(village.country).toBe('India');
  }
});

// Authentication Tests
runner.test('Missing API Key', async () => {
  const clientWithoutKey = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json'
    }
  });
  
  try {
    await clientWithoutKey.get('/address/states');
  } catch (error) {
    expect(error.response.status).toBe(401);
    expect(error.response.data.success).toBe(false);
    expect(error.response.data.error).toBe('INVALID_API_KEY');
  }
});

// Run all tests
async function runTests() {
  console.log('Starting API Test Suite...\n');
  console.log(`API Base URL: ${API_BASE_URL}\n`);
  
  const success = await runner.run();
  
  if (success) {
    console.log('\n=== All Tests Passed! ===');
    process.exit(0);
  } else {
    console.log('\n=== Some Tests Failed! ===');
    process.exit(1);
  }
}

// Export for use in other files
module.exports = { runner, runTests };

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}
