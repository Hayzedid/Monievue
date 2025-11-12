import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
      required: true,
    },
    monoCustomerId: {
      type: String,
      unique: true,
      sparse: true,
    },
    monoAccessToken: {
      type: String,
      select: false,
    },
    tokenExpiresAt: {
      type: Date,
    },
    connectedAccounts: [
      {
        accountId: String,
        bankName: String,
        accountNumber: String,
        connectedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    moneyPersonality: {
      type: String,
      enum: ['Planner', 'Spender', 'Minimalist', 'Balancer', 'Unknown'],
      default: 'Unknown',
    },
    creditScore: {
      type: Number,
      min: 0,
      max: 1000,
    },
    lastAnalyzedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
