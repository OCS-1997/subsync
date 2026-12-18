import api from '@/lib/axiosInstance';

export const cvrService = {
  getVisits: async (params = {}) => {
    const response = await api.get('/cvr/visits', { params });
    return response.data;
  },

  getCalendarVisits: async (startDate, endDate) => {
    const response = await api.get('/cvr/calendar', { params: { startDate, endDate } });
    return response.data;
  },

  getStats: async () => {
    const response = await api.get('/cvr/stats');
    return response.data;
  },

  getUsers: async () => {
    try {
      const response = await api.get('/cvr/users');
      if (Array.isArray(response.data?.data) && response.data.data.length > 0) {
        return response.data;
      }
    } catch {
      // Fallback to /users if /cvr/users is unavailable or unauthorized
    }
    try {
      const res = await api.get('/users');
      const list = Array.isArray(res.data) ? res.data : res.data?.users || res.data?.data || [];
      return {
        success: true,
        data: list.map((u) => ({
          username: u.username,
          name: u.name || u.username,
          email: u.email || '',
          roleName: u.roleName || u.role || '',
          roleKey: u.roleKey || u.role || '',
        })),
      };
    } catch {
      const res = await api.get('/dcr/users');
      const list = Array.isArray(res.data) ? res.data : res.data?.users || res.data?.data || [];
      return { success: true, data: list };
    }
  },

  getCustomerHistory: async (customerId) => {
    const response = await api.get(`/cvr/customers/${customerId}/history`);
    return response.data;
  },

  getVisitById: async (id) => {
    const response = await api.get(`/cvr/visits/${id}`);
    return response.data;
  },

  createVisit: async (data) => {
    const response = await api.post('/cvr/visits', data);
    return response.data;
  },

  updateVisit: async (id, data) => {
    const response = await api.put(`/cvr/visits/${id}`, data);
    return response.data;
  },

  documentVisit: async (id, data) => {
    const response = await api.patch(`/cvr/visits/${id}/document`, data);
    return response.data;
  },

  deleteVisit: async (id) => {
    const response = await api.delete(`/cvr/visits/${id}`);
    return response.data;
  },

  // Findings
  addFinding: async (visitId, data) => {
    const response = await api.post(`/cvr/visits/${visitId}/findings`, data);
    return response.data;
  },

  updateFinding: async (visitId, findingId, data) => {
    const response = await api.patch(`/cvr/visits/${visitId}/findings/${findingId}`, data);
    return response.data;
  },

  deleteFinding: async (visitId, findingId) => {
    const response = await api.delete(`/cvr/visits/${visitId}/findings/${findingId}`);
    return response.data;
  },

  promoteFindingToOpportunity: async (visitId, findingId) => {
    const response = await api.post(`/cvr/visits/${visitId}/findings/${findingId}/promote-opportunity`);
    return response.data;
  },

  // Follow-up Actions
  getFollowUpActions: async (params = {}) => {
    const response = await api.get('/cvr/actions', { params });
    return response.data;
  },

  addFollowUpAction: async (visitId, data) => {
    const response = await api.post(`/cvr/visits/${visitId}/actions`, data);
    return response.data;
  },

  updateFollowUpAction: async (visitId, actionId, data) => {
    const response = await api.patch(`/cvr/visits/${visitId}/actions/${actionId}`, data);
    return response.data;
  },

  deleteFollowUpAction: async (visitId, actionId) => {
    const response = await api.delete(`/cvr/visits/${visitId}/actions/${actionId}`);
    return response.data;
  },
};
