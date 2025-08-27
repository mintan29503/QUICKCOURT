const mongoose = require("mongoose");

const wardSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, required: true },
    slug: { type: String, required: true },
    name_with_type: { type: String, required: true },
    path: { type: String },
    path_with_type: { type: String },
    code: { type: String, required: true, unique: true },
    parent_code: {
      type: String,
      required: true,
      ref: "Province",
    },
  },
  { timestamps: true }
);

wardSchema.index({ code: 1 });
wardSchema.index({ parent_code: 1 });
wardSchema.index({ slug: 1 });
wardSchema.index({ name: "text" });

module.exports = mongoose.model("Ward", wardSchema);

