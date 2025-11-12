import Transaction from '../models/Transaction.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const analyzeEventSpending = async (userId, metrics) => {
  try {
    // Get last 90 days of transactions
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);

    const transactions = await Transaction.find({
      userId,
      date: { $gte: startDate },
      type: 'debit',
    }).sort({ date: -1 });

    // Identify event-related spending patterns
    const eventSpending = identifyEventSpending(transactions);

    // Calculate month-over-month comparison
    const monthComparison = calculateMonthlyComparison(transactions);

    // Generate humorous insight
    const insight = await generateEventInsight(eventSpending, monthComparison);

    return {
      eventSpending,
      monthComparison,
      insight,
      totalEventSpending: eventSpending.reduce((sum, event) => sum + event.amount, 0),
    };
  } catch (error) {
    console.error('Error analyzing event spending:', error);
    return {
      error: error.message,
    };
  }
};

const identifyEventSpending = (transactions) => {
  const eventKeywords = [
    'event',
    'party',
    'wedding',
    'owambe',
    'celebration',
    'venue',
    'catering',
    'decoration',
    'dj',
    'band',
    'photographer',
    'hotel',
    'transport',
    'gift',
    'drinks',
    'alcohol',
    'nightclub',
    'bar',
    'lounge',
  ];

  const eventTransactions = transactions.filter((t) => {
    const desc = t.description?.toLowerCase() || '';
    const merchant = t.merchant?.toLowerCase() || '';
    return eventKeywords.some((keyword) => desc.includes(keyword) || merchant.includes(keyword));
  });

  // Group by date proximity (within 2 days = same event)
  const events = [];
  let currentEvent = null;

  eventTransactions.forEach((t) => {
    if (!currentEvent) {
      currentEvent = {
        date: new Date(t.date),
        transactions: [t],
        amount: t.amount,
      };
    } else {
      const daysDiff = Math.abs((new Date(t.date) - currentEvent.date) / (1000 * 60 * 60 * 24));
      if (daysDiff <= 2) {
        currentEvent.transactions.push(t);
        currentEvent.amount += t.amount;
      } else {
        events.push(currentEvent);
        currentEvent = {
          date: new Date(t.date),
          transactions: [t],
          amount: t.amount,
        };
      }
    }
  });

  if (currentEvent) {
    events.push(currentEvent);
  }

  return events.map((event) => ({
    date: event.date,
    amount: Math.round(event.amount),
    transactionCount: event.transactions.length,
    merchants: [...new Set(event.transactions.map((t) => t.merchant))],
  }));
};

const calculateMonthlyComparison = (transactions) => {
  const eventKeywords = [
    'event',
    'party',
    'wedding',
    'owambe',
    'celebration',
    'venue',
    'catering',
    'decoration',
    'dj',
    'band',
    'photographer',
    'hotel',
    'transport',
    'gift',
    'drinks',
    'alcohol',
    'nightclub',
    'bar',
    'lounge',
  ];

  const months = {};

  transactions.forEach((t) => {
    const date = new Date(t.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    if (!months[monthKey]) {
      months[monthKey] = {
        eventSpending: 0,
        totalSpending: 0,
        eventCount: 0,
      };
    }

    months[monthKey].totalSpending += t.amount;

    const isEvent = eventKeywords.some(
      (keyword) =>
        t.description?.toLowerCase().includes(keyword) || t.merchant?.toLowerCase().includes(keyword)
    );

    if (isEvent) {
      months[monthKey].eventSpending += t.amount;
      months[monthKey].eventCount += 1;
    }
  });

  return Object.entries(months)
    .map(([month, data]) => ({
      month,
      eventSpending: Math.round(data.eventSpending),
      totalSpending: Math.round(data.totalSpending),
      eventPercentage: Math.round((data.eventSpending / data.totalSpending) * 100),
      eventCount: data.eventCount,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
};

const generateEventInsight = async (eventSpending, monthComparison) => {
  const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

  const totalEventSpending = eventSpending.reduce((sum, event) => sum + event.amount, 0);
  const currentMonth = monthComparison[monthComparison.length - 1];
  const previousMonth = monthComparison[monthComparison.length - 2];

  const monthlyChange = previousMonth
    ? Math.round(
        ((currentMonth.eventSpending - previousMonth.eventSpending) / previousMonth.eventSpending) * 100
      )
    : 0;

  const prompt = `You are a humorous financial advisor analyzing someone's "Owambe" (event) spending.

Total Event Spending (90 days): ₦${totalEventSpending.toLocaleString()}
Number of Events: ${eventSpending.length}
Current Month Event Spending: ₦${currentMonth.eventSpending.toLocaleString()}
Previous Month Event Spending: ₦${previousMonth?.eventSpending.toLocaleString() || 'N/A'}
Month-over-Month Change: ${monthlyChange}%

Generate a SHORT (2-3 sentences) HUMOROUS insight in Nigerian English about their event spending habits.
Be funny but not mean. Use slang like "Omo", "Abeg", "Shebi", "Aye".
Examples: "Omo, you dey attend too many parties!", "Shebi you no go rest?", "Your owambe bill is higher than your rent!"`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return generateFallbackEventInsight(totalEventSpending, eventSpending.length, monthlyChange);
  }
};

const generateFallbackEventInsight = (totalEventSpending, eventCount, monthlyChange) => {
  const insights = [
    `Omo, you don spend ₦${totalEventSpending.toLocaleString()} on ${eventCount} events in 90 days! Abeg, slow down jor! 🎉`,
    `Shebi you no go rest? Your owambe spending is ${Math.abs(monthlyChange)}% ${monthlyChange > 0 ? 'higher' : 'lower'} than last month!`,
    `Your event spending is serious business! ₦${totalEventSpending.toLocaleString()} in 90 days - that's dedication to the party scene! 🎊`,
  ];

  return insights[Math.floor(Math.random() * insights.length)];
};

export const getEventSpendingTrends = async (userId) => {
  try {
    // Get last 180 days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 180);

    const transactions = await Transaction.find({
      userId,
      date: { $gte: startDate },
      type: 'debit',
    });

    const monthComparison = calculateMonthlyComparison(transactions);

    // Calculate trend
    const trend = monthComparison.length > 1 ? monthComparison[monthComparison.length - 1].eventSpending - monthComparison[0].eventSpending : 0;

    return {
      monthlyTrend: monthComparison,
      trend: trend > 0 ? 'Increasing' : trend < 0 ? 'Decreasing' : 'Stable',
      trendAmount: Math.abs(trend),
    };
  } catch (error) {
    console.error('Error getting event spending trends:', error);
    return {
      error: error.message,
    };
  }
};
