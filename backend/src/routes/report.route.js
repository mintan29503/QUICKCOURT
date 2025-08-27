const express = require("express");
const router = express.Router();
const reportController = require("../controllers/report.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.get(
  "/dashboard-data",
  verifyToken,
  allowRoles("Owner"),
  reportController.getDashboardData
);

router.get(
  "/admin-dashboard-data",
  verifyToken,
  allowRoles("Admin"),
  reportController.getAdminDashboardData
);

module.exports = router;
