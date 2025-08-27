import axiosInstance from "@/utils/AxiosInstance";

export const sportCenterService = {
  getAll: async () => {
    const response = await axiosInstance.get("/sportcenters");
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/sportcenters/${id}`);
    return response.data;
  },

  // Sửa endpoint này để khớp với backend route
  getByOwner: async () => {
    const response = await axiosInstance.get("/sportcenters/my/centers");
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post("/sportcenters", data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  update: async (id, data) => {
    const response = await axiosInstance.put(`/sportcenters/${id}`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/sportcenters/${id}`);
    return response.data;
  },

  search: async (params) => {
    const response = await axiosInstance.get("/sportcenters/search", {
      params,
    });
    return response.data;
  },
};
