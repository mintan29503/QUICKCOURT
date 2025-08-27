import axiosInstance from "@/utils/AxiosInstance";

export const customerService = {
  getAll: async () => {
    const response = await axiosInstance.get("/customers");
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/customers/${id}`);
    return response.data;
  },

  create: async (data) => {
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("email", data.email);
    formData.append("password", data.password);
    formData.append("phone", data.phone);
    if (data.trustPoint !== undefined) {
      formData.append("trustPoint", data.trustPoint.toString());
    }

    if (data.imageFile) {
      formData.append("image", data.imageFile);
    }

    const response = await axiosInstance.post("/customers", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  update: async (id, data) => {
    if (data instanceof FormData) {
      const response = await axiosInstance.put(`/customers/${id}`, data, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    }

    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("email", data.email);
    if (data.phone !== undefined) {
      formData.append("phone", data.phone);
    }
    if (data.status) {
      formData.append("status", data.status);
    }
    if (data.trustPoint !== undefined) {
      formData.append("trustPoint", data.trustPoint.toString());
    }
    if (data.avatar) {
      formData.append("image", data.avatar);
    } else if (data.imageFile) {
      formData.append("image", data.imageFile);
    }

    console.warn("FormData content:", formData);
    const response = await axiosInstance.put(`/customers/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/customers/${id}`);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await axiosInstance.patch(`/customers/${id}/status`, {
      status,
    });
    return response.data;
  },

  changePassword: async (data) => {
    const response = await axiosInstance.post(
      "/customers/change-password",
      data
    );
    return response.data;
  },
};
