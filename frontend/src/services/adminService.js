import api from './api';

export const adminService = {
  async login(credentials) {
    const { data } = await api.post('/admin/login', credentials);
    return data;
  },
  async getDashboard() {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  async getUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },
  async getUserDetail(id) {
    const { data } = await api.get(`/admin/users/${id}`);
    return data;
  },
  async updateUserStatus(id, payload) {
    const { data } = await api.patch(`/admin/users/${id}/status`, payload);
    return data;
  },
  async getQuestions() {
    const { data } = await api.get('/admin/questions');
    return data;
  },
  async createQuestion(payload) {
    const { data } = await api.post('/admin/questions', payload);
    return data;
  },
  async updateQuestion(id, payload) {
    const { data } = await api.put(`/admin/questions/${id}`, payload);
    return data;
  },
  async togglePublish(id, isPublished) {
    const { data } = await api.patch(`/admin/questions/${id}/publish`, { isPublished });
    return data;
  },
  async deleteQuestion(id, hard = false) {
    const { data } = await api.delete(`/admin/questions/${id}`, { params: { hard } });
    return data;
  },
  async getBattles(params = {}) {
    const { data } = await api.get('/admin/battles', { params });
    return data;
  },
  async getSubmissions() {
    const { data } = await api.get('/admin/submissions');
    return data;
  },
  async getViolations() {
    const { data } = await api.get('/admin/violations');
    return data;
  },
  async reviewViolation(id, payload) {
    const { data } = await api.patch(`/admin/violations/${id}`, payload);
    return data;
  },
  async getInterviews() {
    const { data } = await api.get('/admin/interviews');
    return data;
  },
  async getAuditLogs() {
    const { data } = await api.get('/admin/audit-logs');
    return data;
  },
  async getSettings() {
    const { data } = await api.get('/admin/settings');
    return data;
  },
  async updateSettings(payload) {
    const { data } = await api.put('/admin/settings', payload);
    return data;
  },
};
