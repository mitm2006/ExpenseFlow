import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { getCurrentISTMonthYear, getLastNMonths, getMonthRange } from '../utils/date.js';
import { listBudgets } from './budget.service.js';

export async function getDashboardSummary(userId, query = {}) {
  const fallback = getCurrentISTMonthYear();
  const month = query.month ?? fallback.month;
  const year = query.year ?? fallback.year;

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const { startDate, endDate } = getMonthRange(year, month);
  const trendMonths = getLastNMonths(year, month, 6);
  const trendStart = trendMonths[0].startDate;
  const trendEnd = trendMonths[trendMonths.length - 1].endDate;

  const [lifetimeRows, monthAndTrendAgg, recentDocs, budgetResult] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId: userObjectId } },
      {
        $group: {
          _id: '$type',
          totalPaise: { $sum: '$amountPaise' },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: userObjectId,
          date: { $gte: trendStart, $lte: trendEnd },
        },
      },
      {
        $facet: {
          monthlyTotals: [
            { $match: { date: { $gte: startDate, $lte: endDate } } },
            {
              $group: {
                _id: '$type',
                totalPaise: { $sum: '$amountPaise' },
              },
            },
          ],
          expenseBreakdown: [
            {
              $match: {
                type: 'expense',
                date: { $gte: startDate, $lte: endDate },
              },
            },
            {
              $group: {
                _id: '$category',
                amountPaise: { $sum: '$amountPaise' },
                count: { $sum: 1 },
              },
            },
            { $sort: { amountPaise: -1, _id: 1 } },
          ],
          trend: [
            {
              $group: {
                _id: {
                  yearMonth: { $substrCP: ['$date', 0, 7] },
                  type: '$type',
                },
                totalPaise: { $sum: '$amountPaise' },
              },
            },
          ],
        },
      },
    ]),
    Transaction.find({
      userId,
      date: { $gte: startDate, $lte: endDate },
    })
      .sort({ date: -1, createdAt: -1 })
      .limit(5),
    listBudgets(userId, { month, year }),
  ]);

  let lifetimeIncome = 0;
  let lifetimeExpenses = 0;
  for (const row of lifetimeRows) {
    if (row._id === 'income') lifetimeIncome = row.totalPaise;
    if (row._id === 'expense') lifetimeExpenses = row.totalPaise;
  }
  const lifetimeBalance = lifetimeIncome - lifetimeExpenses;

  const facetResult = monthAndTrendAgg[0] || {
    monthlyTotals: [],
    expenseBreakdown: [],
    trend: [],
  };

  let income = 0;
  let expenses = 0;
  for (const row of facetResult.monthlyTotals) {
    if (row._id === 'income') income = row.totalPaise;
    if (row._id === 'expense') expenses = row.totalPaise;
  }
  const netCashFlow = income - expenses;

  const expenseBreakdown = facetResult.expenseBreakdown.map((item) => ({
    category: item._id,
    amountPaise: item.amountPaise,
    count: item.count,
    percentage:
      expenses > 0 ? Math.round((item.amountPaise / expenses) * 1000) / 10 : 0,
  }));

  const trendLookup = new Map();
  for (const row of facetResult.trend) {
    const key = row._id.yearMonth;
    if (!trendLookup.has(key)) {
      trendLookup.set(key, { income: 0, expenses: 0 });
    }
    const bucket = trendLookup.get(key);
    if (row._id.type === 'income') bucket.income = row.totalPaise;
    if (row._id.type === 'expense') bucket.expenses = row.totalPaise;
  }

  const monthlyTrend = trendMonths.map((m) => {
    const totals = trendLookup.get(m.key) || { income: 0, expenses: 0 };
    return {
      key: m.key,
      label: m.label,
      month: m.month,
      year: m.year,
      income: totals.income,
      expenses: totals.expenses,
    };
  });

  return {
    month,
    year,
    lifetimeIncome,
    lifetimeExpenses,
    lifetimeBalance,
    income,
    expenses,
    netCashFlow,
    balance: lifetimeBalance,
    expenseBreakdown,
    recentTransactions: recentDocs.map((doc) => doc.toJSON()),
    monthlyTrend,
    budgetOverview: budgetResult.budgets,
  };
}
