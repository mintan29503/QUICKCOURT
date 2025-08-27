import axiosInstance from "@/utils/AxiosInstance";

export const adminService = {
  login: async (credentials) => {
    const response = await axiosInstance.post("/admins/login", credentials);
    return response.data;
  },

  logout: async () => {
    const response = await axiosInstance.post("/admins/logout");
    return response.data;
  },

  getProfile: async () => {
    const response = await axiosInstance.get("/admins/profile");
    return response.data;
  },

  updateProfile: async (formData) => {
    const response = await axiosInstance.put("/admins/profile", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  changePassword: async (data) => {
    const response = await axiosInstance.post("/admins/change-password", data);
    return response.data;
  },

  getAll: async () => {
    const response = await axiosInstance.get("/admins");
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/admins/${id}`);
    return response.data;
  },

  create: async (formData) => {
    const response = await axiosInstance.post("/admins", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  update: async (id, formData) => {
    const response = await axiosInstance.put(`/admins/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/admins/${id}`);
    return response.data;
  },
};
