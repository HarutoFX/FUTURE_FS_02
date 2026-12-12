import { apiClient } from './client';

export const analyticsApi = {
  async getSummary() {
    const { data } = await apiClient.get('/analytics/summary');
    return data;
  },
};
