import api from './api';

export const interviewService = {
  async startInterview(battleId) {
    const { data } = await api.post(`/interviews/battle/${battleId}/start`);
    return data;
  },
  async getInterview(battleId) {
    const { data } = await api.get(`/interviews/battle/${battleId}`);
    return data;
  },
  async submitAnswer(battleId, payload) {
    const { data } = await api.post(`/interviews/battle/${battleId}/answer`, payload);
    return data;
  },
  async retryEvaluation(battleId) {
    const { data } = await api.post(`/interviews/battle/${battleId}/retry`);
    return data;
  },
  async completeInterview(battleId) {
    const { data } = await api.post(`/interviews/battle/${battleId}/complete`);
    return data;
  },
};
