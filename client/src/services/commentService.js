import api from './api';

export const commentService = {
  async list(issueId) {
    const { data } = await api.get(`/comments/issue/${issueId}`);
    return data;
  },
  async add(issueId, body) {
    const { data } = await api.post(`/comments/issue/${issueId}`, { body });
    return data;
  },
  async create(issueId, body) {
    const { data } = await api.post(`/comments/issue/${issueId}`, { body });
    return data;
  },
  async update(commentId, body) {
    const { data } = await api.put(`/comments/${commentId}`, { body });
    return data;
  },
  async remove(commentId) {
    const { data } = await api.delete(`/comments/${commentId}`);
    return data;
  },
};
