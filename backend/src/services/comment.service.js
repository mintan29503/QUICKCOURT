const Comment = require("../models/comment.model");
const Booking = require("../models/booking.model");
const mongoose = require("mongoose");
const recommendationService = require("./recommendation.service");

exports.createComment = async (data) => {
  const booking = await Booking.findById(data.bookingId).populate({
    path: "courtId",
    populate: {
      path: "sportCenterId",
    },
  });

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.customerId.toString() !== data.customerId.toString()) {
    throw new Error("You can only comment on your own bookings");
  }

  if (booking.status !== "completed") {
    throw new Error("You can only comment on completed bookings");
  }

  const existingComment = await Comment.findOne({ bookingId: data.bookingId });
  if (existingComment) {
    throw new Error("This booking has already been commented");
  }

  const newComment = await Comment.create(data);

  recommendationService
    .triggerRecommendationUpdate()
    .catch((err) =>
      console.error(
        "Error triggering recommendation update after comment creation:",
        err
      )
    );

  return Comment.findById(newComment._id)
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address",
        },
      },
    });
};

exports.getAllComments = async () =>
  Comment.find({ status: "active" })
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address.province address.district",
        },
      },
    })
    .sort({ createdAt: -1 });

exports.getAllCommentsForAdmin = async () =>
  Comment.find()
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address.province address.district",
        },
      },
    })
    .sort({ createdAt: -1 });

exports.getCommentById = async (id) =>
  Comment.findById(id)
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address",
        },
      },
    });

exports.getCommentsBySportCenterId = async (sportCenterId) => {
  const bookings = await Booking.find({
    status: "commented",
  }).populate({
    path: "courtId",
    match: { sportCenterId: sportCenterId },
  });

  const validBookingIds = bookings
    .filter((booking) => booking.courtId !== null)
    .map((booking) => booking._id);

  return Comment.find({
    bookingId: { $in: validBookingIds },
    status: "active",
  })
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name",
      },
    })
    .sort({ createdAt: -1 });
};

exports.getCommentsByCustomerId = async (customerId) =>
  Comment.find({ customerId, status: { $ne: "deleted" } })
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address.province address.district",
        },
      },
    })
    .sort({ createdAt: -1 });

exports.checkCommentOwnership = async (commentId, userId) => {
  const comment = await Comment.findById(commentId);

  if (!comment) {
    return {
      success: false,
      status: 404,
      message: "Comment not found",
    };
  }

  if (comment.customerId.toString() !== userId) {
    return {
      success: false,
      status: 403,
      message: "You can only modify your own comments",
    };
  }

  return { success: true };
};

exports.updateComment = async (id, data) => {
  if (data.bookingId) {
    delete data.bookingId;
  }

  if (data.customerId) {
    delete data.customerId;
  }

  return Comment.findByIdAndUpdate(id, data, { new: true })
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address",
        },
      },
    });
};

exports.deleteComment = async (id) => Comment.findByIdAndDelete(id);

exports.hideComment = async (id) =>
  Comment.findByIdAndUpdate(id, { status: "hidden" }, { new: true });

exports.activeComment = async (id) =>
  Comment.findByIdAndUpdate(id, { status: "active" }, { new: true });

exports.getCommentStatsBySportCenter = async (sportCenterId) => {
  const bookings = await Booking.find({
    status: "commented",
  }).populate({
    path: "courtId",
    match: { sportCenterId: sportCenterId },
    select: "_id",
  });

  const validBookingIds = bookings
    .filter((booking) => booking.courtId !== null)
    .map((booking) => booking._id);

  return Comment.aggregate([
    {
      $match: {
        bookingId: { $in: validBookingIds },
        status: "active",
      },
    },
    {
      $group: {
        _id: null,
        totalComments: { $sum: 1 },
        averageRating: { $avg: "$rating" },
        ratingDistribution: {
          $push: "$rating",
        },
      },
    },
    {
      $project: {
        totalComments: 1,
        averageRating: { $round: ["$averageRating", 1] },
        rating5: {
          $size: {
            $filter: {
              input: "$ratingDistribution",
              cond: { $eq: ["$$this", 5] },
            },
          },
        },
        rating4: {
          $size: {
            $filter: {
              input: "$ratingDistribution",
              cond: { $eq: ["$$this", 4] },
            },
          },
        },
        rating3: {
          $size: {
            $filter: {
              input: "$ratingDistribution",
              cond: { $eq: ["$$this", 3] },
            },
          },
        },
        rating2: {
          $size: {
            $filter: {
              input: "$ratingDistribution",
              cond: { $eq: ["$$this", 2] },
            },
          },
        },
        rating1: {
          $size: {
            $filter: {
              input: "$ratingDistribution",
              cond: { $eq: ["$$this", 1] },
            },
          },
        },
      },
    },
  ]);
};

exports.getBookingsCanComment = async (customerId) => {
  const completedBookings = await Booking.find({
    customerId,
    status: "completed",
  }).populate({
    path: "courtId",
    select: "name sportCenterId",
    populate: {
      path: "sportCenterId",
      select: "name",
    },
  });

  const bookingIds = completedBookings.map((booking) => booking._id);

  const commentedBookings = await Comment.find({
    bookingId: { $in: bookingIds },
  }).distinct("bookingId");

  const bookingsCanComment = completedBookings.filter(
    (booking) =>
      !commentedBookings.some((id) => id.toString() === booking._id.toString())
  );

  return bookingsCanComment;
};

exports.removeImageAtIndex = async (commentId, imageIndex) => {
  const comment = await Comment.findById(commentId);

  if (!comment) {
    throw new Error("Comment not found");
  }

  if (!comment.commentImages || comment.commentImages.length === 0) {
    throw new Error("No images to delete");
  }

  if (imageIndex < 0 || imageIndex >= comment.commentImages.length) {
    throw new Error("Invalid image index");
  }

  comment.commentImages.splice(imageIndex, 1);
  await comment.save();

  return Comment.findById(commentId)
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address",
        },
      },
    });
};

exports.getAllCommentsAdmin = async () =>
  Comment.find()
    .populate("customerId", "name avatarImage")
    .populate({
      path: "bookingId",
      select: "bookingDate startTime endTime courtId",
      populate: {
        path: "courtId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name address.province address.district",
        },
      },
    })
    .sort({ createdAt: -1 });
