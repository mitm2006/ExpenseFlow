import { generateStructuredJson } from '../../config/groq.js';
import { buildFinancialContext } from '../../utils/financialContext.js';
import { monthlyReportResponseSchema } from '../../validators/ai.validator.js';

const SYSTEM_PROMPT = `You are ExpenseFlow's AI Monthly Financial Report generator.
Analyze ONLY the provided JSON financial context (amounts in INR) and return a valid JSON object with exact keys:
{
  "summary": "2-4 sentence executive overview citing exact figures from the context",
  "positiveHabits": ["up to 4 concise strengths backed by the data"],
  "attentionAreas": ["up to 4 concise risks or overspending areas backed by the data"],
  "recommendations": ["1 to 5 practical next-step recommendations clearly framed as suggestions"]
}
Never invent figures, never claim to modify database records, and never guarantee investment returns.`;

export async function generateMonthlyReport(userId, { month, year } = {}) {
  const context = await buildFinancialContext(userId, { month, year });

  const report = await generateStructuredJson({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `Generate the monthly financial report for this anonymized INR context:\n${JSON.stringify(context)}`,
      },
    ],
    schema: monthlyReportResponseSchema,
    temperature: 0.15,
    maxTokens: 1100,
  });

  return {
    period: {
      month: context.monthNumber,
      year: context.year,
      label: context.month,
      previousMonthLabel: context.previousMonthLabel,
    },
    metrics: {
      income: context.income,
      expenses: context.expenses,
      balance: context.balance,
      lifetimeBalance: context.lifetimeBalance,
      previousMonthExpenses: context.previousMonthExpenses,
      expenseChangePercent: context.expenseChangePercent,
      topCategory: context.categoryBreakdown[0] || null,
      categoryBreakdown: context.categoryBreakdown,
      budgets: context.budgets,
    },
    report,
  };
}
