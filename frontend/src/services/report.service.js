import axiosInstance from "@/utils/AxiosInstance";

export const reportService = {
  /**
   * Lấy tất cả dữ liệu dashboard cho owner
   * @param {string} startDate - Ngày bắt đầu (YYYY-MM-DD)
   * @param {string} endDate - Ngày kết thúc (YYYY-MM-DD)
   * @param {string} sportCenterId - ID của trung tâm thể thao (optional)
   */
  getDashboardData: async (startDate, endDate, sportCenterId = null) => {
    console.log("Fetching owner dashboard data...");
    const params = { startDate, endDate };
    if (sportCenterId) {
      params.sportCenterId = sportCenterId;
    }

    const response = await axiosInstance.get("/reports/dashboard-data", {
      params,
    });
    return response.data;
  },

  /**
   * Lấy tất cả dữ liệu dashboard cho admin
   * @param {string} startDate - Ngày bắt đầu (YYYY-MM-DD)
   * @param {string} endDate - Ngày kết thúc (YYYY-MM-DD)
   */
  getAdminDashboardData: async (startDate, endDate) => {
    console.log("Fetching admin dashboard data...");
    const params = { startDate, endDate };

    const response = await axiosInstance.get("/reports/admin-dashboard-data", {
      params,
    });
    return response.data;
  },
};
