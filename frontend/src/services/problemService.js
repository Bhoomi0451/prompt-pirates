import api from './api';

export const problemService = {
  async getProblems(params = {}) {
    const { data } = await api.get('/problems', { params });
    return data;
  },
  async getProblemById(id) {
    const { data } = await api.get(`/problems/${id}`);
    return data;
  },
  async getProblemAdmin(id) {
    const { data } = await api.get(`/problems/${id}/admin`);
    return data;
  },
  async createProblem(payload) {
    const { data } = await api.post('/problems', payload);
    return data;
  },
  async updateProblem(id, payload) {
    const { data } = await api.put(`/problems/${id}`, payload);
    return data;
  },
  async deleteProblem(id) {
    const { data } = await api.delete(`/problems/${id}`);
    return data;
  },
};
