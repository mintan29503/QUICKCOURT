const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    serviceCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCategory",
      required: true,
    },
    attribute: { type: String },
    name: { type: String, required: true },
    image: { type: String },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    description: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Service", serviceSchema);
