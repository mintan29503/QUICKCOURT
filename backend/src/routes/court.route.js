const express = require("express");
const router = express.Router();
const courtController = require("../controllers/court.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.get("/", courtController.getAllCourts);
router.get("/search", courtController.searchCourts);
router.get(
  "/overview/:sportCenterId",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee"),
  courtController.getCourtOverview
);
router.get("/:id", courtController.getCourtById);
router.get(
  "/sportcenter/:sportCenterId",
  courtController.getCourtsBySportCenter
);
router.get("/courttype/:courtTypeId", courtController.getCourtsBycourtType);

router.post(
  "/",
  verifyToken,
  allowRoles("Owner", "Admin"),
  courtController.createCourt
);
router.put(
  "/:id",
  verifyToken,
  allowRoles("Owner", "Admin"),
  courtController.updateCourt
);
router.delete(
  "/:id",
  verifyToken,
  allowRoles("Admin", "Owner"),
  courtController.deleteCourt
);

module.exports = router;
