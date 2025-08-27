const mongoose = require("mongoose");

const provinceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true },
    type: { type: String, required: true },
    name_with_type: { type: String, required: true },
    code: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

provinceSchema.index({ code: 1 });
provinceSchema.index({ slug: 1 });
provinceSchema.index({ name: "text" });

module.exports = mongoose.model("Province", provinceSchema);
