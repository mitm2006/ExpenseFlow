import { asyncHandler } from '../utils/asyncHandler.js';
import { askFinancialAssistant } from '../services/ai/assistant.service.js';
import { generateMonthlyReport } from '../services/ai/report.service.js';
import { getBudgetRecommendations } from '../services/ai/budgetAdvisor.service.js';
import { parseNaturalLanguageTransaction } from '../services/ai/transactionParser.service.js';
import { getSpendingInsights } from '../services/ai/spendingInsights.service.js';

export const chatWithAI = asyncHandler(async (req, res) => {
  const data = await askFinancialAssistant(req.userId, req.body);
  res.status(200).json({
    success: true,
    data,
  });
});

export const generateMonthlyReportHandler = asyncHandler(async (req, res) => {
  const data = await generateMonthlyReport(req.userId, req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

export const getBudgetSuggestions = asyncHandler(async (req, res) => {
  const data = await getBudgetRecommendations(req.userId, req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

export const parseTransaction = asyncHandler(async (req, res) => {
  const data = await parseNaturalLanguageTransaction(req.userId, req.body);
  res.status(200).json({
    success: true,
    data,
  });
});

export const getSpendingInsightsHandler = asyncHandler(async (req, res) => {
  const data = await getSpendingInsights(req.userId, req.query);
  res.status(200).json({
    success: true,
    data,
  });
});
