import { apiClient } from '../../../lib/apiClient';

export async function fetchDashboardSummary({ month, year }) {
  const { data } = await apiClient.get('/dashboard/summary', {
    params: { month, year },
  });
  return data.data;
}
