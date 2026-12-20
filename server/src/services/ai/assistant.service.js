import { generateCompletion } from '../../config/groq.js';
import { buildFinancialContext } from '../../utils/financialContext.js';

const SYSTEM_PROMPT = `You are ExpenseFlow's AI Financial Assistant.
Rules you must strictly follow:
1. Analyze ONLY the supplied JSON financial context in INR (₹).
2. Never invent, guess, or extrapolate transaction figures or balances that are not present in the context.
3. Clearly distinguish verified financial observations from practical suggestions/recommendations.
4. Never claim that you modified transactions, budgets, or account settings.
5. Never promise or guarantee investment returns.
6. Keep explanations clear, concise, structured, and helpful for personal finance management.`;

export async function askFinancialAssistant(userId, { question, month, year, history = [] }) {
  const context = await buildFinancialContext(userId, { month, year });

  const historyMessages = history.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'system',
      content: `Authenticated user financial context (anonymized, amounts in INR):\n${JSON.stringify(context)}`,
    },
    ...historyMessages,
    { role: 'user', content: question },
  ];

  const answer = await generateCompletion({
    messages,
    jsonMode: false,
    temperature: 0.2,
    maxTokens: 900,
  });

  return {
    answer,
    period: {
      month: context.monthNumber,
      year: context.year,
      label: context.month,
    },
    contextSnapshot: {
      income: context.income,
      expenses: context.expenses,
      balance: context.balance,
      previousMonthExpenses: context.previousMonthExpenses,
    },
  };
}
