import axiosInstance from "@/utils/AxiosInstance";

export const courtTypeService = {
  getAll: async () => {
    const response = await axiosInstance.get("/courttypes");
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/courttypes/${id}`);
    return response.data;
  },

  create: async (data) => {
    const formData = new FormData();
    formData.append("name", data.name);
    if (data.description) {
      formData.append("description", data.description);
    }
    if (data.imageFile) {
      formData.append("imageIcon", data.imageFile);
    }

    const response = await axiosInstance.post("/courttypes", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  update: async (id, data) => {
    const formData = new FormData();
    formData.append("name", data.name);
    if (data.description !== undefined) {
      formData.append("description", data.description);
    }
    if (data.imageFile) {
      formData.append("imageIcon", data.imageFile);
    }

    const response = await axiosInstance.put(`/courttypes/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/courttypes/${id}`);
    return response.data;
  },
};
