const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboard.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.get(
  "/customer",
  verifyToken,
  allowRoles("Customer"),
  dashboardController.getCustomerDashboard
);
router.get(
  "/owner",
  verifyToken,
  allowRoles("Owner"),
  dashboardController.getOwnerDashboard
);

module.exports = router;
