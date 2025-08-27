import axiosInstance from "@/utils/AxiosInstance";

export const invoiceService = {
  getAll: async (params = {}) => {
    const response = await axiosInstance.get("/invoices", { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await axiosInstance.get(`/invoices/${id}`);
    console.log("Invoice data fetched:", response.data);
    return response.data;
  },

  getBySportCenter: async (sportCenterId, params = {}) => {
    const response = await axiosInstance.get(
      `/invoices/sportcenter/${sportCenterId}`,
      { params }
    );
    return response.data;
  },

  create: async (data) => {
    const response = await axiosInstance.post("/invoices", data);
    return response.data;
  },

  createServiceInvoice: async (data) => {
    const response = await axiosInstance.post("/invoices/service", data);
    console.log("Service invoice created:", response);
    return response.data;
  },

  update: async (id, data) => {
    const response = await axiosInstance.put(`/invoices/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await axiosInstance.delete(`/invoices/${id}`);
    return response.data;
  },

  print: async (id) => {
    const response = await axiosInstance.get(`/invoices/${id}/print`, {
      responseType: "blob",
    });
    return response.data;
  },
};
