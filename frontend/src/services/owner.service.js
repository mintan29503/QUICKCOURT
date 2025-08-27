import axiosInstance from "@/utils/AxiosInstance";

export const ownerService = {
  login: async (credentials) => {
    const response = await axiosInstance.post("/owners/login", credentials);
    return response.data;
  },

  logout: async () => {
    const response = await axiosInstance.post("/owners/logout");
    return response.data;
  },

  register: async (data) => {
    const formData = new FormData();
    formData.append("fullName", data.fullName);
    formData.append("email", data.email);
    formData.append("password", data.password);
    if (data.phone) {
      formData.append("phone", data.phone);
    }
    if (data.avatarFile) {
      formData.append("image", data.avatarFile);
    }

    const response = await axiosInstance.post("/owners", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  getProfile: async () => {
    const response = await axiosInstance.get("/owners/profile");
    return response.data;
  },

  updateProfile: async (formData) => {
    const response = await axiosInstance.put("/owners/profile", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  changePassword: async (data) => {
    const response = await axiosInstance.post("/owners/change-password", data);
    return response.data;
  },

  getMySportCenter: async () => {
    const response = await axiosInstance.get("/owners/mysportcenter");
    return response.data;
  },

  getAll: async (includeSportCenter = false) => {
    const response = await axiosInstance.get("/owners", {
      params: { includeSportCenter },
    });
    return response.data;
  },

  getAllWithSportCenter: async () => {
    const response = await axiosInstance.get("/owners", {
      params: { includeSportCenter: true },
    });
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/owners/${id}`);
    return response.data;
  },

  create: async (ownerData) => {
    if (ownerData.imageFile) {
      const formData = new FormData();
      formData.append("fullName", ownerData.fullName);
      formData.append("email", ownerData.email);
      formData.append("password", ownerData.password);
      if (ownerData.phone) {
        formData.append("phone", ownerData.phone);
      }
      formData.append("avatar", ownerData.imageFile);

      const response = await axiosInstance.post("/owners", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } else {
      const response = await axiosInstance.post("/owners", ownerData);
      return response.data;
    }
  },

  update: async (id, data) => {
    const formData = new FormData();
    formData.append("fullName", data.fullName);
    formData.append("email", data.email);
    if (data.phone !== undefined) {
      formData.append("phone", data.phone);
    }
    if (data.status) {
      formData.append("status", data.status);
    }
    if (data.imageFile) {
      formData.append("avatar", data.imageFile);
    }

    const response = await axiosInstance.put(`/owners/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/owners/${id}`);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await axiosInstance.patch(`/owners/${id}/status`, {
      status,
    });
    return response.data;
  },
};
