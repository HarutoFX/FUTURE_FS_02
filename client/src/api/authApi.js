import { apiClient } from './client';

export const authApi = {
  async login(credentials) {
    const { data } = await apiClient.post('/auth/login', credentials);
    return data;
  },

  async logout() {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  },

  async getMe() {
    const { data } = await apiClient.get('/auth/me');
    return data;
  },
};
