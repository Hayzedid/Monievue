import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const generateEmotionalInsight = async (personality, metrics, userName) => {
  const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

  const prompt = `You are a friendly, empathetic financial advisor speaking to ${userName} who is a "${personality}" money personality type.

Financial Data:
- Savings Ratio: ${metrics.savingsRatio}%
- Total Income (90 days): ₦${metrics.totalIncome.toLocaleString()}
- Total Spending (90 days): ₦${metrics.totalSpending.toLocaleString()}
- Average Balance: ₦${metrics.averageBalance.toLocaleString()}
- Overdrafts: ${metrics.overdrafts}
- Late Fees: ${metrics.lateFees}
- Consistency Score: ${metrics.consistencyScore}/100

Generate a SHORT (2-3 sentences), warm, non-judgmental financial insight using Nigerian English slang and expressions. 
Examples of tone: "You Dey hot!", "You no Dey save again", "Your money dey work for you", "Omo, this spending pattern no be small thing"
Make it relatable and encouraging, not preachy.`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return generateFallbackInsight(personality, metrics);
  }
};

const generateFallbackInsight = (personality, metrics) => {
  const insights = {
    Planner: `You Dey hot! Your savings game is strong - ${metrics.savingsRatio}% of your income is being saved. Keep this consistency up! 🎯`,
    Spender: `Omo, your spending pattern no be small thing! You're enjoying life, but maybe save a little more for the rainy days. 💫`,
    Minimalist: `Your money management is on point! You're keeping expenses low and building that cushion. This discipline is rare! 🌱`,
    Balancer: `You're finding that sweet spot between enjoying life and saving. Your balance is just right! ⚖️`,
  };

  return insights[personality] || insights.Balancer;
};

export const generateCreditStory = async (metrics, personality) => {
  const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

  const prompt = `Based on this financial profile, write a SHORT (1-2 sentences) "credit story" that explains their financial health:

Personality: ${personality}
Credit Score: ${metrics.creditScore}/1000
Savings Ratio: ${metrics.savingsRatio}%
Overdrafts: ${metrics.overdrafts}
Late Fees: ${metrics.lateFees}
Consistency Score: ${metrics.consistencyScore}/100

Write it in a narrative, encouraging way. Use Nigerian English if appropriate.`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return `Your financial pattern shows ${personality} tendencies with a credit score of ${metrics.creditScore}/1000.`;
  }
};
