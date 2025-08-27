const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const employeeSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    phone: { type: String },
    status: {
      type: String,
      enum: ["active", "warning", "banned"],
      default: "active",
    },
    avatarImage: { type: String },
    hireDate: { type: Date, default: Date.now },
    sportCenterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SportCenter",
      required: true,
    },
  },
  { timestamps: true }
);

employeeSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    this.password = await bcrypt.hash(this.password, 10);
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model("Employee", employeeSchema);
