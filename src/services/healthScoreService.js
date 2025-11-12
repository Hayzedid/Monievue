import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const calculateFinancialHealthScore = (metrics) => {
  let score = 50; // base score

  // Savings ratio (0-25 points)
  // Target: 20% savings
  const savingsScore = Math.min(25, (metrics.savingsRatio / 20) * 25);
  score += savingsScore;

  // Spending consistency (0-20 points)
  // Lower variance = more consistent
  score += metrics.consistencyScore * 0.2;

  // Overdraft risk (0-15 points)
  // Penalize overdrafts heavily
  const overdraftPenalty = Math.min(15, metrics.overdrafts * 5);
  score -= overdraftPenalty;

  // Late fees (0-10 points)
  // Penalize late fees
  const lateFeesPenalty = Math.min(10, metrics.lateFees * 3);
  score -= lateFeesPenalty;

  // Income stability (0-15 points)
  // Regular deposits indicate stable income
  const totalDeposits = metrics.regularDeposits + metrics.irregularDeposits;
  if (totalDeposits > 0) {
    const stabilityRatio = (metrics.regularDeposits / totalDeposits) * 100;
    score += Math.min(15, (stabilityRatio / 100) * 15);
  }

  // Average balance health (0-15 points)
  // Having a buffer is good
  if (metrics.totalIncome > 0) {
    const bufferRatio = (metrics.averageBalance / metrics.totalIncome) * 100;
    // Target: 30% of monthly income as buffer
    const bufferScore = Math.min(15, (bufferRatio / 30) * 15);
    score += bufferScore;
  }

  // Cap score between 0-100
  return Math.max(0, Math.min(100, Math.round(score)));
};

export const generateHealthScoreInsights = async (score, metrics, personality) => {
  const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

  const scoreLevel = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Needs Work';

  const prompt = `You are a friendly financial advisor. Based on this financial health score, provide THREE specific, actionable steps to improve it.

Financial Health Score: ${score}/100 (${scoreLevel})
Money Personality: ${personality}
Savings Ratio: ${metrics.savingsRatio}%
Consistency Score: ${metrics.consistencyScore}/100
Overdrafts: ${metrics.overdrafts}
Late Fees: ${metrics.lateFees}
Average Balance: ₦${metrics.averageBalance.toLocaleString()}

Format your response as:
1. [First action with specific number/amount]
2. [Second action with specific number/amount]
3. [Third action with specific number/amount]

Use Nigerian English and be encouraging. Make it practical and achievable.`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return generateFallbackHealthInsights(score, metrics);
  }
};

const generateFallbackHealthInsights = (score, metrics) => {
  if (score >= 80) {
    return `1. Maintain your savings discipline - you're on track! Keep saving at least ${metrics.savingsRatio}% of income.
2. Build an emergency fund of 3-6 months of expenses (currently ₦${(metrics.averageBalance * 3).toLocaleString()}).
3. Consider investing your surplus - explore low-risk options like money market funds.`;
  } else if (score >= 60) {
    return `1. Increase your savings ratio from ${metrics.savingsRatio}% to at least 20% of income.
2. Review your spending in high-category areas and cut non-essentials by 10%.
3. Set up automatic transfers of ₦${Math.round(metrics.totalIncome * 0.1).toLocaleString()} weekly to savings.`;
  } else if (score >= 40) {
    return `1. Create a budget and track every expense for the next 30 days.
2. Reduce overdrafts by setting up low-balance alerts at ₦${Math.round(metrics.averageBalance * 0.2).toLocaleString()}.
3. Build a starter emergency fund of ₦${Math.round(metrics.totalIncome * 0.5).toLocaleString()}.`;
  } else {
    return `1. URGENT: Review all subscriptions and recurring charges - cancel what you don't use.
2. Set a daily spending limit of ₦${Math.round(metrics.totalIncome / 30).toLocaleString()}.
3. Seek help from a financial advisor or use a budgeting app to track spending.`;
  }
};
