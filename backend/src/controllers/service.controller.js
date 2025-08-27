const serviceService = require("../services/service.service");

exports.createService = async (req, res) => {
  try {
    const {
      serviceCategoryId,
      attribute,
      name,
      price,
      quantity,
      status,
      description,
    } = req.body;

    if (!serviceCategoryId || !name || !price) {
      if (req.file) {
        const uploadService = require("../services/UploadImage");
        await uploadService.deleteByUrl(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: "Danh mục, tên và giá dịch vụ là bắt buộc",
      });
    }

    const serviceData = {
      serviceCategoryId: serviceCategoryId.trim(),
      attribute: attribute ? attribute.trim() : "",
      name: name.trim(),
      price: parseFloat(price),
      quantity: quantity ? parseInt(quantity) : 0,
      status: status || "active",
      description: description ? description.trim() : "",
    };

    const service = await serviceService.createService(serviceData, req.file);

    res.status(201).json({
      success: true,
      message: "Tạo dịch vụ thành công",
      data: service,
    });
  } catch (error) {
    console.error("Create service error:", error);

    if (req.file) {
      const uploadService = require("../services/UploadImage");
      await uploadService.deleteByUrl(req.file.path);
    }

    res.status(400).json({
      success: false,
      message: error.message || "Không thể tạo dịch vụ",
    });
  }
};

exports.getAllServices = async (req, res) => {
  try {
    const services = await serviceService.getAllServices();
    res.json({
      success: true,
      message: "Lấy danh sách dịch vụ thành công",
      data: services,
      total: services.length,
    });
  } catch (error) {
    console.error("Get all services error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Không thể lấy danh sách dịch vụ",
    });
  }
};

exports.getServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID dịch vụ là bắt buộc",
      });
    }

    const service = await serviceService.getServiceById(id);
    res.json({
      success: true,
      message: "Lấy thông tin dịch vụ thành công",
      data: service,
    });
  } catch (error) {
    console.error("Get service by ID error:", error);
    const status = error.message.includes("không hợp lệ") ? 400 : 404;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể lấy thông tin dịch vụ",
    });
  }
};

exports.getServicesBySportCenter = async (req, res) => {
  try {
    const { sportCenterId } = req.params;

    if (!sportCenterId) {
      return res.status(400).json({
        success: false,
        message: "ID trung tâm thể thao là bắt buộc",
      });
    }

    const services = await serviceService.getServicesBySportCenterId(
      sportCenterId
    );
    res.json({
      success: true,
      message: "Lấy danh sách dịch vụ theo trung tâm thể thao thành công",
      data: services,
      total: services.length,
    });
  } catch (error) {
    console.error("Get services by sport center error:", error);
    const status = error.message.includes("không hợp lệ") ? 400 : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể lấy danh sách dịch vụ",
    });
  }
};

exports.getServicesByServiceCategory = async (req, res) => {
  try {
    const { serviceCategoryId } = req.params;

    if (!serviceCategoryId) {
      return res.status(400).json({
        success: false,
        message: "ID danh mục dịch vụ là bắt buộc",
      });
    }

    const services = await serviceService.getServicesByServiceCategoryId(
      serviceCategoryId
    );
    res.json({
      success: true,
      message: "Lấy danh sách dịch vụ theo danh mục thành công",
      data: services,
      total: services.length,
    });
  } catch (error) {
    console.error("Get services by category error:", error);
    const status = error.message.includes("không hợp lệ") ? 400 : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể lấy danh sách dịch vụ",
    });
  }
};

