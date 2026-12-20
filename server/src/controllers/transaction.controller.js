import { asyncHandler } from '../utils/asyncHandler.js';
import * as transactionService from '../services/transaction.service.js';

export const list = asyncHandler(async (req, res) => {
  const data = await transactionService.listTransactions(req.userId, req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

export const create = asyncHandler(async (req, res) => {
  const transaction = await transactionService.createTransaction(req.userId, req.body);
  res.status(201).json({
    success: true,
    data: { transaction },
  });
});

export const getById = asyncHandler(async (req, res) => {
  const transaction = await transactionService.getTransactionById(req.userId, req.params.id);
  res.status(200).json({
    success: true,
    data: { transaction },
  });
});

export const update = asyncHandler(async (req, res) => {
  const transaction = await transactionService.updateTransaction(
    req.userId,
    req.params.id,
    req.body
  );
  res.status(200).json({
    success: true,
    data: { transaction },
  });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await transactionService.deleteTransaction(req.userId, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});
