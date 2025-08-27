const reportService = require("../services/report.service");
const adminReportService = require("../services/admin-report.service");

module.exports = {
  getDashboardData: async (req, res) => {
    console.log("Fetching owner dashboard data...");
    try {
      const { startDate, endDate, sportCenterId } = req.query;
      console.log("Query parameters:", { startDate, endDate, sportCenterId });
      const ownerId = req.userId;

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng cung cấp cả startDate và endDate",
        });
      }

      const data = await reportService.getDashboardData(
        startDate,
        endDate,
        sportCenterId
      );
      return res.status(200).json({ success: true, data });
    } catch (error) {
      console.error("Dashboard data error:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  getAdminDashboardData: async (req, res) => {
    console.log("Fetching admin dashboard data...");
    try {
      const { startDate, endDate } = req.query;
      console.log("Query parameters:", { startDate, endDate });

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng cung cấp cả startDate và endDate",
        });
      }

      const data = await adminReportService.getAdminDashboardData(
        startDate,
        endDate
      );
      return res.status(200).json({ success: true, data });
    } catch (error) {
      console.error("Admin dashboard data error:", error);
      return res.status(500).json({ success: false, message: error.message });
    }
  },
};
