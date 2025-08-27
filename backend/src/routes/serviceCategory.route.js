const express = require("express");
const router = express.Router();
const serviceCategoryController = require("../controllers/serviceCategory.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.get("/", serviceCategoryController.getAllServiceCategories);
router.get("/:id", serviceCategoryController.getServiceCategoryById);
router.get(
  "/sportcenter/:sportCenterId",
  serviceCategoryController.getServiceCategoriesBySportCenter
);

router.post(
  "/",
  verifyToken,
  allowRoles("Admin", "Owner"),
  serviceCategoryController.createServiceCategory
);
router.put(
  "/:id",
  verifyToken,
  allowRoles("Admin", "Owner"),
  serviceCategoryController.updateServiceCategory
);
router.delete(
  "/:id",
  verifyToken,
  allowRoles("Admin", "Owner"),
  serviceCategoryController.deleteServiceCategory
);

module.exports = router;
