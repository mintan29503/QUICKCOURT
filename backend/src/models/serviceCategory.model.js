const mongoose = require("mongoose");

const serviceCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    sportCenterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SportCenter",
      required: true,
    },
  },
  { timestamps: true }
);

mongoose
  .model("ServiceCategory", serviceCategorySchema)
  .collection.dropIndexes()
  .then(() => console.log("Đã xóa tất cả chỉ mục"))
  .catch((err) => console.log("Lỗi khi xóa chỉ mục:", err));

module.exports = mongoose.model("ServiceCategory", serviceCategorySchema);
