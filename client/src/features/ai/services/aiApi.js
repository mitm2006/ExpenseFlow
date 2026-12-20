import { apiClient } from '../../../lib/apiClient';

export async function askAssistant({ question, month, year, history }) {
  const { data } = await apiClient.post('/ai/chat', {
    question,
    month,
    year,
    history,
  });
  return data.data;
}

export async function fetchMonthlyReport({ month, year }) {
  const { data } = await apiClient.get('/ai/monthly-report', {
    params: { month, year },
  });
  return data.data;
}

export async function fetchBudgetSuggestions({ month, year }) {
  const { data } = await apiClient.get('/ai/budget-suggestions', {
    params: { month, year },
  });
  return data.data;
}

export async function parseNaturalLanguageTransaction(text) {
  const { data } = await apiClient.post('/ai/parse-transaction', { text });
  return data.data;
}

export async function fetchSpendingInsights({ month, year }) {
  const { data } = await apiClient.get('/ai/spending-insights', {
    params: { month, year },
  });
  return data.data;
}
