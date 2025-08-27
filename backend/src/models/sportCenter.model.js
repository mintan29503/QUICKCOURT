const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
  {
    province: { type: String, required: true, default: "Chưa cập nhật" },
    district: { type: String, required: true, default: "Chưa cập nhật" },
    ward: { type: String, required: true, default: "Chưa cập nhật" },
    street: { type: String, required: true, default: "Chưa cập nhật" },
  },
  { _id: false }
);

const ownerPaymentMethodSchema = new mongoose.Schema(
  {
    methodType: { type: String, required: true },
    accountName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    bankName: { type: String },
    qrCodeImage: { type: String },
    instruction: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const sportCenterSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Owner",
      required: true,
    },
    name: {
      type: String,
      required: true,
      default: "Trung tâm thể thao mới",
    },
    address: {
      type: addressSchema,
      required: true,
      default: () => ({
        province: "Chưa cập nhật",
        district: "Chưa cập nhật",
        ward: "Chưa cập nhật",
        street: "Chưa cập nhật",
      }),
    },
    latitude: { type: Number },
    longitude: { type: Number },
    description: {
      type: String,
      default: "Mô tả sẽ được cập nhật sau",
    },
    amenities: { type: [String], default: [] },
    avatarImage: { type: String },
    bigImage: { type: String },
    courtImage: { type: [String], default: [] },
    ownerPaymentMethods: { type: [ownerPaymentMethodSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SportCenter", sportCenterSchema);
