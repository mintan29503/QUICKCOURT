const express = require("express");
const router = express.Router();
const recommendationController = require("../controllers/recommendation.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.get(
  "/my-recommendations",
  verifyToken,
  allowRoles("Customer"),
  recommendationController.getRecommendations
);

router.post(
  "/update/:userId",
  verifyToken,
  recommendationController.updateUserRecommendations
);

router.post(
  "/train",
  verifyToken,
  allowRoles("Admin"),
  recommendationController.trainModel
);

router.get(
  "/training-data/:userId",
  verifyToken,
  allowRoles("Admin"),
  recommendationController.getTrainingData
);

router.get(
  "/all-training-data",
  verifyToken,
  allowRoles("Admin"),
  recommendationController.getAllTrainingData
);

router.get(
  "/model-status",
  verifyToken,
  recommendationController.getModelStatus
);

router.post(
  "/train-sync",
  verifyToken,
  allowRoles("Admin"),
  recommendationController.trainModelSync
);

module.exports = router;
