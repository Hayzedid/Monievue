import express from 'express';
import Transaction from '../models/Transaction.js';

const router = express.Router();

// POST /api/test/seed-transactions/:userId
// Seed mock transactions for testing
router.post('/seed-transactions/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const mockTransactions = [
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_1`,
        amount: 500000,
        type: 'credit',
        category: 'salary',
        description: 'Monthly Salary',
        merchant: 'Employer Inc',
        date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        balance: 500000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_2`,
        amount: 50000,
        type: 'credit',
        category: 'transfer_in',
        description: 'Transfer from friend',
        merchant: 'Friend',
        date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
        balance: 550000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_3`,
        amount: 15000,
        type: 'debit',
        category: 'food',
        description: 'Lunch at restaurant',
        merchant: 'Restaurant XYZ',
        date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        balance: 535000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_4`,
        amount: 5000,
        type: 'debit',
        category: 'transport',
        description: 'Uber ride',
        merchant: 'Uber',
        date: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000),
        balance: 530000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_5`,
        amount: 25000,
        type: 'debit',
        category: 'shopping',
        description: 'Clothes shopping',
        merchant: 'Fashion Store',
        date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        balance: 505000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_6`,
        amount: 3000,
        type: 'debit',
        category: 'utilities',
        description: 'Electricity bill',
        merchant: 'Power Company',
        date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        balance: 502000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_7`,
        amount: 8000,
        type: 'debit',
        category: 'entertainment',
        description: 'Cinema tickets',
        merchant: 'Cinema Hall',
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        balance: 494000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_8`,
        amount: 50000,
        type: 'debit',
        category: 'savings',
        description: 'Transfer to savings',
        merchant: 'Savings Account',
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        balance: 444000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_9`,
        amount: 12000,
        type: 'debit',
        category: 'healthcare',
        description: 'Pharmacy purchase',
        merchant: 'Pharmacy',
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        balance: 432000,
      },
      {
        userId,
        accountId: 'acc_123',
        monoTransactionId: `txn_${Date.now()}_10`,
        amount: 2000,
        type: 'debit',
        category: 'fees',
        description: 'Bank fee',
        merchant: 'Bank',
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        balance: 430000,
      },
    ];

    await Transaction.insertMany(mockTransactions);

    res.json({
      success: true,
      data: {
        inserted: mockTransactions.length,
        transactions: mockTransactions,
      },
    });
  } catch (error) {
    console.error('Error seeding transactions:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
