const dashboardService = require("../services/dashboard.service");

exports.getCustomerDashboard = async (req, res) => {
  try {
    const customerId = req.userId;
    const dashboard = await dashboardService.getCustomerDashboard(customerId);
    res.json(dashboard);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getOwnerDashboard = async (req, res) => {
  try {
    const ownerId = req.userId;
    const dashboard = await dashboardService.getOwnerDashboard(ownerId);
    res.json(dashboard);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
