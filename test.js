import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

const log = (title, data) => {
  console.log(`\n${colors.blue}=== ${title} ===${colors.reset}`);
  console.log(JSON.stringify(data, null, 2));
};

const success = (msg) => console.log(`${colors.green}${msg}${colors.reset}`);
const error = (msg) => console.log(`${colors.red}${msg}${colors.reset}`);

let testUserId = null;

// Test 1: Register User
async function testRegisterUser() {
  try {
    const response = await axios.post(`${API_BASE}/users/register`, {
      email: `testuser${Date.now()}@example.com`,
      firstName: 'John',
      lastName: 'Doe',
    });

    testUserId = response.data.data._id;
    success(`User registered: ${testUserId}`);
    log('User Data', response.data.data);
    return testUserId;
  } catch (err) {
    error(`Failed to register user: ${err.response?.data?.error || err.message}`);
    throw err;
  }
}

// Test 2: Get User
async function testGetUser(userId) {
  try {
    const response = await axios.get(`${API_BASE}/users/${userId}`);
    success('User fetched');
    log('User Profile', response.data.data);
  } catch (err) {
    error(`Failed to get user: ${err.response?.data?.error || err.message}`);
  }
}

// Test 3: Insert Mock Transactions (via API endpoint)
async function testInsertMockTransactions(userId) {
  try {
    const response = await axios.post(`${API_BASE}/test/seed-transactions/${userId}`);
    success(`Inserted ${response.data.data.inserted} mock transactions`);
    log('Mock Transactions', response.data.data.transactions.slice(0, 3));
  } catch (err) {
    error(`Failed to insert mock transactions: ${err.response?.data?.error || err.message}`);
    // Continue anyway - we can still test insights
  }
}

// Test 4: Generate Insights
async function testGenerateInsights(userId) {
  try {
    const response = await axios.get(`${API_BASE}/analytics/insights/${userId}`);
    success('Insights generated successfully');
    log('Financial Insights', response.data.data);
    return response.data.data;
  } catch (err) {
    error(`Failed to generate insights: ${err.response?.data?.error || err.message}`);
    throw err;
  }
}

// Test 5: Get Spending by Category
async function testGetSpending(userId) {
  try {
    const response = await axios.get(`${API_BASE}/analytics/spending/${userId}`);
    success('Spending data retrieved');
    log('Spending by Category', response.data.data);
  } catch (err) {
    error(`Failed to get spending: ${err.response?.data?.error || err.message}`);
  }
}

// Test 6: Get Transactions
async function testGetTransactions(userId) {
  try {
    const response = await axios.get(`${API_BASE}/analytics/transactions/${userId}`);
    success('Transactions retrieved');
    log('Transactions', {
      count: response.data.data.count,
      sample: response.data.data.transactions.slice(0, 3),
    });
  } catch (err) {
    error(`Failed to get transactions: ${err.response?.data?.error || err.message}`);
  }
}

// Test 7: Get Insight History
async function testGetInsightHistory(userId) {
  try {
    const response = await axios.get(`${API_BASE}/analytics/history/${userId}`);
    success('Insight history retrieved');
    log('Insight History', response.data.data);
  } catch (err) {
    error(`Failed to get insight history: ${err.response?.data?.error || err.message}`);
  }
}

// Main test runner
async function runTests() {
  console.log(`\n${colors.yellow}Starting Backend Tests...${colors.reset}\n`);

  try {
    // Test 1: Register user
    console.log(`${colors.blue}Step 1: Register User${colors.reset}`);
    await testRegisterUser();

    // Test 2: Get user
    console.log(`\n${colors.blue}Step 2: Get User${colors.reset}`);
    await testGetUser(testUserId);

    // Test 3: Insert mock transactions
    console.log(`\n${colors.blue}Step 3: Insert Mock Transactions${colors.reset}`);
    await testInsertMockTransactions(testUserId);

    // Test 4: Generate insights
    console.log(`\n${colors.blue}Step 4: Generate Financial Insights${colors.reset}`);
    const insights = await testGenerateInsights(testUserId);

    // Test 5: Get spending
    console.log(`\n${colors.blue}Step 5: Get Spending by Category${colors.reset}`);
    await testGetSpending(testUserId);

    // Test 6: Get transactions
    console.log(`\n${colors.blue}Step 6: Get Transactions${colors.reset}`);
    await testGetTransactions(testUserId);

    // Test 7: Get insight history
    console.log(`\n${colors.blue}Step 7: Get Insight History${colors.reset}`);
    await testGetInsightHistory(testUserId);

    console.log(`\n${colors.green}All tests completed!${colors.reset}`);
    console.log(`\n${colors.yellow}Summary:${colors.reset}`);
    console.log(`- User ID: ${testUserId}`);
    console.log(`- Money Personality: ${insights.personality}`);
    console.log(`- Credit Score: ${insights.creditScore}/1000`);
    console.log(`- Savings Ratio: ${insights.metrics.savingsRatio}%`);

    process.exit(0);
  } catch (err) {
    console.error(`\n${colors.red}Test suite failed${colors.reset}`);
    process.exit(1);
  }
}

// Wait for server to be ready, then run tests
setTimeout(runTests, 2000);
