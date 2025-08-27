import axiosInstance from "@/utils/AxiosInstance";

export const employeeService = {
  login: async (credentials) => {
    try {
      const { email, password } = credentials;
      const response = await axiosInstance.post("/employees/login", {
        email: email.trim().toLowerCase(),
        password,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  logout: async () => {
    const response = await axiosInstance.post("/employees/logout");
    return response.data;
  },

  getProfile: async () => {
    const response = await axiosInstance.get("/employees/profile");
    return response.data;
  },

  updateProfile: async (formData) => {
    const response = await axiosInstance.put("/employees/profile", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  changePassword: async (data) => {
    const response = await axiosInstance.post(
      "/employees/change-password",
      data
    );
    return response.data;
  },

  getAll: async () => {
    const response = await axiosInstance.get("/employees");
    return response.data;
  },

  getBySportCenter: async (sportCenterId) => {
    const response = await axiosInstance.get(
      `/employees/sport-center/${sportCenterId}`
    );
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/employees/${id}`);
    return response.data;
  },

  create: async (data) => {
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("email", data.email);
    formData.append("password", data.password);
    formData.append("phone", data.phone || "");

    if (!data.sportCenterId) {
      throw new Error("SportCenter ID là bắt buộc");
    }
    formData.append("sportCenterId", data.sportCenterId);

    if (data.imageFile) {
      formData.append("image", data.imageFile);
    }

    const response = await axiosInstance.post("/employees", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  update: async (id, data) => {
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("email", data.email);
    if (data.phone !== undefined) {
      formData.append("phone", data.phone);
    }
    if (data.status) {
      formData.append("status", data.status);
    }
    if (data.imageFile) {
      formData.append("image", data.imageFile);
    }

    const response = await axiosInstance.put(`/employees/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/employees/${id}`);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await axiosInstance.patch(`/employees/${id}/status`, {
      status,
    });
    return response.data;
  },
};
