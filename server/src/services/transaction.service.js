import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { AppError } from '../utils/AppError.js';
import { isValidCategoryForType } from '../utils/constants.js';
import { getMonthRange } from '../utils/date.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listTransactions(userId, query) {
  const {
    type,
    category,
    paymentMethod,
    month,
    year,
    search,
    sortBy = 'date',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = query;

  const filter = { userId };

  if (type) {
    filter.type = type;
  }
  if (category) {
    filter.category = category;
  }
  if (paymentMethod) {
    filter.paymentMethod = paymentMethod;
  }
  if (month && year) {
    const { startDate, endDate } = getMonthRange(year, month);
    filter.date = { $gte: startDate, $lte: endDate };
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ description: pattern }, { notes: pattern }, { category: pattern }];
  }

  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortBy]: sortDirection };
  if (sortBy !== 'createdAt') {
    sort.createdAt = -1;
  }

  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter).sort(sort).skip(skip).limit(limit),
    Transaction.countDocuments(filter),
  ]);

  return {
    transactions: transactions.map((tx) => tx.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

export async function createTransaction(userId, payload) {
  const transaction = await Transaction.create({
    userId,
    type: payload.type,
    amountPaise: payload.amount,
    category: payload.category,
    description: payload.description,
    date: payload.date,
    paymentMethod: payload.paymentMethod,
    notes: payload.notes ?? '',
  });

  return transaction.toJSON();
}

export async function getTransactionById(userId, transactionId) {
  if (!mongoose.isValidObjectId(transactionId)) {
    throw new AppError('Invalid transaction ID', 400, 'INVALID_ID');
  }

  const transaction = await Transaction.findOne({ _id: transactionId, userId });
  if (!transaction) {
    throw new AppError('Transaction not found', 404, 'NOT_FOUND');
  }

  return transaction.toJSON();
}

export async function updateTransaction(userId, transactionId, payload) {
  if (!mongoose.isValidObjectId(transactionId)) {
    throw new AppError('Invalid transaction ID', 400, 'INVALID_ID');
  }

  const transaction = await Transaction.findOne({ _id: transactionId, userId });
  if (!transaction) {
    throw new AppError('Transaction not found', 404, 'NOT_FOUND');
  }

  const nextType = payload.type ?? transaction.type;
  const nextCategory = payload.category ?? transaction.category;

  if (!isValidCategoryForType(nextType, nextCategory)) {
    throw new AppError(
      `Category "${nextCategory}" is not supported for ${nextType} transactions`,
      400,
      'VALIDATION_ERROR'
    );
  }

  if (payload.type !== undefined) transaction.type = payload.type;
  if (payload.amount !== undefined) transaction.amountPaise = payload.amount;
  if (payload.category !== undefined) transaction.category = payload.category;
  if (payload.description !== undefined) transaction.description = payload.description;
  if (payload.date !== undefined) transaction.date = payload.date;
  if (payload.paymentMethod !== undefined) transaction.paymentMethod = payload.paymentMethod;
  if (payload.notes !== undefined) transaction.notes = payload.notes;

  await transaction.save();
  return transaction.toJSON();
}

export async function deleteTransaction(userId, transactionId) {
  if (!mongoose.isValidObjectId(transactionId)) {
    throw new AppError('Invalid transaction ID', 400, 'INVALID_ID');
  }

  const deleted = await Transaction.findOneAndDelete({ _id: transactionId, userId });
  if (!deleted) {
    throw new AppError('Transaction not found', 404, 'NOT_FOUND');
  }

  return { message: 'Transaction deleted successfully' };
}
