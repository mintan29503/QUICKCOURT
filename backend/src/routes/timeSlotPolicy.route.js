const express = require("express");
const router = express.Router();
const timeSlotPolicyController = require("../controllers/timeSlotPolicy.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.get("/", timeSlotPolicyController.getAllTimeSlotPolicies);
router.get("/:id", timeSlotPolicyController.getTimeSlotPolicyById);
router.get(
  "/court/:courtId",
  timeSlotPolicyController.getTimeSlotPoliciesByCourtId
);

router.get(
  "/court/:courtId/day-pricing",
  timeSlotPolicyController.getDayPricing
);
router.get(
  "/court/:courtId/date-range",
  timeSlotPolicyController.getPoliciesByDateRange
);
router.get(
  "/availability",
  timeSlotPolicyController.getCourtAvailabilityAndPrice
);

router.post(
  "/",
  verifyToken,
  allowRoles("Owner", "Admin"),
  timeSlotPolicyController.createTimeSlotPolicy
);

router.post(
  "/court/:courtId/bulk",
  verifyToken,
  allowRoles("Owner", "Admin"),
  timeSlotPolicyController.bulkCreateTimeSlotPolicies
);

router.put(
  "/:id",
  verifyToken,
  allowRoles("Owner", "Admin"),
  timeSlotPolicyController.updateTimeSlotPolicy
);

router.delete(
  "/:id",
  verifyToken,
  allowRoles("Owner", "Admin"),
  timeSlotPolicyController.deleteTimeSlotPolicy
);
router.delete("/bulk", timeSlotPolicyController.bulkDeleteTimeSlotPolicies);

module.exports = router;
