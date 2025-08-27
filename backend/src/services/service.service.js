const Service = require("../models/service.model");
const { uploadSingleImage, deleteImageByUrl } = require("../utils/Cloudinary");
const mongoose = require("mongoose");

exports.createService = async (serviceData, imageFile = null) => {
  try {
    const newServiceData = {
      ...serviceData,
      price: parseFloat(serviceData.price),
      quantity: parseInt(serviceData.quantity) || 0,
    };

    if (imageFile) {
      const imageResult = await uploadSingleImage(
        imageFile.buffer || imageFile.path,
        {
          folder: "booking-app/services",
        }
      );
      if (imageResult.success) {
        newServiceData.image = imageResult.data.secure_url;
      }
    }

    const service = new Service(newServiceData);
    await service.save();
    return await Service.findById(service._id)
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      });
  } catch (error) {
    throw error;
  }
};

exports.getAllServices = async () => {
  try {
    return await Service.find()
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      })
      .sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

exports.getServiceById = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID dịch vụ không hợp lệ");
    }

    const service = await Service.findById(id)
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      });

    if (!service) {
      throw new Error("Không tìm thấy dịch vụ");
    }

    return service;
  } catch (error) {
    throw error;
  }
};

exports.getServicesBySportCenterId = async (sportCenterId) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(sportCenterId)) {
      throw new Error("ID trung tâm thể thao không hợp lệ");
    }

    return await Service.find()
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        match: { sportCenterId: sportCenterId },
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      })
      .then((services) => services.filter((service) => service.serviceCategoryId))
      .sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

exports.getServicesByServiceCategoryId = async (serviceCategoryId) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(serviceCategoryId)) {
      throw new Error("ID danh mục dịch vụ không hợp lệ");
    }

    return await Service.find({ serviceCategoryId })
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      })
      .sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

exports.updateService = async (id, updateData, imageFile = null) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID dịch vụ không hợp lệ");
    }
    const service = await Service.findById(id);
    if (!service) {
      throw new Error("Không tìm thấy dịch vụ");
    }

    const newUpdateData = {
      ...updateData,
      price: updateData.price ? parseFloat(updateData.price) : service.price,
      quantity:
        updateData.quantity !== undefined
          ? parseInt(updateData.quantity)
          : service.quantity,
    };

    if (imageFile) {
      if (service.image) {
        try {
          await deleteImageByUrl(service.image);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete old service image:",
            deleteError.message
          );
        }
      }

      const imageResult = await uploadSingleImage(
        imageFile.buffer || imageFile.path,
        {
          folder: "booking-app/services",
        }
      );
      if (imageResult.success) {
        newUpdateData.image = imageResult.data.secure_url;
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(updateData, "image") &&
      (updateData.image === null ||
        updateData.image === "null" ||
        updateData.image === "")
    ) {
      if (service.image) {
        try {
          await deleteImageByUrl(service.image);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete service image:",
            deleteError.message
          );
        }
      }
      newUpdateData.image = null;
    }

    const updatedService = await Service.findByIdAndUpdate(id, newUpdateData, {
      new: true,
      runValidators: true,
    })
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      });

    return updatedService;
  } catch (error) {
    throw error;
  }
};

exports.deleteService = async (id) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID dịch vụ không hợp lệ");
    }

    const service = await Service.findById(id);
    if (!service) {
      throw new Error("Không tìm thấy dịch vụ");
    }

    if (service.image) {
      try {
        await deleteImageByUrl(service.image);
      } catch (deleteError) {
        console.warn(
          "Warning: Could not delete service image:",
          deleteError.message
        );
      }
    }

    const deletedService = await Service.findByIdAndDelete(id);
    return deletedService;
  } catch (error) {
    throw error;
  }
};

exports.searchServices = async (query) => {
  try {
    const {
      name,
      serviceCategoryId,
      status,
      minPrice,
      maxPrice,
    } = query;
    const searchQuery = {};

    if (name) {
      searchQuery.name = { $regex: name, $options: "i" };
    }

    if (
      serviceCategoryId &&
      mongoose.Types.ObjectId.isValid(serviceCategoryId)
    ) {
      searchQuery.serviceCategoryId = serviceCategoryId;
    }

    if (status) {
      searchQuery.status = status;
    }

    if (minPrice || maxPrice) {
      searchQuery.price = {};
      if (minPrice) searchQuery.price.$gte = parseFloat(minPrice);
      if (maxPrice) searchQuery.price.$lte = parseFloat(maxPrice);
    }

    return await Service.find(searchQuery)
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      })
      .sort({ createdAt: -1 });
  } catch (error) {
    throw error;
  }
};

exports.updateServiceQuantity = async (id, quantity) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID dịch vụ không hợp lệ");
    }

    const parsedQuantity = parseInt(quantity);
    if (isNaN(parsedQuantity) || parsedQuantity < 0) {
      throw new Error("Số lượng phải là số nguyên không âm");
    }

    const updatedService = await Service.findByIdAndUpdate(
      id,
      { quantity: parsedQuantity },
      { new: true, runValidators: true }
    )
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      });

    if (!updatedService) {
      throw new Error("Không tìm thấy dịch vụ");
    }

    return updatedService;
  } catch (error) {
    throw error;
  }
};

exports.decreaseServiceQuantity = async (id, amount) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID dịch vụ không hợp lệ");
    }

    const parsedAmount = parseInt(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      throw new Error("Số lượng giảm phải là số nguyên dương");
    }

    const service = await Service.findById(id);
    if (!service) {
      throw new Error("Không tìm thấy dịch vụ");
    }

    const newQuantity = Math.max(0, service.quantity - parsedAmount);

    const updatedService = await Service.findByIdAndUpdate(
      id,
      { quantity: newQuantity },
      { new: true, runValidators: true }
    )
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      });

    return updatedService;
  } catch (error) {
    throw error;
  }
};

exports.increaseServiceQuantity = async (id, amount) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("ID dịch vụ không hợp lệ");
    }

    const parsedAmount = parseInt(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      throw new Error("Số lượng tăng phải là số nguyên dương");
    }

    const service = await Service.findById(id);
    if (!service) {
      throw new Error("Không tìm thấy dịch vụ");
    }

    const newQuantity = service.quantity + parsedAmount;

    const updatedService = await Service.findByIdAndUpdate(
      id,
      { quantity: newQuantity },
      { new: true, runValidators: true }
    )
      .populate({
        path: "serviceCategoryId",
        select: "name sportCenterId",
        populate: {
          path: "sportCenterId",
          select: "name",
        },
      });

    return updatedService;
  } catch (error) {
    throw error;
  }
};
