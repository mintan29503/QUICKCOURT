const commentService = require("../services/comment.service");

exports.createComment = async (req, res) => {
  try {
    const customerId = req.userId;

    let commentImages = [];

    if (req.files && req.files.length > 0) {
      commentImages = req.files
        .filter((file) => file.fieldname === "images")
        .map((file) => file.path);
    }

    const commentData = {
      ...req.body,
      customerId,
      commentImages,
    };

    const result = await commentService.createComment(commentData);

    res.status(201).json({
      success: true,
      data: result,
      message: "Comment created successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAllComments = async (req, res) => {
  try {
    const comments = await commentService.getAllComments();

    res.json({
      success: true,
      data: comments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getCommentById = async (req, res) => {
  try {
    const comment = await commentService.getCommentById(req.params.id);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    res.json({
      success: true,
      data: comment,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getCommentsBySportCenter = async (req, res) => {
  try {
    const comments = await commentService.getCommentsBySportCenterId(
      req.params.sportCenterId
    );

    res.json({
      success: true,
      data: comments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getMyComments = async (req, res) => {
  try {
    const customerId = req.userId;
    const comments = await commentService.getCommentsByCustomerId(customerId);

    res.json({
      success: true,
      data: comments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBookingsCanComment = async (req, res) => {
  try {
    const customerId = req.userId;
    const bookings = await commentService.getBookingsCanComment(customerId);

    res.json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateComment = async (req, res) => {
  try {
    const customerId = req.userId;
    const commentId = req.params.id;

    const canUpdate = await commentService.checkCommentOwnership(
      commentId,
      customerId
    );

    if (!canUpdate.success) {
      return res.status(canUpdate.status).json({
        success: false,
        message: canUpdate.message,
      });
    }

    const updateData = { ...req.body };

    if (req.files && req.files.length > 0) {
      const newImages = req.files
        .filter((file) => file.fieldname === "commentImages")
        .map((file) => file.path);

      if (req.body.keepExistingImages === "true") {
        const existingComment = await commentService.getCommentById(commentId);
        const existingImages = existingComment.commentImages || [];
        updateData.commentImages = [...existingImages, ...newImages];
      } else {
        updateData.commentImages = newImages;
      }
    }

    if (updateData.keepExistingImages) {
      delete updateData.keepExistingImages;
    }

    const comment = await commentService.updateComment(commentId, updateData);

    res.json({
      success: true,
      data: comment,
      message: "Comment updated successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteCommentImage = async (req, res) => {
  try {
    const customerId = req.userId;
    const commentId = req.params.id;
    const imageIndex = parseInt(req.params.imageIndex);

    const comment = await commentService.getCommentById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    if (comment.customerId._id.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: "You can only modify your own comments",
      });
    }

    if (
      !comment.commentImages ||
      imageIndex < 0 ||
      imageIndex >= comment.commentImages.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid image index",
      });
    }

    comment.commentImages.splice(imageIndex, 1);
    await comment.save();

    res.json({
      success: true,
      data: comment,
      message: "Image deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.hideComment = async (req, res) => {
  try {
    const commentId = req.params.id;
    const comment = await commentService.hideComment(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    res.json({
      success: true,
      data: comment,
      message: "Comment hidden successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getCommentStats = async (req, res) => {
  try {
    const sportCenterId = req.params.sportCenterId;
    const stats = await commentService.getCommentStatsBySportCenter(
      sportCenterId
    );

    res.json({
      success: true,
      data: stats[0] || {
        totalComments: 0,
        averageRating: 0,
        rating5: 0,
        rating4: 0,
        rating3: 0,
        rating2: 0,
        rating1: 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAllCommentsForAdmin = async (req, res) => {
  try {
    const comments = await commentService.getAllCommentsForAdmin();

    res.json({
      success: true,
      data: comments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const commentId = req.params.id;
    await commentService.deleteComment(commentId);

    res.json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.activeComment = async (req, res) => {
  try {
    const commentId = req.params.id;
    const comment = await commentService.activeComment(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    res.json({
      success: true,
      data: comment,
      message: "Comment activated successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
