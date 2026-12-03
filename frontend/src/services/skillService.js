import api from './api';

export const skillService = {
  async getAnalysis() {
    const { data } = await api.get('/skills/analysis');
    return data;
  },
  async refreshRoadmap(useAI = true) {
    const { data } = await api.post('/skills/roadmap/refresh', { useAI });
    return data;
  },
  async toggleRecommendation(id, completed) {
    const { data } = await api.patch(`/skills/roadmap/${id}`, { completed });
    return data;
  },
};
