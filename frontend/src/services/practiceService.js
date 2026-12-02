import api from './api';

export const practiceService = {
  async runCode(payload) {
    const { data } = await api.post('/practice/run', payload);
    return data;
  },
  async submitCode(payload) {
    const { data } = await api.post('/practice/submit', payload);
    return data;
  },
  async getHistory(params = {}) {
    const { data } = await api.get('/practice/history', { params });
    return data;
  },
};
