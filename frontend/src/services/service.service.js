import axiosInstance from "@/utils/AxiosInstance";

export const serviceService = {
  getAll: async () => {
    const response = await axiosInstance.get("/services");
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/services/${id}`);
    return response.data;
  },

  getBySportCenter: async (sportCenterId) => {
    const response = await axiosInstance.get(
      `/services/sportcenter/${sportCenterId}`
    );
    return response.data;
  },

  getByCategory: async (categoryId) => {
    const response = await axiosInstance.get(
      `/services/category/${categoryId}`
    );
    return response.data;
  },

  create: async (data) => {
    const formData = new FormData();

    Object.keys(data).forEach((key) => {
      if (key === "imageFile" && data[key]) {
        formData.append("image", data[key]);
      } else if (data[key] !== undefined && data[key] !== null) {
        formData.append(key, data[key]);
      }
    });

    const response = await axiosInstance.post("/services", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  update: async (id, data) => {
    const formData = new FormData();

    Object.keys(data).forEach((key) => {
      if (key === "imageFile" && data[key]) {
        formData.append("image", data[key]);
      } else if (data[key] !== undefined && data[key] !== null) {
        formData.append(key, data[key]);
      }
    });

    const response = await axiosInstance.put(`/services/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/services/${id}`);
    return response.data;
  },

  search: async (query) => {
    const response = await axiosInstance.get("/services/search", {
      params: query,
    });
    return response.data;
  },

  updateQuantity: async (id, quantity) => {
    const response = await axiosInstance.put(`/services/${id}/quantity`, {
      quantity,
    });
    return response.data;
  },
};