exports.updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      serviceCategoryId,
      attribute,
      name,
      price,
      quantity,
      status,
      description,
    } = req.body;

    if (!id) {
      if (req.file) {
        const uploadService = require("../services/UploadImage");
        await uploadService.deleteByUrl(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: "ID dịch vụ là bắt buộc",
      });
    }

    const updateData = {};
    if (serviceCategoryId)
      updateData.serviceCategoryId = serviceCategoryId.trim();
    if (attribute !== undefined) updateData.attribute = attribute.trim();
    if (name) updateData.name = name.trim();
    if (price !== undefined) updateData.price = parseFloat(price);
    if (quantity !== undefined) updateData.quantity = parseInt(quantity);
    if (status) updateData.status = status;
    if (description !== undefined) updateData.description = description.trim();

    if (
      Object.keys(updateData).length === 0 &&
      !req.file &&
      req.body.image !== "null"
    ) {
      return res.status(400).json({
        success: false,
        message: "Không có dữ liệu để cập nhật",
      });
    }

    if (req.body.image === "null" || req.body.image === null) {
      updateData.image = null;
    }

    const service = await serviceService.updateService(
      id,
      updateData,
      req.file
    );

    res.json({
      success: true,
      message: "Cập nhật dịch vụ thành công",
      data: service,
    });
  } catch (error) {
    console.error("Update service error:", error);

    if (req.file) {
      const uploadService = require("../services/UploadImage");
      await uploadService.deleteByUrl(req.file.path);
    }

    const status = error.message.includes("không hợp lệ")
      ? 400
      : error.message.includes("không tìm thấy")
      ? 404
      : 400;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể cập nhật dịch vụ",
    });
  }
};

exports.deleteService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID dịch vụ là bắt buộc",
      });
    }

    await serviceService.deleteService(id);
    res.json({
      success: true,
      message: "Xóa dịch vụ thành công",
    });
  } catch (error) {
    console.error("Delete service error:", error);
    const status = error.message.includes("không hợp lệ")
      ? 400
      : error.message.includes("không tìm thấy")
      ? 404
      : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể xóa dịch vụ",
    });
  }
};

exports.searchServices = async (req, res) => {
  try {
    const services = await serviceService.searchServices(req.query);
    res.json({
      success: true,
      message: "Tìm kiếm dịch vụ thành công",
      data: services,
      total: services.length,
    });
  } catch (error) {
    console.error("Search services error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Không thể tìm kiếm dịch vụ",
    });
  }
};

exports.updateServiceQuantity = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID dịch vụ là bắt buộc",
      });
    }

    if (quantity === undefined || quantity === null) {
      return res.status(400).json({
        success: false,
        message: "Số lượng là bắt buộc",
      });
    }

    const service = await serviceService.updateServiceQuantity(id, quantity);
    res.json({
      success: true,
      message: "Cập nhật số lượng dịch vụ thành công",
      data: service,
    });
  } catch (error) {
    console.error("Update service quantity error:", error);
    const status =
      error.message.includes("không hợp lệ") ||
      error.message.includes("phải là số")
        ? 400
        : error.message.includes("không tìm thấy")
        ? 404
        : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể cập nhật số lượng dịch vụ",
    });
  }
};

exports.decreaseServiceQuantity = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID dịch vụ là bắt buộc",
      });
    }

    if (amount === undefined || amount === null) {
      return res.status(400).json({
        success: false,
        message: "Số lượng giảm là bắt buộc",
      });
    }

    const service = await serviceService.decreaseServiceQuantity(id, amount);
    res.json({
      success: true,
      message: "Giảm số lượng dịch vụ thành công",
      data: service,
    });
  } catch (error) {
    console.error("Decrease service quantity error:", error);
    const status =
      error.message.includes("không hợp lệ") ||
      error.message.includes("phải là số")
        ? 400
        : error.message.includes("không tìm thấy")
        ? 404
        : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể giảm số lượng dịch vụ",
    });
  }
};

exports.increaseServiceQuantity = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID dịch vụ là bắt buộc",
      });
    }

    if (amount === undefined || amount === null) {
      return res.status(400).json({
        success: false,
        message: "Số lượng tăng là bắt buộc",
      });
    }

    const service = await serviceService.increaseServiceQuantity(id, amount);
    res.json({
      success: true,
      message: "Tăng số lượng dịch vụ thành công",
      data: service,
    });
  } catch (error) {
    console.error("Increase service quantity error:", error);
    const status =
      error.message.includes("không hợp lệ") ||
      error.message.includes("phải là số")
        ? 400
        : error.message.includes("không tìm thấy")
        ? 404
        : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể tăng số lượng dịch vụ",
    });
  }
};
