import axiosInstance from "@/utils/AxiosInstance";

export const bookingService = {
  getAll: async () => {
    const response = await axiosInstance.get("/bookings");
    return response.data;
  },

  getBySportCenter: async (sportCenterId) => {
    const response = await axiosInstance.get(
      `/bookings/sportcenter/${sportCenterId}`
    );
    return response.data;
  },

  getByCourt: async (courtId) => {
    const response = await axiosInstance.get(`/bookings/court/${courtId}`);
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/bookings/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post("/bookings", data);
    return response.data;
  },

  createWalkIn: async (data) => {
    const response = await axiosInstance.post("/bookings/walk-in", data);
    return response.data;
  },

  update: async (id, data) => {
    console.log("Booking service - ID:", id);
    console.log("Booking service - Data being sent:", data);
    const response = await axiosInstance.put(`/bookings/${id}`, data);
    console.log("Update booking response:", response);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await axiosInstance.put(`/bookings/${id}/status`, {
      status,
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/bookings/${id}`);
    return response.data;
  },

  checkAvailability: async (params) => {
    const response = await axiosInstance.get("/bookings/check-availability", {
      params,
    });
    return response.data;
  },

  getNext7DaysByCourt: async (courtId) => {
    const response = await axiosInstance.get(
      `/bookings/court/${courtId}/next-7-days`
    );
    return response.data;
  },

  getNext7DaysBySportCenter: async (sportCenterId) => {
    const response = await axiosInstance.get(
      `/bookings/sportcenter/${sportCenterId}/next-7-days`
    );
    return response.data;
  },

  getAvailableSlots: async (courtId, date) => {
    const response = await axiosInstance.get(
      `/bookings/court/${courtId}/available-slots/${date}`
    );
    return response.data;
  },
};
