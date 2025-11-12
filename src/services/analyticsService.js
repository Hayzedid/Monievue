import Transaction from '../models/Transaction.js';
import User from '../models/User.js';

export const calculateFinancialMetrics = async (userId, days = 90) => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const transactions = await Transaction.find(
    {
    userId,
    date: { $gte: startDate },
  }
);

  const income = transactions
    .filter((t) => t.type === 'credit')
    .reduce((sum, t) => sum + t.amount, 0);

  const spending = transactions
    .filter((t) => t.type === 'debit')
    .reduce((sum, t) => sum + t.amount, 0);

  const savings = income - spending;
  const savingsRatio = income > 0 ? (savings / income) * 100 : 0;

  // Spending by category
  const spendingByCategory = {};
  transactions
    .filter((t) => t.type === 'debit')
    .forEach((t) => {
      spendingByCategory[t.category] = (spendingByCategory[t.category] || 0) + t.amount;
    });

  // Balance analysis
  const balances = transactions.map((t) => t.balance).filter((b) => b !== undefined);
  const averageBalance = balances.length > 0 ? balances.reduce((a, b) => a + b) / balances.length : 0;
  const minBalance = balances.length > 0 ? Math.min(...balances) : 0;
  const maxBalance = balances.length > 0 ? Math.max(...balances) : 0;

  // Overdrafts and fees
  const overdrafts = transactions.filter((t) => t.category === 'overdraft').length;
  const lateFees = transactions.filter((t) => t.category === 'fees').length;

  // Deposit consistency
  const deposits = transactions.filter((t) => t.type === 'credit' && t.category === 'salary');
  const regularDeposits = deposits.length;
  const irregularDeposits = transactions.filter((t) => t.type === 'credit' && t.category !== 'salary').length;

  // Consistency score (0-100)
  const consistencyScore = calculateConsistencyScore(deposits, days);

  return {
    totalIncome: income,
    totalSpending: spending,
    savingsAmount: savings,
    savingsRatio: Math.round(savingsRatio * 100) / 100,
    spendingByCategory,
    averageBalance: Math.round(averageBalance * 100) / 100,
    minBalance: Math.round(minBalance * 100) / 100,
    maxBalance: Math.round(maxBalance * 100) / 100,
    overdrafts,
    lateFees,
    regularDeposits,
    irregularDeposits,
    consistencyScore,
    transactionCount: transactions.length,
  };
};

const calculateConsistencyScore = (deposits, days) => {
  if (deposits.length === 0) return 0;

  const depositDates = deposits.map((d) => new Date(d.date).getTime()).sort((a, b) => a - b);

  if (depositDates.length < 2) return 50;

  const intervals = [];
  for (let i = 1; i < depositDates.length; i++) {
    intervals.push((depositDates[i] - depositDates[i - 1]) / (1000 * 60 * 60 * 24)); // days
  }

  const avgInterval = intervals.reduce((a, b) => a + b) / intervals.length;
  const variance = intervals.reduce((sum, interval) => sum + Math.pow(interval - avgInterval, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);

  // Lower std dev = more consistent
  const consistencyScore = Math.max(0, 100 - stdDev * 5);
  return Math.round(consistencyScore);
};

export const detectMoneyPersonality = (metrics) => {
  const { savingsRatio, spendingByCategory, overdrafts, lateFees, consistencyScore } = metrics;

  let personality = 'Balancer';
  let score = 0;

  // Planner: High savings, low overdrafts, consistent deposits
  const plannerScore = savingsRatio * 0.4 + (100 - overdrafts * 10) * 0.3 + consistencyScore * 0.3;

  // Spender: Low savings, high shopping/entertainment spending
  const spenderScore =
    (100 - savingsRatio) * 0.4 +
    ((spendingByCategory.shopping || 0) + (spendingByCategory.entertainment || 0)) * 0.3 +
    (100 - consistencyScore) * 0.3;

  // Minimalist: High savings, low spending, consistent
  const minimalistScore = savingsRatio * 0.4 + (100 - Object.values(spendingByCategory).reduce((a, b) => a + b, 0) / 100) * 0.3 + consistencyScore * 0.3;

  // Calculate which personality fits best
  const scores = {
    Planner: plannerScore,
    Spender: spenderScore,
    Minimalist: minimalistScore,
    Balancer: 50, // default middle ground
  };

  personality = Object.keys(scores).reduce((a, b) => (scores[a] > scores[b] ? a : b));

  return personality;
};

export const calculateCreditScore = (metrics) => {
  let score = 50; // base score (50/100)

  // Savings behavior (0-25 points)
  score += metrics.savingsRatio * 0.25;

  // Spending consistency (0-15 points)
  score += metrics.consistencyScore * 0.15;

  // Overdraft risk (-5 points per overdraft)
  score -= metrics.overdrafts * 5;

  // Late fees (-2.5 points per fee)
  score -= metrics.lateFees * 2.5;

  // Income stability (0-10 points)
  if (metrics.regularDeposits > 0) {
    score += Math.min(10, metrics.regularDeposits * 1);
  }

  // Cap between 0-100
  return Math.max(0, Math.min(100, Math.round(score)));
};
