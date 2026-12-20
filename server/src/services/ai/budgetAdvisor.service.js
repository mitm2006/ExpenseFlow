import { generateStructuredJson } from '../../config/groq.js';
import { listBudgets } from '../budget.service.js';
import { EXPENSE_CATEGORIES } from '../../utils/constants.js';
import { buildFinancialContext } from '../../utils/financialContext.js';
import { budgetAdvisorResponseSchema } from '../../validators/ai.validator.js';

const SYSTEM_PROMPT = `You are ExpenseFlow's AI Budget Advisor.
Analyze the user's current budgets, category spending, and 6-month trend (all amounts in INR).
Return ONLY a valid JSON object with exact keys:
{
  "overallAdvice": "2-3 sentence summary of budget health and saving strategy",
  "recommendations": [
    {
      "category": "one of: ${EXPENSE_CATEGORIES.join(', ')}",
      "actionType": "increase | decrease | keep | create",
      "currentBudgetRupees": 0,
      "suggestedBudgetRupees": 1000,
      "potentialMonthlySavingsRupees": 0,
      "reason": "concise data-backed explanation"
    }
  ]
}
Rules:
- Only use supported expense categories listed above.
- Never invent spending numbers not present in the context.
- Recommendations are advisory only; users must manually apply changes.`;

export async function getBudgetRecommendations(userId, { month, year } = {}) {
  const [context, budgetList] = await Promise.all([
    buildFinancialContext(userId, { month, year }),
    listBudgets(userId, { month, year }),
  ]);

  const aiAdvice = await generateStructuredJson({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Provide budget recommendations for this anonymized INR context:\n${JSON.stringify({
          month: context.month,
          income: context.income,
          expenses: context.expenses,
          categoryBreakdown: context.categoryBreakdown,
          previousCategoryBreakdown: context.previousCategoryBreakdown,
          budgets: context.budgets,
          monthlyTrend: context.monthlyTrend,
        })}`,
      },
    ],
    schema: budgetAdvisorResponseSchema,
    temperature: 0.15,
    maxTokens: 1200,
  });

  const existingBudgetMap = new Map(context.budgets.map((b) => [b.category, b]));
  const existingIdMap = new Map(budgetList.budgets.map((b) => [b.category, b.id]));
  const enrichedRecommendations = aiAdvice.recommendations.map((rec) => {
    const existing = existingBudgetMap.get(rec.category) || null;
    return {
      ...rec,
      existingBudget: existing,
      existingBudgetId: existingIdMap.get(rec.category) || null,
    };
  });

  return {
    period: {
      month: context.monthNumber,
      year: context.year,
      label: context.month,
    },
    budgets: context.budgets,
    overallAdvice: aiAdvice.overallAdvice,
    recommendations: enrichedRecommendations,
  };
}
