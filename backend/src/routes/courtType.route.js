const express = require("express");
const router = express.Router();
const courtTypeController = require("../controllers/courtType.controller");
const {
  createUploadMiddleware,
  handleUploadError,
} = require("../middlewares/UploadImage");

const uploadCourtTypeIcon = createUploadMiddleware("imageIcon", 1);

router.get("/", courtTypeController.getAllcourtTypes);
router.get("/:id", courtTypeController.getcourtTypeById);

router.post(
  "/",
  uploadCourtTypeIcon,
  handleUploadError,
  courtTypeController.createcourtType
);

router.put(
  "/:id",
  uploadCourtTypeIcon,
  handleUploadError,
  courtTypeController.updatecourtType
);

router.delete("/:id", courtTypeController.deletecourtType);

module.exports = router;
