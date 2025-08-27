const express = require("express");
const router = express.Router();
const ownerController = require("../controllers/owner.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");
const { createUploadMiddleware } = require("../middlewares/UploadImage");

const uploadAvatar = createUploadMiddleware("avatar", 1);

router.post("/login", ownerController.login);
router.post("/logout", ownerController.logout);

router.post("/forgot-password", ownerController.forgotPassword);
router.post("/reset-password", ownerController.resetPassword);
router.get("/verify-reset-token", ownerController.verifyResetToken);

router.get(
  "/profile",
  verifyToken,
  allowRoles("Owner"),
  ownerController.getProfile
);

router.put(
  "/profile",
  verifyToken,
  allowRoles("Owner"),
  uploadAvatar,
  ownerController.updateProfile
);

router.post(
  "/change-password",
  verifyToken,
  allowRoles("Owner"),
  ownerController.changePassword
);

router.get(
  "/mysportcenter",
  verifyToken,
  allowRoles("Owner"),
  ownerController.getMySportCenter
);

router.post("/", uploadAvatar, ownerController.createOwner);
router.get("/", ownerController.getAllOwners);

router.get("/:id", ownerController.getOwnerById);
router.put("/:id", uploadAvatar, ownerController.updateOwner);
router.delete("/:id", ownerController.deleteOwner);
router.patch("/:id/status", ownerController.updateOwnerStatus);

module.exports = router;
