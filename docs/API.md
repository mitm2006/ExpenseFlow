# ExpenseFlow REST API Reference

Base URL: `/api`

All authenticated routes require the `token` HTTP-only JWT cookie issued by `/api/auth/register` or `/api/auth/login`.

All monetary amounts are stored in **integer paise** (`100` paise = `₹1.00`). Request bodies accept positive rupee amounts as numbers or strings with up to two decimal places (e.g., `"1250.50"`).

---

## Response Envelope

### Success
```json
{
  "success": true,
  "data": {}
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error description"
  }
}
```

---

## Utility Endpoints

### `GET /api/health`
Returns server and MongoDB connection status.

### `GET /api/meta`
Returns supported `expenseCategories`, `incomeCategories`, `paymentMethods`, `transactionTypes`, `currency`, and `timezone`.

---

## Authentication & Users

### `POST /api/auth/register`
- **Body**: `{ "name": string, "email": string, "password": string (min 8), "confirmPassword": string }`
- **Response (`201`)**: Sets `token` HTTP-only cookie and returns `{ "user": { "id", "name", "email", "currency", "createdAt", "updatedAt" } }`.

### `POST /api/auth/login`
- **Body**: `{ "email": string, "password": string }`
- **Response (`200`)**: Sets `token` HTTP-only cookie and returns `{ "user": ... }`.

### `POST /api/auth/logout`
- **Response (`200`)**: Clears `token` cookie and returns `{ "message": "Logged out successfully" }`.

### `GET /api/auth/me` *(Protected)*
- **Response (`200`)**: Returns `{ "user": ... }`.

### `GET /api/users/me` *(Protected)*
- **Response (`200`)**: Returns `{ "user": ... }`.

### `PATCH /api/users/me` *(Protected)*
- **Body**: `{ "name": string }`
- **Response (`200`)**: Returns updated `{ "user": ... }`.

---

## Transactions *(Protected)*

### `GET /api/transactions`
- **Query Params**:
  - `type`: `income` | `expense`
  - `category`: string
  - `paymentMethod`: `UPI` | `Cash` | `Card` | `Bank`
  - `month`: `1..12` (must pair with `year`)
  - `year`: `2000..2100` (must pair with `month`)
  - `search`: string (case-insensitive match on description, notes, category)
  - `sortBy`: `date` | `amountPaise` | `createdAt` (default `date`)
  - `sortOrder`: `asc` | `desc` (default `desc`)
  - `page`: integer `>= 1` (default `1`)
  - `limit`: integer `1..100` (default `10`)
- **Response (`200`)**: `{ "transactions": [...], "pagination": { "page", "limit", "total", "totalPages" } }`.

### `POST /api/transactions`
- **Body**: `{ "type", "amount", "category", "description", "date" ("YYYY-MM-DD"), "paymentMethod", "notes?" }`
- **Response (`201`)**: `{ "transaction": ... }`.

### `GET /api/transactions/:id`
- **Response (`200`)**: `{ "transaction": ... }` (scoped to authenticated user; returns `404` otherwise).

### `PATCH /api/transactions/:id`
- **Body**: Partial subset of transaction fields (validates type/category compatibility).
- **Response (`200`)**: `{ "transaction": ... }`.

### `DELETE /api/transactions/:id`
- **Response (`200`)**: `{ "message": "Transaction deleted successfully" }`.

---

## Budgets *(Protected)*

### `GET /api/budgets`
- **Query Params**: `month` (`1..12`), `year` (`2000..2100`). Defaults to current `Asia/Kolkata` month/year.
- **Response (`200`)**: `{ "month", "year", "budgets": [...], "summary": { "totalBudgetPaise", "totalSpentPaise", "totalRemainingPaise" } }`.
- Each budget includes `spentPaise`, `remainingPaise`, `utilizationPercent`, and `status` (`normal`, `high`, `exceeded`).

### `POST /api/budgets`
- **Body**: `{ "category" (expense category), "amount", "month", "year" }`
- **Response (`201`)**: `{ "budget": ... }` (`409 DUPLICATE_BUDGET` if already exists for user/month/year/category).

### `PATCH /api/budgets/:id`
- **Body**: Partial `{ "category?", "amount?", "month?", "year?" }`
- **Response (`200`)**: `{ "budget": ... }`.

### `DELETE /api/budgets/:id`
- **Response (`200`)**: `{ "message": "Budget deleted successfully" }`.

---

## Dashboard *(Protected)*

### `GET /api/dashboard/summary`
- **Query Params**: `month` (`1..12`), `year` (`2000..2100`). Defaults to current `Asia/Kolkata` month/year.
- **Response (`200`)**:
  - `lifetimeIncome`, `lifetimeExpenses`, `lifetimeBalance`, `balance`
  - `income`, `expenses`, `netCashFlow` (selected month)
  - `expenseBreakdown` (`category`, `amountPaise`, `count`, `percentage`)
  - `monthlyTrend` (last 6 months ending at selected month)
  - `recentTransactions` (up to 5 latest records in selected month)
  - `budgetOverview` (budgets with utilization for selected month)

---

## Groq GenAI Insights *(Protected & Per-User Rate Limited)*

All AI endpoints authenticate via HTTP-only JWT cookie, compute financial metrics on the backend in integer paise converted to INR rupees, strip personal identifiers (`name`, `email`, IDs) before calling Groq, and validate structured outputs with Zod.

### `POST /api/ai/chat`
- **Body**: `{ "question": string (2..500), "month?": 1..12, "year?": 2000..2100, "history?": [{ "role": "user" | "assistant", "content": string }] }`
- **Response (`200`)**: `{ "answer", "period": { "month", "year", "label" }, "contextSnapshot" }`.

### `GET /api/ai/monthly-report`
- **Query Params**: `month?`, `year?` (defaults to current IST month/year)
- **Response (`200`)**: `{ "period", "metrics", "report": { "summary", "positiveHabits", "attentionAreas", "recommendations" } }`.

### `GET /api/ai/budget-suggestions`
- **Query Params**: `month?`, `year?`
- **Response (`200`)**: `{ "period", "budgets", "overallAdvice", "recommendations": [{ "category", "actionType", "currentBudgetRupees", "suggestedBudgetRupees", "potentialMonthlySavingsRupees", "reason", "existingBudget", "existingBudgetId" }] }`.
- Advisory only; does not mutate budgets in MongoDB.

### `POST /api/ai/parse-transaction`
- **Body**: `{ "text": string (3..400) }`
- **Response (`200`)**: `{ "draft": { "type", "amount", "category", "description", "paymentMethod", "date", "notes" }, "requiresConfirmation": true }`.
- Returns a validated draft only; does not insert into `transactions`.

### `GET /api/ai/spending-insights`
- **Query Params**: `month?`, `year?`
- **Response (`200`)**: `{ "period", "headline", "anomalies", "insights": [{ "title", "category", "severity", "explanation", "suggestedAction", "verifiedMetric" }] }`.

