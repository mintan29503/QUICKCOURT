const express = require("express");
const router = express.Router();
const sportCenterController = require("../controllers/sportCenter.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const { uploadSportCenterImages } = require("../middlewares/UploadImage");

router.get("/", sportCenterController.getAllSportCenters);
router.get("/search", sportCenterController.searchSportCenters);
router.get("/:id", sportCenterController.getSportCenterById);

router.use(authMiddleware.verifyToken);

router.get("/my/centers", sportCenterController.getMySportCenters);

router.post("/", uploadSportCenterImages, sportCenterController.createSportCenter);
router.put("/:id", uploadSportCenterImages, sportCenterController.updateSportCenter);

router.delete("/:id", sportCenterController.deleteSportCenter);

module.exports = router;
