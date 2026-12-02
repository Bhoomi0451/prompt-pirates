import api from './api';

export const battleService = {
  async joinMatchmaking() {
    const { data } = await api.post('/battles/matchmaking/join');
    return data;
  },
  async leaveMatchmaking() {
    const { data } = await api.post('/battles/matchmaking/leave');
    return data;
  },
  async getMatchmakingStatus() {
    const { data } = await api.get('/battles/matchmaking/status');
    return data;
  },
  async createPrivateBattle(payload) {
    const { data } = await api.post('/battles/private', payload);
    return data;
  },
  async joinPrivateBattle(inviteCode) {
    const { data } = await api.post(`/battles/join/${inviteCode}`);
    return data;
  },
  async getActiveBattle() {
    const { data } = await api.get('/battles/active');
    return data;
  },
  async getBattleHistory(params = {}) {
    const { data } = await api.get('/battles/history', { params });
    return data;
  },
  async getBattleScorecard(id) {
    const { data } = await api.get(`/battles/${id}/scorecard`);
    return data;
  },
  async getBattleById(id) {
    const { data } = await api.get(`/battles/${id}`);
    return data;
  },
  async cancelBattle(id) {
    const { data } = await api.post(`/battles/${id}/cancel`);
    return data;
  },
  async runCode(id, payload) {
    const { data } = await api.post(`/battles/${id}/run`, payload);
    return data;
  },
  async submitCode(id, payload) {
    const { data } = await api.post(`/battles/${id}/submit`, payload);
    return data;
  },
  async reportViolation(id, payload) {
    const { data } = await api.post(`/battles/${id}/violation`, payload);
    return data;
  },
};
