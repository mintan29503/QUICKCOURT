const mongoose = require("mongoose");

const invoiceDetailSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    subtotal: { type: Number, required: true },
  },
  { _id: true }
);

const invoiceSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
    },
    type: {
      type: String,
      enum: ["booking", "service", "walk-in"],
      default: "booking",
    },
    totalAmount: { type: Number, required: true },
    serviceAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    finalAmount: { type: Number },
    paymentMethod: {
      type: String,
      enum: ["cash", "banking", "momo", "vnpay", "card"],
      required: true,
    },
    checkInTime: { type: Date },
    checkOutTime: { type: Date },
    createAt: { type: Date, default: Date.now },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "cancelled", "refunded"],
      default: "pending",
    },
    note: { type: String },
    invoiceDetails: [invoiceDetailSchema],
  },
  { timestamps: true }
);

invoiceSchema.pre("save", function (next) {
  if (this.invoiceDetails && this.invoiceDetails.length > 0) {
    this.serviceAmount = this.invoiceDetails.reduce(
      (sum, detail) => sum + detail.subtotal,
      0
    );
  }
  this.finalAmount =
    this.totalAmount + this.serviceAmount - this.discountAmount;
  next();
});

module.exports = mongoose.model("Invoice", invoiceSchema);
