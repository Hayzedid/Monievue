import Transaction from '../models/Transaction.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const predictCashflowWarning = async (userId, metrics) => {
  try {
    // Get last 90 days of transactions
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);

    const transactions = await Transaction.find({
      userId,
      date: { $gte: startDate },
    }).sort({ date: 1 });

    // Identify recurring bills
    const recurringBills = identifyRecurringBills(transactions);

    // Calculate daily burn rate
    const dailyBurnRate = calculateDailyBurnRate(metrics);

    // Predict next 7 days
    const prediction = predictNext7Days(metrics, recurringBills, dailyBurnRate);

    // Generate warning if needed
    if (prediction.riskLevel !== 'Low') {
      const warning = await generateCashflowWarning(prediction, metrics, recurringBills);
      return {
        riskLevel: prediction.riskLevel,
        predictedBalance: prediction.predictedBalance,
        daysUntilLowBalance: prediction.daysUntilLowBalance,
        upcomingBills: recurringBills.slice(0, 3),
        warning,
      };
    }

    return {
      riskLevel: 'Low',
      predictedBalance: prediction.predictedBalance,
      daysUntilLowBalance: null,
      upcomingBills: [],
      warning: null,
    };
  } catch (error) {
    console.error('Error predicting cashflow:', error);
    return {
      riskLevel: 'Unknown',
      error: error.message,
    };
  }
};

const identifyRecurringBills = (transactions) => {
  const billKeywords = ['bill', 'subscription', 'rent', 'electricity', 'water', 'internet', 'insurance', 'loan', 'fee'];
  const spendingByMerchant = {};

  // Group by merchant
  transactions
    .filter((t) => t.type === 'debit')
    .forEach((t) => {
      const merchant = t.merchant?.toLowerCase() || t.description?.toLowerCase() || '';
      const isBill = billKeywords.some((keyword) => merchant.includes(keyword));

      if (isBill) {
        if (!spendingByMerchant[merchant]) {
          spendingByMerchant[merchant] = [];
        }
        spendingByMerchant[merchant].push(t);
      }
    });

  // Identify recurring patterns
  const recurring = [];
  Object.entries(spendingByMerchant).forEach(([merchant, txns]) => {
    if (txns.length >= 2) {
      // Calculate average interval between transactions
      const dates = txns.map((t) => new Date(t.date).getTime()).sort((a, b) => a - b);
      const intervals = [];
      for (let i = 1; i < dates.length; i++) {
        intervals.push((dates[i] - dates[i - 1]) / (1000 * 60 * 60 * 24)); // days
      }

      const avgInterval = intervals.reduce((a, b) => a + b) / intervals.length;
      const avgAmount = txns.reduce((sum, t) => sum + t.amount, 0) / txns.length;

      // If interval is consistent (within 5 days), it's likely recurring
      if (avgInterval > 0 && avgInterval < 35) {
        recurring.push({
          merchant,
          amount: Math.round(avgAmount),
          interval: Math.round(avgInterval),
          lastDate: new Date(dates[dates.length - 1]),
          nextDueDate: new Date(dates[dates.length - 1] + avgInterval * 24 * 60 * 60 * 1000),
        });
      }
    }
  });

  return recurring.sort((a, b) => a.nextDueDate - b.nextDueDate);
};

const calculateDailyBurnRate = (metrics) => {
  // Average daily spending
  const days = 90;
  return metrics.totalSpending / days;
};

const predictNext7Days = (metrics, recurringBills, dailyBurnRate) => {
  const currentBalance = metrics.averageBalance;
  const upcomingBillsAmount = recurringBills
    .filter((bill) => {
      const daysUntilDue = (bill.nextDueDate - new Date()) / (1000 * 60 * 60 * 24);
      return daysUntilDue <= 7 && daysUntilDue > 0;
    })
    .reduce((sum, bill) => sum + bill.amount, 0);

  const projectedSpending = dailyBurnRate * 7 + upcomingBillsAmount;
  const predictedBalance = currentBalance - projectedSpending;

  // Determine risk level
  let riskLevel = 'Low';
  let daysUntilLowBalance = null;

  const lowBalanceThreshold = metrics.totalIncome * 0.1; // 10% of monthly income

  if (predictedBalance < lowBalanceThreshold) {
    riskLevel = 'High';
    // Calculate how many days until low balance
    const daysToLowBalance = (currentBalance - lowBalanceThreshold) / dailyBurnRate;
    daysUntilLowBalance = Math.max(0, Math.round(daysToLowBalance));
  } else if (predictedBalance < lowBalanceThreshold * 1.5) {
    riskLevel = 'Medium';
  }

  return {
    predictedBalance: Math.round(predictedBalance),
    riskLevel,
    daysUntilLowBalance,
  };
};

const generateCashflowWarning = async (prediction, metrics, recurringBills) => {
  const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

  const upcomingBillsText = recurringBills
    .slice(0, 3)
    .map((bill) => `${bill.merchant}: ₦${bill.amount.toLocaleString()}`)
    .join(', ');

  const prompt = `You are a friendly financial advisor warning a user about potential cashflow issues.

Current Balance: ₦${metrics.averageBalance.toLocaleString()}
Predicted Balance (7 days): ₦${prediction.predictedBalance.toLocaleString()}
Risk Level: ${prediction.riskLevel}
Days Until Low Balance: ${prediction.daysUntilLowBalance || 'N/A'}
Upcoming Bills: ${upcomingBillsText}

Generate a SHORT (2-3 sentences) warning message in Nigerian English that:
1. Acknowledges the risk
2. Suggests 1-2 immediate actions
3. Is encouraging, not alarming

Examples of tone: "Omo, your money dey finish soon!", "You need to pause some spending", "Check your upcoming bills"`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return generateFallbackCashflowWarning(prediction, metrics);
  }
};

const generateFallbackCashflowWarning = (prediction, metrics) => {
  if (prediction.riskLevel === 'High') {
    return `⚠️ Omo, your money dey finish soon! Your balance will drop to ₦${prediction.predictedBalance.toLocaleString()} in 7 days. Pause non-essential spending now and check your upcoming bills.`;
  } else {
    return `⚠️ Your balance is getting tight. In 7 days, you might have ₦${prediction.predictedBalance.toLocaleString()} left. Consider reducing spending or delaying non-urgent expenses.`;
  }
};
