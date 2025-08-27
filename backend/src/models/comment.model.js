const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },
    content: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    status: {
      type: String,
      enum: ["active", "hidden", "deleted"],
      default: "active",
    },
    commentImages: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

commentSchema.index({ bookingId: 1 });
commentSchema.index({ customerId: 1 });

module.exports = mongoose.model("Comment", commentSchema);
