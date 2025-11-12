import express from 'express';
import { calculateFinancialHealthScore, generateHealthScoreInsights } from '../services/healthScoreService.js';
import { predictCashflowWarning } from '../services/cashflowService.js';
import { calculateDynamicSavingsSuggestion, generateSavingsGoal } from '../services/savingsService.js';
import { analyzeEventSpending, getEventSpendingTrends } from '../services/impactTrackerService.js';
import { calculateFinancialMetrics } from '../services/analyticsService.js';

const router = express.Router();

// GET /api/advanced/health-score/:userId
router.get('/health-score/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 90 } = req.query;

    // Calculate metrics
    const metrics = await calculateFinancialMetrics(userId, parseInt(days));

    // Calculate health score
    const healthScore = calculateFinancialHealthScore(metrics);

    // Generate insights
    const insights = await generateHealthScoreInsights(healthScore, metrics, metrics.moneyPersonality || 'Balancer');

    res.json({
      success: true,
      data: {
        healthScore,
        scoreLevel: healthScore >= 80 ? 'Excellent' : healthScore >= 60 ? 'Good' : healthScore >= 40 ? 'Fair' : 'Needs Work',
        insights,
        metrics: {
          savingsRatio: metrics.savingsRatio,
          consistencyScore: metrics.consistencyScore,
          averageBalance: metrics.averageBalance,
          overdrafts: metrics.overdrafts,
          lateFees: metrics.lateFees,
        },
      },
    });
  } catch (error) {
    console.error('Error calculating health score:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/advanced/cashflow-warning/:userId
router.get('/cashflow-warning/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 90 } = req.query;

    // Calculate metrics
    const metrics = await calculateFinancialMetrics(userId, parseInt(days));

    // Predict cashflow
    const prediction = await predictCashflowWarning(userId, metrics);

    res.json({
      success: true,
      data: prediction,
    });
  } catch (error) {
    console.error('Error predicting cashflow:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/advanced/savings-suggestion/:userId
router.get('/savings-suggestion/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 90 } = req.query;

    // Calculate metrics
    const metrics = await calculateFinancialMetrics(userId, parseInt(days));

    // Calculate savings suggestion
    const suggestion = await calculateDynamicSavingsSuggestion(userId, metrics);

    res.json({
      success: true,
      data: suggestion,
    });
  } catch (error) {
    console.error('Error calculating savings suggestion:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST /api/advanced/savings-goal/:userId
router.post('/savings-goal/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { targetAmount, targetDate } = req.body;
    const { days = 90 } = req.query;

    if (!targetAmount || !targetDate) {
      return res.status(400).json({
        success: false,
        error: 'targetAmount and targetDate are required',
      });
    }

    // Calculate metrics
    const metrics = await calculateFinancialMetrics(userId, parseInt(days));

    // Generate savings goal
    const goal = await generateSavingsGoal(userId, metrics, targetAmount, targetDate);

    res.json({
      success: true,
      data: goal,
    });
  } catch (error) {
    console.error('Error generating savings goal:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/advanced/event-spending/:userId
router.get('/event-spending/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Analyze event spending
    const analysis = await analyzeEventSpending(userId);

    res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error('Error analyzing event spending:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/advanced/event-trends/:userId
router.get('/event-trends/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Get event spending trends
    const trends = await getEventSpendingTrends(userId);

    res.json({
      success: true,
      data: trends,
    });
  } catch (error) {
    console.error('Error getting event trends:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/advanced/full-report/:userId
// Comprehensive report with all AI insights
router.get('/full-report/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 90 } = req.query;

    // Calculate metrics
    const metrics = await calculateFinancialMetrics(userId, parseInt(days));

    // Health score
    const healthScore = calculateFinancialHealthScore(metrics);
    const healthInsights = await generateHealthScoreInsights(healthScore, metrics, metrics.moneyPersonality || 'Balancer');

    // Cashflow prediction
    const cashflowPrediction = await predictCashflowWarning(userId, metrics);

    // Savings suggestion
    const savingsSuggestion = await calculateDynamicSavingsSuggestion(userId, metrics);

    // Event spending
    const eventAnalysis = await analyzeEventSpending(userId);

    res.json({
      success: true,
      data: {
        healthScore: {
          score: healthScore,
          level: healthScore >= 80 ? 'Excellent' : healthScore >= 60 ? 'Good' : healthScore >= 40 ? 'Fair' : 'Needs Work',
          insights: healthInsights,
        },
        cashflow: cashflowPrediction,
        savings: savingsSuggestion,
        events: eventAnalysis,
        summary: {
          totalIncome: metrics.totalIncome,
          totalSpending: metrics.totalSpending,
          savingsRatio: metrics.savingsRatio,
          averageBalance: metrics.averageBalance,
        },
      },
    });
  } catch (error) {
    console.error('Error generating full report:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
