const mongoose = require("mongoose");

const courtTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    imageIcon: { type: String },
    description: { type: String, default: "" },
  },

  { timestamps: true }
);

module.exports = mongoose.model("courtType", courtTypeSchema);
