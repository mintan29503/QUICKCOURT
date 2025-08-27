const express = require("express");
const router = express.Router();
const employeeController = require("../controllers/employee.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");
const { uploadSingleImage } = require("../middlewares/UploadImage");

router.post("/login", employeeController.login);

router.post("/forgot-password", employeeController.forgotPassword);
router.post("/reset-password", employeeController.resetPassword);
router.get("/verify-reset-token", employeeController.verifyResetToken);

router.use(verifyToken);

router.get("/profile", allowRoles("Employee"), employeeController.getProfile);
router.put(
  "/profile",
  allowRoles("Employee"),
  uploadSingleImage,
  employeeController.updateProfile
);
router.post("/logout", allowRoles("Employee"), employeeController.logout);
router.post(
  "/change-password",
  allowRoles("Employee"),
  employeeController.changePassword
);

router.post(
  "/",
  allowRoles("Owner"),
  uploadSingleImage,
  employeeController.createEmployee
);
router.get("/", allowRoles("Owner"), employeeController.getAllEmployees);
router.get(
  "/sport-center/:sportCenterId",
  allowRoles("Owner"),
  employeeController.getEmployeesBySportCenter
);
router.get("/:id", allowRoles("Owner"), employeeController.getEmployeeById);
router.put(
  "/:id",
  allowRoles("Owner"),
  uploadSingleImage,
  employeeController.updateEmployee
);
router.patch(
  "/:id/status",
  allowRoles("Owner"),
  employeeController.updateEmployeeStatus
);
router.delete("/:id", allowRoles("Owner"), employeeController.deleteEmployee);

module.exports = router;
