import axiosInstance from "@/utils/AxiosInstance";

const normalizeResponse = (response) => {
  if (response.data) {
    if (response.data.json) {
      return {
        data: response.data.json,
        success: response.data.success || true,
      };
    }

    if (response.data.data) {
      return response.data;
    }

    if (Array.isArray(response.data)) {
      return {
        data: response.data,
        success: true,
      };
    }
  }

  return response.data;
};

export const courtService = {
  getBySportCenter: async (sportCenterId) => {
    const response = await axiosInstance.get(
      `/courts/sportcenter/${sportCenterId}`
    );
    return normalizeResponse(response);
  },

  getById: async (courtId) => {
    const response = await axiosInstance.get(`/courts/${courtId}`);
    return normalizeResponse(response);
  },

  create: async (courtData) => {
    const response = await axiosInstance.post("/courts", courtData);
    return response.data;
  },

  update: async (courtId, courtData) => {
    const response = await axiosInstance.put(`/courts/${courtId}`, courtData);
    return normalizeResponse(response);
  },

  delete: async (courtId) => {
    const response = await axiosInstance.delete(`/courts/${courtId}`);
    return response.data;
  },

  getAll: async (params = {}) => {
    const response = await axiosInstance.get("/courts", { params });
    return normalizeResponse(response);
  },

  getAvailable: async (params) => {
    const response = await axiosInstance.get("/courts/available", { params });
    return normalizeResponse(response);
  },

  getOperatingHours: async (courtId, date) => {
    const response = await axiosInstance.get(
      `/courts/${courtId}/operating-hours`,
      {
        params: { date },
      }
    );
    return response.data;
  },

  getPricing: async (courtId, params) => {
    const response = await axiosInstance.get(`/courts/${courtId}/pricing`, {
      params,
    });
    return response.data;
  },

  getOverviewData: async (sportCenterId, date) => {
    console.log("API call:", { sportCenterId, date });
    const response = await axiosInstance.get(
      `/courts/overview/${sportCenterId}`,
      {
        params: { date },
      }
    );
    console.log("API response:", response.data);
    return response.data;
  },
};

export const getCourts = (sportCenterId) =>
  courtService.getBySportCenter(sportCenterId);
export const getCourtById = (courtId) => courtService.getById(courtId);
export const createCourt = (courtData) => courtService.create(courtData);
export const updateCourt = (courtId, courtData) =>
  courtService.update(courtId, courtData);
export const deleteCourt = (courtId) => courtService.delete(courtId);
export const getAllCourts = (params) => courtService.getAll(params);
export const getAvailableCourts = (params) => courtService.getAvailable(params);
export const getCourtOperatingHours = (courtId, date) =>
  courtService.getOperatingHours(courtId, date);
export const getCourtPricing = (courtId, params) =>
  courtService.getPricing(courtId, params);
export const getCourtOverviewData = (sportCenterId, date) =>
  courtService.getOverviewData(sportCenterId, date);
