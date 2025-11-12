import Transaction from '../models/Transaction.js';

export const categorizeTransaction = (description, amount, type, merchant) => {
  const desc = description.toLowerCase();
  const merch = merchant?.toLowerCase() || '';

  // Income patterns
  if (type === 'credit') {
    if (desc.includes('salary') || desc.includes('payroll')) return 'salary';
    if (desc.includes('transfer') || desc.includes('sent')) return 'transfer_in';
    return 'transfer_in';
  }

  // Expense patterns
  if (desc.includes('food') || desc.includes('restaurant') || desc.includes('groceries') || merch.includes('food')) {
    return 'food';
  }
  if (desc.includes('transport') || desc.includes('uber') || desc.includes('taxi') || merch.includes('transport')) {
    return 'transport';
  }
  if (desc.includes('utility') || desc.includes('electricity') || desc.includes('water')) {
    return 'utilities';
  }
  if (desc.includes('entertainment') || desc.includes('cinema') || desc.includes('movie')) {
    return 'entertainment';
  }
  if (desc.includes('shopping') || desc.includes('mall') || desc.includes('store')) {
    return 'shopping';
  }
  if (desc.includes('health') || desc.includes('hospital') || desc.includes('pharmacy')) {
    return 'healthcare';
  }
  if (desc.includes('education') || desc.includes('school') || desc.includes('tuition')) {
    return 'education';
  }
  if (desc.includes('save') || desc.includes('investment')) {
    return 'savings';
  }
  if (desc.includes('fee') || desc.includes('charge')) {
    return 'fees';
  }
  if (desc.includes('overdraft')) {
    return 'overdraft';
  }

  return 'other';
};

export const saveTransactions = async (userId, accountId, transactions) => {
  const categorizedTransactions = transactions.map((txn) => ({
    userId,
    accountId,
    monoTransactionId: txn.id,
    amount: txn.amount,
    type: txn.type,
    category: categorizeTransaction(txn.description, txn.amount, txn.type, txn.merchant),
    description: txn.description,
    merchant: txn.merchant,
    date: new Date(txn.date),
    balance: txn.balance,
  }));

  // Upsert to avoid duplicates
  const bulkOps = categorizedTransactions.map((txn) => ({
    updateOne: {
      filter: { monoTransactionId: txn.monoTransactionId },
      update: { $set: txn },
      upsert: true,
    },
  }));

  if (bulkOps.length > 0) {
    await Transaction.bulkWrite(bulkOps);
  }

  return categorizedTransactions.length;
};

export const getTransactionsByUserId = async (userId, days = 90) => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return Transaction.find({
    userId,
    date: { $gte: startDate },
  }).sort({ date: -1 });
};

export const getTransactionsByCategory = async (userId, days = 90) => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return Transaction.aggregate([
    {
      $match: {
        userId,
        date: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        transactions: { $push: '$$ROOT' },
      },
    },
    {
      $sort: { total: -1 },
    },
  ]);
};
