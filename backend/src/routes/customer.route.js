const express = require("express");
const router = express.Router();
const customerController = require("../controllers/customer.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");
const { uploadSingleImage } = require("../middlewares/UploadImage");

router.post("/", uploadSingleImage, customerController.createCustomer);
router.get("/", customerController.getAllCustomers);
router.get("/:id", customerController.getCustomerById);
router.put("/:id", uploadSingleImage, customerController.updateCustomer);
router.patch("/:id/status", customerController.updateCustomerStatus);
router.delete("/:id", customerController.deleteCustomer);
router.post("/login", customerController.login);
router.post(
  "/logout",
  verifyToken,
  allowRoles("Customer"),
  customerController.logout
);
router.post(
  "/change-password",
  verifyToken,
  allowRoles("Customer"),
  customerController.changePassword
);

module.exports = router;
