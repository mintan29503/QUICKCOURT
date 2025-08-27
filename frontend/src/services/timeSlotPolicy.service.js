import axiosInstance from "@/utils/AxiosInstance";

export const timeSlotPolicyService = {
  getAll: async (params = {}) => {
    const response = await axiosInstance.get("/timeslotpolicies", { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/timeslotpolicies/${id}`);
    return response.data;
  },

  getByCourt: async (courtId, params = {}) => {
    const response = await axiosInstance.get(
      `/timeslotpolicies/court/${courtId}`,
      { params }
    );
    return response.data;
  },

  getByDateRange: async (courtId, startDate, endDate) => {
    const response = await axiosInstance.get(
      `/timeslotpolicies/court/${courtId}/date-range`,
      {
        params: { startDate, endDate },
      }
    );
    return response.data;
  },

  getDayPricing: async (courtId, date) => {
    const response = await axiosInstance.get(
      `/timeslotpolicies/court/${courtId}/day-pricing`,
      {
        params: { date },
      }
    );
    return response.data;
  },

  getAvailabilityAndPrice: async (courtId, date, time) => {
    const response = await axiosInstance.get("/timeslotpolicies/availability", {
      params: { courtId, date, time },
    });
    return response.data;
  },

  create: async (policyData) => {
    const response = await axiosInstance.post("/timeslotpolicies", policyData);
    return response.data;
  },

  bulkCreate: async (courtId, policies) => {
    const response = await axiosInstance.post(
      `/timeslotpolicies/court/${courtId}/bulk`,
      { policies }
    );
    return response.data;
  },

  update: async (policyId, policyData) => {
    const response = await axiosInstance.put(
      `/timeslotpolicies/${policyId}`,
      policyData
    );
    return response.data;
  },

  delete: async (policyId) => {
    const response = await axiosInstance.delete(
      `/timeslotpolicies/${policyId}`
    );
    return response.data;
  },

  bulkDelete: async (policyIds) => {
    const response = await axiosInstance.post("/timeslotpolicies/bulk-delete", {
      policyIds: policyIds,
    });
    return response.data;
  },
};

export const RULE_TYPES = {
  FIXED_WEEKLY_PRICE: {
    value: "FIXED_WEEKLY_PRICE",
    label: "Giá cố định theo tuần",
    description: "Đặt giá cố định cho các ngày và khung giờ lặp lại hàng tuần",
  },
  SPECIAL_DATE_PRICE: {
    value: "SPECIAL_DATE_PRICE",
    label: "Giá đặc biệt theo ngày",
    description: "Đặt giá cho một ngày cụ thể",
  },
  WEEKLY_BUSY_SLOT: {
    value: "WEEKLY_BUSY_SLOT",
    label: "Bận theo tuần",
    description: "Đánh dấu sân bận theo khung giờ cố định hàng tuần",
  },
  SPECIAL_DATE_BUSY: {
    value: "SPECIAL_DATE_BUSY",
    label: "Bận ngày đặc biệt",
    description: "Đánh dấu sân bận cho một ngày đặc biệt",
  },
};

export const BUSY_STATUSES = {
  BUSY: { value: "BUSY", label: "Bận" },
  MAINTENANCE: { value: "MAINTENANCE", label: "Bảo trì" },
  RESERVED: { value: "RESERVED", label: "Đã đặt trước" },
  UNAVAILABLE: { value: "UNAVAILABLE", label: "Không khả dụng" },
};
