import { apiClient } from '../../../lib/apiClient';

export async function fetchTransactions(params) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );
  const { data } = await apiClient.get('/transactions', { params: cleanParams });
  return data.data;
}

export async function createTransaction(payload) {
  const { data } = await apiClient.post('/transactions', payload);
  return data.data.transaction;
}

export async function updateTransaction(id, payload) {
  const { data } = await apiClient.patch(`/transactions/${id}`, payload);
  return data.data.transaction;
}

export async function deleteTransaction(id) {
  const { data } = await apiClient.delete(`/transactions/${id}`);
  return data.data;
}
