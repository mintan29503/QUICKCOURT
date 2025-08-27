const mongoose = require("mongoose");

const operatingHourSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    open: { type: String, required: true },
    close: { type: String, required: true },
  },
  { _id: false }
);

const courtSchema = new mongoose.Schema(
  {
    sportCenterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SportCenter",
      required: true,
    },
    courtTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "courtType",
      required: true,
    },
    name: { type: String, required: true },
    defaultPrice: { type: Number, required: true },
    operatingHour: [operatingHourSchema],
    methodPayment: [
      {
        type: String,
        enum: ["cash", "banking", "momo", "vnpay", "card"],
        default: ["cash"],
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Court", courtSchema);
