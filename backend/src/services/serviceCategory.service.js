const ServiceCategory = require("../models/serviceCategory.model");
const Service = require("../models/service.model"); // Thêm import model Service
const mongoose = require("mongoose");

exports.createServiceCategory = async (data) => {
  try {
    const serviceCategory = new ServiceCategory(data);
    await serviceCategory.save();
    return await ServiceCategory.findById(serviceCategory._id).populate(
      "sportCenterId",
      "name"
    );
  } catch (error) {
    throw error;
  }
};

exports.getAllServiceCategories = async () => {
  try {
    return await ServiceCategory.find()
      .populate("sportCenterId", "name")
      .sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

exports.getServiceCategoryById = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID danh mục dịch vụ không hợp lệ");
    }

    const serviceCategory = await ServiceCategory.findById(id).populate(
      "sportCenterId",
      "name"
    );

    if (!serviceCategory) {
      throw new Error("Không tìm thấy danh mục dịch vụ");
    }

    return serviceCategory;
  } catch (error) {
    throw error;
  }
};

exports.getServiceCategoriesBySportCenterId = async (sportCenterId) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(sportCenterId)) {
      throw new Error("ID trung tâm thể thao không hợp lệ");
    }

    return await ServiceCategory.find({ sportCenterId })
      .populate("sportCenterId", "name")
      .sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

exports.updateServiceCategory = async (id, data) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID danh mục dịch vụ không hợp lệ");
    }

    const updatedServiceCategory = await ServiceCategory.findByIdAndUpdate(
      id,
      data,
      { new: true, runValidators: true }
    ).populate("sportCenterId", "name");

    if (!updatedServiceCategory) {
      throw new Error("Không tìm thấy danh mục dịch vụ");
    }

    return updatedServiceCategory;
  } catch (error) {
    throw error;
  }
};

exports.deleteServiceCategory = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID danh mục dịch vụ không hợp lệ");
    }

    const serviceCategory = await ServiceCategory.findById(id);
    if (!serviceCategory) {
      throw new Error("Không tìm thấy danh mục dịch vụ");
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      await Service.deleteMany({ serviceCategoryId: id }, { session });

      const result = await ServiceCategory.findByIdAndDelete(id, { session });

      await session.commitTransaction();
      session.endSession();

      return result;
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  } catch (error) {
    throw error;
  }
};
