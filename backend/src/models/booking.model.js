const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    courtId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Court",
      required: true,
    },
    startTime: { type: String, required: true },
    endTime: { type: String },
    bookingDate: { type: Date, required: true },
    price: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "cancelled",
        "completed",
        "paid",
        "no-show",
        "commented",
      ],
      default: "pending",
    },
    createAt: { type: Date, default: Date.now },
    paymentImage: { type: String },
    note: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
