import { apiClient } from '../../../lib/apiClient';

export async function fetchBudgets({ month, year }) {
  const { data } = await apiClient.get('/budgets', {
    params: { month, year },
  });
  return data.data;
}

export async function createBudget(payload) {
  const { data } = await apiClient.post('/budgets', payload);
  return data.data.budget;
}

export async function updateBudget(id, payload) {
  const { data } = await apiClient.patch(`/budgets/${id}`, payload);
  return data.data.budget;
}

export async function deleteBudget(id) {
  const { data } = await apiClient.delete(`/budgets/${id}`);
  return data.data;
}
