import { useQuery } from '@tanstack/react-query';
import { apiClient } from './apiClient';

export function useMeta() {
  return useQuery({
    queryKey: ['meta'],
    queryFn: async () => {
      const { data } = await apiClient.get('/meta');
      return data.data;
    },
    staleTime: Infinity,
  });
}
