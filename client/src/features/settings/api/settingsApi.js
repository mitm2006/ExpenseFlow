import { apiClient } from '../../../lib/apiClient';

export async function updateProfile(payload) {
  const { data } = await apiClient.patch('/users/me', payload);
  return data.data.user;
}
