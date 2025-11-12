import express from 'express';
import * as monoService from '../services/monoService.js';
import { saveTransactions } from '../services/transactionService.js';
import User from '../models/User.js';

const router = express.Router();

// POST /api/mono/sync/:userId
// Sync transactions from Mono for a specific user
router.post('/sync/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Get user and their Mono token
    const user = await User.findById(userId).select('+monoAccessToken');

    if (!user || !user.monoAccessToken) {
      return res.status(400).json({
        success: false,
        error: 'User not connected to Mono or token expired',
      });
    }

    // Validate token
    const isValid = await monoService.validateToken(user.monoAccessToken);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        error: 'Mono token expired or invalid',
      });
    }

    // Get connected accounts
    const accountInfo = await monoService.getAccountInfo(user.monoAccessToken);

    let totalTransactionsSynced = 0;

    // Sync transactions for each account
    for (const account of accountInfo.accounts || []) {
      try {
        const transactions = await monoService.getTransactions(user.monoAccessToken, account.id, {
          limit: 500,
        });

        const synced = await saveTransactions(userId, account.id, transactions.data || []);
        totalTransactionsSynced += synced;
      } catch (error) {
        console.error(`Error syncing account ${account.id}:`, error.message);
      }
    }

    res.json({
      success: true,
      data: {
        totalTransactionsSynced,
        accountsProcessed: accountInfo.accounts?.length || 0,
      },
    });
  } catch (error) {
    console.error('Error syncing transactions:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST /api/mono/connect
// Store Mono access token for a user
router.post('/connect', async (req, res) => {
  try {
    const { userId, accessToken, expiresIn } = req.body;

    if (!userId || !accessToken) {
      return res.status(400).json({
        success: false,
        error: 'userId and accessToken are required',
      });
    }

    // Calculate token expiry
    const tokenExpiresAt = new Date();
    tokenExpiresAt.setSeconds(tokenExpiresAt.getSeconds() + (expiresIn || 86400)); // default 24hrs

    // Update user with Mono token
    const user = await User.findByIdAndUpdate(
      userId,
      {
        monoAccessToken: accessToken,
        tokenExpiresAt,
      },
      { new: true }
    );

    // Sync transactions immediately
    try {
      const accountInfo = await monoService.getAccountInfo(accessToken);

      // Store connected accounts
      const connectedAccounts = (accountInfo.accounts || []).map((acc) => ({
        accountId: acc.id,
        bankName: acc.institution?.name || 'Unknown',
        accountNumber: acc.accountNumber,
      }));

      await User.findByIdAndUpdate(userId, {
        connectedAccounts,
      });

      // Sync transactions
      let totalTransactionsSynced = 0;
      for (const account of accountInfo.accounts || []) {
        try {
          const transactions = await monoService.getTransactions(accessToken, account.id, {
            limit: 500,
          });
          const synced = await saveTransactions(userId, account.id, transactions.data || []);
          totalTransactionsSynced += synced;
        } catch (error) {
          console.error(`Error syncing account ${account.id}:`, error.message);
        }
      }

      res.json({
        success: true,
        data: {
          user,
          transactionsSynced: totalTransactionsSynced,
          connectedAccounts: connectedAccounts.length,
        },
      });
    } catch (error) {
      console.error('Error during initial sync:', error);
      res.json({
        success: true,
        data: {
          user,
          message: 'Token stored but initial sync failed. Try manual sync later.',
        },
      });
    }
  } catch (error) {
    console.error('Error connecting Mono:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/mono/accounts/:userId
router.get('/accounts/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select('+monoAccessToken');

    if (!user || !user.monoAccessToken) {
      return res.status(400).json({
        success: false,
        error: 'User not connected to Mono',
      });
    }

    const accountInfo = await monoService.getAccountInfo(user.monoAccessToken);

    res.json({
      success: true,
      data: accountInfo,
    });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/mono/balance/:userId/:accountId
router.get('/balance/:userId/:accountId', async (req, res) => {
  try {
    const { userId, accountId } = req.params;

    const user = await User.findById(userId).select('+monoAccessToken');

    if (!user || !user.monoAccessToken) {
      return res.status(400).json({
        success: false,
        error: 'User not connected to Mono',
      });
    }

    const balance = await monoService.getBalance(user.monoAccessToken, accountId);

    res.json({
      success: true,
      data: balance,
    });
  } catch (error) {
    console.error('Error fetching balance:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
