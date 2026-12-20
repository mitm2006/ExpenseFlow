import { asyncHandler } from '../utils/asyncHandler.js';
import * as budgetService from '../services/budget.service.js';

export const list = asyncHandler(async (req, res) => {
  const data = await budgetService.listBudgets(req.userId, req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

export const create = asyncHandler(async (req, res) => {
  const budget = await budgetService.createBudget(req.userId, req.body);
  res.status(201).json({
    success: true,
    data: { budget },
  });
});

export const update = asyncHandler(async (req, res) => {
  const budget = await budgetService.updateBudget(req.userId, req.params.id, req.body);
  res.status(200).json({
    success: true,
    data: { budget },
  });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await budgetService.deleteBudget(req.userId, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});
