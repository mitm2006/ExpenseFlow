import { Transaction } from '../models/Transaction.js';
import { getDashboardSummary } from '../services/dashboard.service.js';
import { getCurrentISTMonthYear, getLastNMonths, getMonthRange } from './date.js';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function paiseToRupees(paise) {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export async function buildFinancialContext(userId, query = {}) {
  const fallback = getCurrentISTMonthYear();
  const month = query.month ?? fallback.month;
  const year = query.year ?? fallback.year;

  const twoMonths = getLastNMonths(year, month, 2);
  const prevMonthInfo = twoMonths[0];
  const currentRange = getMonthRange(year, month);

  const [summary, prevSummary, recentDocs] = await Promise.all([
    getDashboardSummary(userId, { month, year }),
    getDashboardSummary(userId, { month: prevMonthInfo.month, year: prevMonthInfo.year }),
    Transaction.find({
      userId,
      date: { $gte: currentRange.startDate, $lte: currentRange.endDate },
    })
      .sort({ date: -1, createdAt: -1 })
      .limit(10)
      .select('type amountPaise category description date paymentMethod -_id'),
  ]);

  const income = paiseToRupees(summary.income);
  const expenses = paiseToRupees(summary.expenses);
  const balance = paiseToRupees(summary.netCashFlow);
  const lifetimeBalance = paiseToRupees(summary.lifetimeBalance);
  const previousMonthExpenses = paiseToRupees(prevSummary.expenses);
  const previousMonthIncome = paiseToRupees(prevSummary.income);

  const expenseChangePercent =
    previousMonthExpenses > 0
      ? Math.round(((expenses - previousMonthExpenses) / previousMonthExpenses) * 1000) / 10
      : null;

  const categoryBreakdown = summary.expenseBreakdown.map((item) => ({
    category: item.category,
    amount: paiseToRupees(item.amountPaise),
    count: item.count,
    percentage: item.percentage,
  }));

  const previousCategoryBreakdown = prevSummary.expenseBreakdown.map((item) => ({
    category: item.category,
    amount: paiseToRupees(item.amountPaise),
    count: item.count,
  }));

  const budgets = summary.budgetOverview.map((b) => ({
    category: b.category,
    limit: paiseToRupees(b.amountPaise),
    spent: paiseToRupees(b.spentPaise),
    remaining: paiseToRupees(b.remainingPaise),
    utilizationPercent: b.utilizationPercent,
    status: b.status,
  }));

  const recentTransactions = recentDocs.map((tx) => ({
    type: tx.type,
    amount: paiseToRupees(tx.amountPaise),
    category: tx.category,
    description: tx.description,
    date: tx.date,
    paymentMethod: tx.paymentMethod,
  }));

  const monthlyTrend = summary.monthlyTrend.map((m) => ({
    label: m.label,
    income: paiseToRupees(m.income),
    expenses: paiseToRupees(m.expenses),
  }));

  return {
    currency: 'INR',
    month: `${MONTH_NAMES[month - 1]} ${year}`,
    monthNumber: month,
    year,
    income,
    expenses,
    balance,
    lifetimeBalance,
    previousMonthLabel: `${MONTH_NAMES[prevMonthInfo.month - 1]} ${prevMonthInfo.year}`,
    previousMonthIncome,
    previousMonthExpenses,
    expenseChangePercent,
    categoryBreakdown,
    previousCategoryBreakdown,
    budgets,
    monthlyTrend,
    recentTransactions,
  };
}

export function detectSpendingAnomalies(context) {
  const anomalies = [];

  for (const budget of context.budgets) {
    if (budget.status === 'exceeded') {
      anomalies.push({
        type: 'budget_exceeded',
        category: budget.category,
        severity: 'critical',
        metric: `₹${budget.spent.toLocaleString('en-IN')} / ₹${budget.limit.toLocaleString('en-IN')} (${budget.utilizationPercent}%)`,
        fact: `${budget.category} spending exceeded its ₹${budget.limit} monthly budget by ₹${Math.abs(budget.remaining)}.`,
      });
    } else if (budget.status === 'high') {
      anomalies.push({
        type: 'budget_high',
        category: budget.category,
        severity: 'warning',
        metric: `₹${budget.spent.toLocaleString('en-IN')} / ₹${budget.limit.toLocaleString('en-IN')} (${budget.utilizationPercent}%)`,
        fact: `${budget.category} has reached ${budget.utilizationPercent}% of its monthly budget with ₹${budget.remaining} remaining.`,
      });
    }
  }

  const prevMap = new Map(
    context.previousCategoryBreakdown.map((item) => [item.category, item.amount])
  );

  for (const current of context.categoryBreakdown) {
    const prevAmount = prevMap.get(current.category) || 0;
    const delta = current.amount - prevAmount;
    if (prevAmount > 0 && delta >= 500) {
      const pct = Math.round((delta / prevAmount) * 100);
      if (pct >= 25) {
        anomalies.push({
          type: 'category_spike',
          category: current.category,
          severity: pct >= 50 ? 'critical' : 'warning',
          metric: `+${pct}% vs ${context.previousMonthLabel}`,
          fact: `${current.category} spending rose from ₹${prevAmount} to ₹${current.amount} (+₹${delta}).`,
        });
      }
    }

    if (current.count >= 4) {
      anomalies.push({
        type: 'high_frequency',
        category: current.category,
        severity: 'info',
        metric: `${current.count} transactions (₹${current.amount.toLocaleString('en-IN')})`,
        fact: `${current.count} separate ${current.category} expenses totaled ₹${current.amount} (${current.percentage}% of monthly expenses).`,
      });
    }
  }

  if (
    context.previousMonthExpenses > 0 &&
    context.expenseChangePercent !== null &&
    context.expenseChangePercent >= 20 &&
    context.expenses - context.previousMonthExpenses >= 1000
  ) {
    anomalies.push({
      type: 'monthly_increase',
      category: 'Overall',
      severity: 'warning',
      metric: `+${context.expenseChangePercent}% overall spend`,
      fact: `Total expenses rose from ₹${context.previousMonthExpenses} in ${context.previousMonthLabel} to ₹${context.expenses} in ${context.month}.`,
    });
  }

  if (context.expenses > context.income && context.expenses > 0) {
    anomalies.push({
      type: 'negative_cashflow',
      category: 'Cash Flow',
      severity: 'critical',
      metric: `-₹${Math.abs(context.balance).toLocaleString('en-IN')} net flow`,
      fact: `Monthly expenses (₹${context.expenses}) exceeded monthly income (₹${context.income}) by ₹${Math.abs(context.balance)}.`,
    });
  }

  return anomalies;
}
