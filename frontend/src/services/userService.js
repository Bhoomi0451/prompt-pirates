import api from './api';

export const userService = {
  async getProfile() {
    const { data } = await api.get('/users/profile');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await api.put('/users/profile', payload);
    return data;
  },
  async getDashboard() {
    const { data } = await api.get('/users/dashboard');
    return data;
  },
  async getAnalytics() {
    const { data } = await api.get('/users/analytics');
    return data;
  },
  async updatePassword(payload) {
    const { data } = await api.put('/users/password', payload);
    return data;
  },
};
