import { apiClient } from './client';

export const leadsApi = {
  async createPublicLead(payload) {
    const { data } = await apiClient.post('/leads', payload);
    return data;
  },

  async listLeads(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/leads', { params: cleanParams });
    return data;
  },

  async getLeadById(id) {
    const { data } = await apiClient.get(`/leads/${id}`);
    return data;
  },

  async updateLead(id, payload) {
    const { data } = await apiClient.patch(`/leads/${id}`, payload);
    return data;
  },

  async deleteLead(id) {
    const { data } = await apiClient.delete(`/leads/${id}`);
    return data;
  },

  async addNote(id, content) {
    const { data } = await apiClient.post(`/leads/${id}/notes`, { content });
    return data;
  },

  async deleteNote(id, noteId) {
    const { data } = await apiClient.delete(`/leads/${id}/notes/${noteId}`);
    return data;
  },

  async addFollowUp(id, payload) {
    const { data } = await apiClient.post(`/leads/${id}/follow-ups`, payload);
    return data;
  },

  async updateFollowUp(id, followUpId, payload) {
    const { data } = await apiClient.patch(`/leads/${id}/follow-ups/${followUpId}`, payload);
    return data;
  },
};
