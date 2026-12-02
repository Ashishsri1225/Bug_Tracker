import api from './api';

export const dashboardService = {
  async get() {
    const { data } = await api.get('/dashboard');
    return data;
  },
  async getSummary() {
    const { data } = await api.get('/dashboard');
    return data;
  },
};

export const analyticsService = {
  async get(params = {}) {
    const { data } = await api.get('/analytics', { params });
    return data;
  },
  async getAnalytics(params = {}) {
    const { data } = await api.get('/analytics', { params });
    return data;
  },
};

export const activityService = {
  async list(params = {}) {
    const { data } = await api.get('/activities', { params });
    return data;
  },
};

export const notificationService = {
  async list() {
    const { data } = await api.get('/notifications');
    return data;
  },
  async markRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  async markAllRead() {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },
};
