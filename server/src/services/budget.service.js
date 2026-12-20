import mongoose from 'mongoose';
import { Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { AppError } from '../utils/AppError.js';
import { getCurrentISTMonthYear, getMonthRange } from '../utils/date.js';

export function getBudgetStatus(utilizationPercent) {
  if (utilizationPercent > 100) return 'exceeded';
  if (utilizationPercent >= 80) return 'high';
  return 'normal';
}

function formatBudgetWithSpend(budgetDoc, spentPaise) {
  const budget = budgetDoc.toJSON();
  const remainingPaise = budget.amountPaise - spentPaise;
  const utilizationPercent =
    budget.amountPaise > 0
      ? Math.round((spentPaise / budget.amountPaise) * 1000) / 10
      : 0;

  return {
    ...budget,
    spentPaise,
    remainingPaise,
    utilizationPercent,
    status: getBudgetStatus(utilizationPercent),
  };
}

async function getCategorySpendForMonth(userId, month, year, category = undefined) {
  const { startDate, endDate } = getMonthRange(year, month);
  const match = {
    userId: new mongoose.Types.ObjectId(userId),
    type: 'expense',
    date: { $gte: startDate, $lte: endDate },
  };
  if (category) {
    match.category = category;
  }

  const rows = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$category',
        spentPaise: { $sum: '$amountPaise' },
      },
    },
  ]);

  const spendMap = new Map();
  for (const row of rows) {
    spendMap.set(row._id, row.spentPaise);
  }
  return spendMap;
}

export async function listBudgets(userId, query = {}) {
  const fallback = getCurrentISTMonthYear();
  const month = query.month ?? fallback.month;
  const year = query.year ?? fallback.year;

  const [budgets, spendMap] = await Promise.all([
    Budget.find({ userId, month, year }).sort({ category: 1 }),
    getCategorySpendForMonth(userId, month, year),
  ]);

  const items = budgets.map((budget) =>
    formatBudgetWithSpend(budget, spendMap.get(budget.category) || 0)
  );

  const totals = items.reduce(
    (acc, item) => {
      acc.totalBudgetPaise += item.amountPaise;
      acc.totalSpentPaise += item.spentPaise;
      return acc;
    },
    { totalBudgetPaise: 0, totalSpentPaise: 0 }
  );

  return {
    month,
    year,
    budgets: items,
    summary: {
      totalBudgetPaise: totals.totalBudgetPaise,
      totalSpentPaise: totals.totalSpentPaise,
      totalRemainingPaise: totals.totalBudgetPaise - totals.totalSpentPaise,
    },
  };
}

export async function createBudget(userId, payload) {
  try {
    const budget = await Budget.create({
      userId,
      category: payload.category,
      amountPaise: payload.amount,
      month: payload.month,
      year: payload.year,
    });

    const spendMap = await getCategorySpendForMonth(
      userId,
      budget.month,
      budget.year,
      budget.category
    );
    return formatBudgetWithSpend(budget, spendMap.get(budget.category) || 0);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        `A budget for ${payload.category} in ${payload.month}/${payload.year} already exists`,
        409,
        'DUPLICATE_BUDGET'
      );
    }
    throw err;
  }
}

export async function updateBudget(userId, budgetId, payload) {
  if (!mongoose.isValidObjectId(budgetId)) {
    throw new AppError('Invalid budget ID', 400, 'INVALID_ID');
  }

  const budget = await Budget.findOne({ _id: budgetId, userId });
  if (!budget) {
    throw new AppError('Budget not found', 404, 'NOT_FOUND');
  }

  if (payload.category !== undefined) budget.category = payload.category;
  if (payload.amount !== undefined) budget.amountPaise = payload.amount;
  if (payload.month !== undefined) budget.month = payload.month;
  if (payload.year !== undefined) budget.year = payload.year;

  try {
    await budget.save();
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(
        `A budget for ${budget.category} in ${budget.month}/${budget.year} already exists`,
        409,
        'DUPLICATE_BUDGET'
      );
    }
    throw err;
  }

  const spendMap = await getCategorySpendForMonth(
    userId,
    budget.month,
    budget.year,
    budget.category
  );
  return formatBudgetWithSpend(budget, spendMap.get(budget.category) || 0);
}

export async function deleteBudget(userId, budgetId) {
  if (!mongoose.isValidObjectId(budgetId)) {
    throw new AppError('Invalid budget ID', 400, 'INVALID_ID');
  }

  const deleted = await Budget.findOneAndDelete({ _id: budgetId, userId });
  if (!deleted) {
    throw new AppError('Budget not found', 404, 'NOT_FOUND');
  }

  return { message: 'Budget deleted successfully' };
}
