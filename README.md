# FinHub Backend - AI + Insights Layer

Emotionally intelligent financial analytics backend for FinHub. Analyzes transaction patterns, detects money personality, calculates credit scores, and generates personalized emotional insights.

## Project Structure

```
src/
├── config/
│   └── database.js          # MongoDB connection
├── models/
│   ├── User.js              # User schema with Mono integration
│   ├── Transaction.js       # Transaction records
│   └── FinancialInsight.js  # Insights & analysis results
├── services/
│   ├── transactionService.js    # Transaction categorization & retrieval
│   ├── analyticsService.js      # Financial metrics & personality detection
│   ├── geminiService.js         # Gemini API integration for insights
│   └── monoService.js           # Mono API client
├── routes/
│   ├── userRoutes.js        # User management
│   ├── monoRoutes.js        # Bank connection & sync
│   └── analyticsRoutes.js   # Analytics & insights endpoints
└── index.js                 # Express app entry point
```

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

Required environment variables:
- `MONGODB_URI` - MongoDB connection string
- `MONO_API_KEY` - Mono API key
- `GEMINI_API_KEY` - Google Gemini API key
- `PORT` - Server port (default: 5000)

### 3. Start Development Server
```bash
npm run dev
```

## API Endpoints

### User Management
- `POST /api/users/register` - Register new user
- `GET /api/users/:userId` - Get user profile
- `GET /api/users/email/:email` - Get user by email
- `PUT /api/users/:userId` - Update user

### Bank Integration (Mono)
- `POST /api/mono/connect` - Connect Mono account & sync transactions
- `POST /api/mono/sync/:userId` - Manually sync transactions
- `GET /api/mono/accounts/:userId` - Get connected accounts
- `GET /api/mono/balance/:userId/:accountId` - Get account balance

### Analytics & Insights
- `GET /api/analytics/insights/:userId` - Generate financial insights (personality, credit score, emotional insight)
- `GET /api/analytics/history/:userId` - Get insight history
- `GET /api/analytics/transactions/:userId` - Get user transactions
- `GET /api/analytics/spending/:userId` - Get spending by category

## Features

### 1. Transaction Categorization
Automatically categorizes transactions into:
- Income: salary, transfer_in
- Expenses: food, transport, utilities, entertainment, shopping, healthcare, education, savings, investment, fees, overdraft

### 2. Financial Metrics
Calculates:
- Total income & spending
- Savings ratio & amount
- Spending by category
- Average/min/max balance
- Overdraft & late fee counts
- Deposit consistency score

### 3. Money Personality Detection
Classifies users as:
- **Planner 🎯** - High savings, low overdrafts, consistent deposits
- **Spender 💫** - Low savings, high entertainment/shopping spending
- **Minimalist 🌱** - High savings, low overall spending
- **Balancer ⚖️** - Balanced approach to saving and spending

### 4. Credit Score Calculation
Scores from 0-1000 based on:
- Savings behavior (0-200 points)
- Spending consistency (0-150 points)
- Overdraft risk (-50 per overdraft)
- Late fees (-25 per fee)
- Income stability (0-100 points)

### 5. Emotional Insights
Uses Gemini API to generate warm, relatable financial insights with Nigerian English slang:
- "You Dey hot!" - Positive reinforcement
- "You no Dey save again" - Gentle nudge
- "Your money dey work for you" - Encouragement
- Non-judgmental, empathetic tone

## Example Usage

### 1. Register User
```bash
curl -X POST http://localhost:5000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

### 2. Connect Mono Account
```bash
curl -X POST http://localhost:5000/api/mono/connect \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "USER_ID",
    "accessToken": "MONO_ACCESS_TOKEN",
    "expiresIn": 86400
  }'
```

### 3. Generate Insights
```bash
curl http://localhost:5000/api/analytics/insights/USER_ID
```

Response includes:
- Financial metrics
- Money personality
- Credit score
- Emotional insight
- Credit story

## Database Schema

### User
- email, firstName, lastName
- monoCustomerId, monoAccessToken, tokenExpiresAt
- connectedAccounts (array)
- moneyPersonality, creditScore
- lastAnalyzedAt

### Transaction
- userId, accountId, monoTransactionId
- amount, type (debit/credit), category
- description, merchant, date, balance

### FinancialInsight
- userId, period
- totalIncome, totalSpending, savingsAmount, savingsRatio
- spendingByCategory
- averageBalance, minBalance, maxBalance
- overdrafts, lateFees
- regularDeposits, irregularDeposits, consistencyScore
- moneyPersonality, emotionalInsight, creditScore
- creditScoreFactors

## Development Notes

- Transactions are upserted to avoid duplicates (keyed on monoTransactionId)
- Token expiry is tracked and validated before API calls
- Insights are generated on-demand and cached in FinancialInsight collection
- All timestamps use UTC

## Next Steps

- [ ] Add authentication middleware (JWT)
- [ ] Add transaction webhook from Mono for real-time updates
- [ ] Add spending alerts & budget recommendations
- [ ] Add data export (PDF statements)
- [ ] Add multi-currency support
- [ ] Add transaction search & filtering
- [ ] Add spending trends visualization data
- [ ] Add savings goal tracking
