import api from './api';

export const codeReviewService = {
  async createReview(payload) {
    const { data } = await api.post('/code-reviews', payload);
    return data;
  },
  async getMyReviews() {
    const { data } = await api.get('/code-reviews');
    return data;
  },
  async getReviewById(id) {
    const { data } = await api.get(`/code-reviews/${id}`);
    return data;
  },
  async rerunReview(id) {
    const { data } = await api.post(`/code-reviews/${id}/rerun`);
    return data;
  },
};
