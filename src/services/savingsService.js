import Transaction from '../models/Transaction.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const calculateDynamicSavingsSuggestion = async (userId, metrics) => {
  try {
    // Get last 90 days of transactions
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);

    const transactions = await Transaction.find({
      userId,
      date: { $gte: startDate },
    });

    // Identify fixed expenses
    const fixedExpenses = identifyFixedExpenses(transactions);

    // Calculate safe savings amount
    const savingsSuggestion = calculateSafeSavingsAmount(metrics, fixedExpenses);

    // Generate personalized suggestion
    const suggestion = await generateSavingsSuggestion(savingsSuggestion, metrics);

    return {
      dailySavings: savingsSuggestion.daily,
      weeklySavings: savingsSuggestion.weekly,
      monthlySavings: savingsSuggestion.monthly,
      fixedExpenses: fixedExpenses.total,
      flexibleSpending: metrics.totalSpending - fixedExpenses.total,
      suggestion,
      breakdown: {
        fixedExpenses: fixedExpenses.items,
        savingsTarget: savingsSuggestion.monthly,
        remainingForFlexible: metrics.totalIncome - fixedExpenses.total - savingsSuggestion.monthly,
      },
    };
  } catch (error) {
    console.error('Error calculating savings suggestion:', error);
    return {
      error: error.message,
    };
  }
};

const identifyFixedExpenses = (transactions) => {
  const fixedCategories = ['utilities', 'rent', 'subscription', 'insurance', 'loan'];
  const fixedKeywords = ['rent', 'electricity', 'water', 'internet', 'subscription', 'insurance'];

  const fixedExpenses = transactions.filter((t) => {
    if (t.type !== 'debit') return false;

    const isCategoryFixed = fixedCategories.includes(t.category);
    const isKeywordFixed = fixedKeywords.some((keyword) => t.description?.toLowerCase().includes(keyword));

    return isCategoryFixed || isKeywordFixed;
  });

  const total = fixedExpenses.reduce((sum, t) => sum + t.amount, 0);
  const items = {};

  fixedExpenses.forEach((t) => {
    const key = t.merchant || t.description || 'Other';
    items[key] = (items[key] || 0) + t.amount;
  });

  return {
    total: Math.round(total),
    items,
  };
};

const calculateSafeSavingsAmount = (metrics, fixedExpenses) => {
  // Safe savings = (Income - Fixed Expenses - Flexible Buffer) / 1
  // Flexible buffer = 20% of income for unexpected expenses
  const flexibleBuffer = metrics.totalIncome * 0.2;
  const availableForSavings = metrics.totalIncome - fixedExpenses.total - flexibleBuffer;

  // Ensure at least 10% of income is suggested for savings
  const suggestedSavings = Math.max(metrics.totalIncome * 0.1, availableForSavings * 0.5);

  // Cap at 50% of income (don't be too aggressive)
  const safeSavings = Math.min(suggestedSavings, metrics.totalIncome * 0.5);

  return {
    daily: Math.round(safeSavings / 30),
    weekly: Math.round(safeSavings / 4),
    monthly: Math.round(safeSavings),
  };
};

const generateSavingsSuggestion = async (savingsSuggestion, metrics) => {
  const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

  const prompt = `You are a friendly financial advisor suggesting a realistic savings plan.

Monthly Income: ₦${metrics.totalIncome.toLocaleString()}
Current Savings Ratio: ${metrics.savingsRatio}%
Suggested Daily Savings: ₦${savingsSuggestion.daily.toLocaleString()}
Suggested Weekly Savings: ₦${savingsSuggestion.weekly.toLocaleString()}
Suggested Monthly Savings: ₦${savingsSuggestion.monthly.toLocaleString()}

Generate a SHORT (2-3 sentences) encouraging savings suggestion in Nigerian English that:
1. Makes the savings amount feel achievable
2. Explains the benefit
3. Suggests a method (daily, weekly, or monthly)

Examples: "You fit save ₦X daily - that's like skipping one meal!", "Set up automatic transfer of ₦X weekly"`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return generateFallbackSavingsSuggestion(savingsSuggestion);
  }
};

const generateFallbackSavingsSuggestion = (savingsSuggestion) => {
  return `You fit save ₦${savingsSuggestion.daily.toLocaleString()} daily or ₦${savingsSuggestion.weekly.toLocaleString()} weekly. Set up automatic transfers to make it easy! 💪`;
};

export const generateSavingsGoal = async (userId, metrics, targetAmount, targetDate) => {
  try {
    // Calculate required daily/weekly savings
    const daysRemaining = Math.ceil((new Date(targetDate) - new Date()) / (1000 * 60 * 60 * 24));
    const dailyRequired = Math.round(targetAmount / daysRemaining);
    const weeklyRequired = Math.round(dailyRequired * 7);

    // Check if achievable
    const currentSavingsCapacity = metrics.totalIncome * 0.5; // Max 50% can be saved
    const isAchievable = weeklyRequired <= currentSavingsCapacity / 4;

    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const prompt = `You are a financial advisor helping someone achieve a savings goal.

Target Amount: ₦${targetAmount.toLocaleString()}
Target Date: ${targetDate}
Days Remaining: ${daysRemaining}
Daily Required: ₦${dailyRequired.toLocaleString()}
Weekly Required: ₦${weeklyRequired.toLocaleString()}
Is Achievable: ${isAchievable ? 'Yes' : 'No - might need to extend timeline'}

Generate a SHORT (2-3 sentences) motivational message in Nigerian English about this savings goal.
If not achievable, suggest extending the timeline.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;

    return {
      targetAmount,
      targetDate,
      daysRemaining,
      dailyRequired,
      weeklyRequired,
      isAchievable,
      motivation: response.text(),
    };
  } catch (error) {
    console.error('Error generating savings goal:', error);
    return {
      error: error.message,
    };
  }
};
