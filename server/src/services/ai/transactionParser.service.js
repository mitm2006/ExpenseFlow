import { generateStructuredJson } from '../../config/groq.js';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../../utils/constants.js';
import { getCurrentISTDate } from '../../utils/date.js';
import { parsedTransactionResponseSchema } from '../../validators/ai.validator.js';

export async function parseNaturalLanguageTransaction(_userId, { text }) {
  const todayIST = getCurrentISTDate();

  const systemPrompt = `You are ExpenseFlow's Natural Language Transaction Parser.
Today's date in Asia/Kolkata (IST) is ${todayIST}.
Convert the user's description into a single JSON object with exact keys:
{
  "type": "expense | income",
  "amount": 450,
  "category": "category matching type",
  "description": "short clean title under 140 chars",
  "paymentMethod": "UPI | Cash | Card | Bank",
  "date": "YYYY-MM-DD",
  "notes": "optional extra context or empty string"
}
Allowed expense categories: ${EXPENSE_CATEGORIES.join(', ')}
Allowed income categories: ${INCOME_CATEGORIES.join(', ')}
Allowed payment methods: ${PAYMENT_METHODS.join(', ')}
Rules:
- Resolve relative dates like "today" (${todayIST}) or "yesterday" accurately against ${todayIST}.
- If payment method is not mentioned, default to "UPI" for small everyday expenses or "Bank" for salary/transfers.
- If no valid positive monetary amount can be determined from the text, return amount as 0 so validation rejects it.`;

  const draft = await generateStructuredJson({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: text },
    ],
    schema: parsedTransactionResponseSchema,
    temperature: 0,
    maxTokens: 1024,
  });

  return {
    draft,
    requiresConfirmation: true,
  };
}
