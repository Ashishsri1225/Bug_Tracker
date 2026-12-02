import api from './api';

export const issueService = {
  async list(params = {}) {
    const { data } = await api.get('/issues', { params });
    return data;
  },
  async getById(id) {
    const { data } = await api.get(`/issues/${id}`);
    return data;
  },
  async create(formData) {
    const isFormData = formData instanceof FormData;
    const { data } = await api.post('/issues', formData, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    return data;
  },
  async update(id, payload) {
    const { data } = await api.patch(`/issues/${id}`, payload);
    return data;
  },
  async uploadAttachments(id, formData) {
    const { data } = await api.post(`/issues/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/issues/${id}`);
    return data;
  },
};
