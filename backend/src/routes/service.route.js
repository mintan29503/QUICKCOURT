const express = require("express");
const router = express.Router();
const serviceController = require("../controllers/service.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");
const { uploadSingleImage } = require("../middlewares/UploadImage");

router.get("/", serviceController.getAllServices);
router.get("/search", serviceController.searchServices);
router.get("/:id", serviceController.getServiceById);
router.get(
  "/sportcenter/:sportCenterId",
  serviceController.getServicesBySportCenter
);
router.get(
  "/category/:serviceCategoryId",
  serviceController.getServicesByServiceCategory
);

router.use(verifyToken);

router.post("/", uploadSingleImage, serviceController.createService);
router.put("/:id", uploadSingleImage, serviceController.updateService);

router.put("/:id/quantity", serviceController.updateServiceQuantity);
router.put("/:id/decrease-quantity", serviceController.decreaseServiceQuantity);
router.put("/:id/increase-quantity", serviceController.increaseServiceQuantity);

router.delete(
  "/:id",
  allowRoles("Admin", "Owner"),
  serviceController.deleteService
);

module.exports = router;
