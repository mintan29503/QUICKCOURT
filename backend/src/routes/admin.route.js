const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");
const { createUploadMiddleware } = require("../middlewares/UploadImage");

const uploadAvatar = createUploadMiddleware("avatar", 1);

router.post("/login", adminController.login);

router.post(
  "/logout",
  verifyToken,
  allowRoles("Admin"),
  adminController.logout
);

router.get(
  "/profile",
  verifyToken,
  allowRoles("Admin"),
  adminController.getProfile
);

router.put(
  "/profile",
  verifyToken,
  allowRoles("Admin"),
  uploadAvatar,
  adminController.updateProfile
);

router.post(
  "/change-password",
  verifyToken,
  allowRoles("Admin"),
  adminController.changePassword
);

router.post("/", uploadAvatar, adminController.createAdmin);
router.get("/", verifyToken, allowRoles("Admin"), adminController.getAllAdmins);

router.get("/:id", verifyToken, allowRoles("Admin"), adminController.getAdminById);
router.put("/:id", verifyToken, allowRoles("Admin"), uploadAvatar, adminController.updateAdmin);
router.delete("/:id", verifyToken, allowRoles("Admin"), adminController.deleteAdmin);

module.exports = router;
