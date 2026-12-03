import api from './api';

export const leaderboardService = {
  async getLeaderboard(period = 'global', limit = 50) {
    const { data } = await api.get('/leaderboard', { params: { period, limit } });
    return data;
  },
};
