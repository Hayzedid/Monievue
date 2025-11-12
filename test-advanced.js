import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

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

async function testHealthScore(userId) {
  try {
    const response = await axios.get(`${API_BASE}/advanced/health-score/${userId}`);
    success('Health Score calculated');
    log('Financial Health Score', {
      score: response.data.data.healthScore,
      level: response.data.data.scoreLevel,
      insights: response.data.data.insights,
    });
    return response.data.data;
  } catch (err) {
    error(`Failed to calculate health score: ${err.response?.data?.error || err.message}`);
  }
}

async function testCashflowWarning(userId) {
  try {
    const response = await axios.get(`${API_BASE}/advanced/cashflow-warning/${userId}`);
    success('Cashflow Warning generated');
    log('Cashflow Prediction', {
      riskLevel: response.data.data.riskLevel,
      predictedBalance: response.data.data.predictedBalance,
      daysUntilLowBalance: response.data.data.daysUntilLowBalance,
      upcomingBills: response.data.data.upcomingBills,
      warning: response.data.data.warning,
    });
    return response.data.data;
  } catch (err) {
    error(`Failed to generate cashflow warning: ${err.response?.data?.error || err.message}`);
  }
}

async function testSavingsSuggestion(userId) {
  try {
    const response = await axios.get(`${API_BASE}/advanced/savings-suggestion/${userId}`);
    success('Savings Suggestion generated');
    log('Dynamic Savings Suggestion', {
      dailySavings: response.data.data.dailySavings,
      weeklySavings: response.data.data.weeklySavings,
      monthlySavings: response.data.data.monthlySavings,
      suggestion: response.data.data.suggestion,
      breakdown: response.data.data.breakdown,
    });
    return response.data.data;
  } catch (err) {
    error(`Failed to generate savings suggestion: ${err.response?.data?.error || err.message}`);
  }
}

async function testSavingsGoal(userId) {
  try {
    const targetDate = new Date();
    targetDate.setMonth(targetDate.getMonth() + 3); // 3 months from now

    const response = await axios.post(`${API_BASE}/advanced/savings-goal/${userId}`, {
      targetAmount: 500000,
      targetDate: targetDate.toISOString(),
    });

    success('Savings Goal generated');
    log('Savings Goal', {
      targetAmount: response.data.data.targetAmount,
      dailyRequired: response.data.data.dailyRequired,
      weeklyRequired: response.data.data.weeklyRequired,
      isAchievable: response.data.data.isAchievable,
      motivation: response.data.data.motivation,
    });
    return response.data.data;
  } catch (err) {
    error(`Failed to generate savings goal: ${err.response?.data?.error || err.message}`);
  }
}

async function testEventSpending(userId) {
  try {
    const response = await axios.get(`${API_BASE}/advanced/event-spending/${userId}`);
    success('Event Spending analyzed');
    log('Impact Tracker - Event Spending', {
      totalEventSpending: response.data.data.totalEventSpending,
      eventCount: response.data.data.eventSpending.length,
      insight: response.data.data.insight,
      monthComparison: response.data.data.monthComparison,
    });
    return response.data.data;
  } catch (err) {
    error(`Failed to analyze event spending: ${err.response?.data?.error || err.message}`);
  }
}

async function testEventTrends(userId) {
  try {
    const response = await axios.get(`${API_BASE}/advanced/event-trends/${userId}`);
    success('Event Spending Trends retrieved');
    log('Event Spending Trends', {
      trend: response.data.data.trend,
      trendAmount: response.data.data.trendAmount,
      monthlyTrend: response.data.data.monthlyTrend,
    });
    return response.data.data;
  } catch (err) {
    error(`Failed to get event trends: ${err.response?.data?.error || err.message}`);
  }
}

async function testFullReport(userId) {
  try {
    const response = await axios.get(`${API_BASE}/advanced/full-report/${userId}`);
    success('Full Report generated');
    log('Comprehensive Financial Report', {
      healthScore: response.data.data.healthScore,
      cashflow: {
        riskLevel: response.data.data.cashflow.riskLevel,
        predictedBalance: response.data.data.cashflow.predictedBalance,
      },
      savings: {
        monthlySavings: response.data.data.savings.monthlySavings,
        dailySavings: response.data.data.savings.dailySavings,
      },
      events: {
        totalEventSpending: response.data.data.events.totalEventSpending,
      },
      summary: response.data.data.summary,
    });
    return response.data.data;
  } catch (err) {
    error(`Failed to generate full report: ${err.response?.data?.error || err.message}`);
  }
}

async function runAdvancedTests() {
  console.log(`\n${colors.yellow}Starting Advanced AI Features Tests...${colors.reset}\n`);

  try {
    // Get a test user (use the one from previous test or create new)
    console.log(`${colors.blue}Fetching test user...${colors.reset}`);
    const userResponse = await axios.post(`${API_BASE}/users/register`, {
      email: `testuser${Date.now()}@example.com`,
      firstName: 'AI',
      lastName: 'Tester',
    });

    testUserId = userResponse.data.data._id;
    success(`Test user created: ${testUserId}`);

    // Seed transactions
    console.log(`\n${colors.blue}Seeding mock transactions...${colors.reset}`);
    await axios.post(`${API_BASE}/test/seed-transactions/${testUserId}`);
    success('Mock transactions seeded');

    // Test 1: Health Score
    console.log(`\n${colors.blue}Test 1: Financial Health Score${colors.reset}`);
    await testHealthScore(testUserId);

    // Test 2: Cashflow Warning
    console.log(`\n${colors.blue}Test 2: Predictive Cashflow Warning${colors.reset}`);
    await testCashflowWarning(testUserId);

    // Test 3: Savings Suggestion
    console.log(`\n${colors.blue}Test 3: Dynamic Savings Suggestion${colors.reset}`);
    await testSavingsSuggestion(testUserId);

    // Test 4: Savings Goal
    console.log(`\n${colors.blue}Test 4: Savings Goal${colors.reset}`);
    await testSavingsGoal(testUserId);

    // Test 5: Event Spending
    console.log(`\n${colors.blue}Test 5: Impact Tracker - Event Spending${colors.reset}`);
    await testEventSpending(testUserId);

    // Test 6: Event Trends
    console.log(`\n${colors.blue}Test 6: Event Spending Trends${colors.reset}`);
    await testEventTrends(testUserId);

    // Test 7: Full Report
    console.log(`\n${colors.blue}Test 7: Comprehensive Full Report${colors.reset}`);
    await testFullReport(testUserId);

    console.log(`\n${colors.green}All advanced AI tests completed!${colors.reset}`);
    process.exit(0);
  } catch (err) {
    console.error(`\n${colors.red}Test suite failed${colors.reset}`);
    process.exit(1);
  }
}

// Wait for server to be ready, then run tests
setTimeout(runAdvancedTests, 2000);
