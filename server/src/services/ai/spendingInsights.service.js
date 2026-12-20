import { generateStructuredJson } from '../../config/groq.js';
import {
  buildFinancialContext,
  detectSpendingAnomalies,
} from '../../utils/financialContext.js';
import { spendingInsightsResponseSchema } from '../../validators/ai.validator.js';

const SYSTEM_PROMPT = `You are ExpenseFlow's Spending Insights Explainer.
The backend has already computed verified financial facts and anomalies for the user's selected month (in INR).
Your job is to explain these observations clearly and suggest practical next steps.
Return ONLY a valid JSON object with exact keys:
{
  "headline": "concise 1-sentence summary of spending patterns this month",
  "insights": [
    {
      "title": "short insight headline",
      "category": "category name or Overall / Cash Flow",
      "severity": "info | warning | critical",
      "explanation": "clear explanation citing only the supplied verified facts",
      "suggestedAction": "practical, non-prescriptive action the user can consider"
    }
  ]
}
Rules:
- Never invent transactions, categories, or amounts.
- Base explanations strictly on the supplied backend observations and summary.`;

export async function getSpendingInsights(userId, { month, year } = {}) {
  const context = await buildFinancialContext(userId, { month, year });
  const anomalies = detectSpendingAnomalies(context);

  if (context.expenses === 0 && context.income === 0 && anomalies.length === 0) {
    return {
      period: {
        month: context.monthNumber,
        year: context.year,
        label: context.month,
      },
      headline: `No financial activity recorded yet for ${context.month}.`,
      anomalies: [],
      insights: [],
    };
  }

  const aiResult = await generateStructuredJson({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Explain these backend-verified observations and spending summary:\n${JSON.stringify({
          month: context.month,
          income: context.income,
          expenses: context.expenses,
          previousMonthLabel: context.previousMonthLabel,
          previousMonthExpenses: context.previousMonthExpenses,
          topCategories: context.categoryBreakdown.slice(0, 5),
          verifiedObservations: anomalies,
        })}`,
      },
    ],
    schema: spendingInsightsResponseSchema,
    temperature: 0.15,
    maxTokens: 1100,
  });

  const metricByCategory = new Map(anomalies.map((a) => [a.category, a.metric]));
  const insights = aiResult.insights.map((item) => ({
    ...item,
    verifiedMetric: metricByCategory.get(item.category) || null,
  }));

  return {
    period: {
      month: context.monthNumber,
      year: context.year,
      label: context.month,
    },
    headline: aiResult.headline,
    anomalies,
    insights,
  };
}
