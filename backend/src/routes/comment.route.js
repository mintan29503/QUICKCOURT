const express = require("express");
const router = express.Router();
const commentController = require("../controllers/comment.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");
const {
  uploadAnyImages,
  handleUploadError,
  uploadMultipleImages,
} = require("../middlewares/UploadImage");

router.get("/", commentController.getAllComments);
router.get("/:id", commentController.getCommentById);
router.get(
  "/sportcenter/:sportCenterId",
  commentController.getCommentsBySportCenter
);
router.get(
  "/sportcenter/:sportCenterId/stats",
  commentController.getCommentStats
);

router.get(
  "/bookings/can-comment",
  verifyToken,
  allowRoles("Customer"),
  commentController.getBookingsCanComment
);

router.post(
  "/",
  verifyToken,
  allowRoles("Customer"),
  uploadMultipleImages,
  handleUploadError,
  commentController.createComment
);

router.get(
  "/my/comments",
  verifyToken,
  allowRoles("Customer"),
  commentController.getMyComments
);

router.put(
  "/:id",
  verifyToken,
  allowRoles("Customer"),
  uploadAnyImages,
  handleUploadError,
  commentController.updateComment
);

router.get(
  "/admin/all",
  verifyToken,
  allowRoles("Admin"),
  commentController.getAllCommentsForAdmin
);

router.put(
  "/:id/hide",
  verifyToken,
  allowRoles("Admin"),
  commentController.hideComment
);

router.delete(
  "/:id",
  verifyToken,
  allowRoles("Admin"),
  commentController.deleteComment
);

router.put(
  "/:id/active",
  verifyToken,
  allowRoles("Admin"),
  commentController.activeComment
);

module.exports = router;
