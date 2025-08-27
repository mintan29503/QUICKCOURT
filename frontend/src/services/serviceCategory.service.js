import axiosInstance from "@/utils/AxiosInstance";

export const serviceCategoryService = {
  getAll: async () => {
    const response = await axiosInstance.get("/servicecategories");
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/servicecategories/${id}`);
    return response.data;
  },

  getBySportCenter: async (sportCenterId) => {
    const response = await axiosInstance.get(`/servicecategories/sportcenter/${sportCenterId}`);
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post("/servicecategories", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await axiosInstance.put(`/servicecategories/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/servicecategories/${id}`);
    return response.data;
  },
};
