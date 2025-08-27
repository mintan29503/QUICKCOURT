const serviceCategoryService = require("../services/serviceCategory.service");

exports.createServiceCategory = async (req, res) => {
  try {
    const { name, sportCenterId } = req.body;

    if (!name || !sportCenterId) {
      return res.status(400).json({
        success: false,
        message: "Tên danh mục và ID trung tâm thể thao là bắt buộc",
      });
    }

    const categoryData = {
      name: name.trim(),
      sportCenterId: sportCenterId.trim(),
    };

    const serviceCategory = await serviceCategoryService.createServiceCategory(
      categoryData
    );

    res.status(201).json({
      success: true,
      message: "Tạo danh mục dịch vụ thành công",
      data: serviceCategory,
    });
  } catch (error) {
    console.error("Create service category error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Không thể tạo danh mục dịch vụ",
    });
  }
};

exports.getAllServiceCategories = async (req, res) => {
  try {
    const serviceCategories =
      await serviceCategoryService.getAllServiceCategories();
    res.json({
      success: true,
      message: "Lấy danh sách danh mục dịch vụ thành công",
      data: serviceCategories,
      total: serviceCategories.length,
    });
  } catch (error) {
    console.error("Get all service categories error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Không thể lấy danh sách danh mục dịch vụ",
    });
  }
};

exports.getServiceCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID danh mục dịch vụ là bắt buộc",
      });
    }

    const serviceCategory = await serviceCategoryService.getServiceCategoryById(
      id
    );
    res.json({
      success: true,
      message: "Lấy thông tin danh mục dịch vụ thành công",
      data: serviceCategory,
    });
  } catch (error) {
    console.error("Get service category by ID error:", error);
    const status = error.message.includes("không hợp lệ") ? 400 : 404;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể lấy thông tin danh mục dịch vụ",
    });
  }
};

exports.getServiceCategoriesBySportCenter = async (req, res) => {
  try {
    const { sportCenterId } = req.params;

    if (!sportCenterId) {
      return res.status(400).json({
        success: false,
        message: "ID trung tâm thể thao là bắt buộc",
      });
    }

    const serviceCategories =
      await serviceCategoryService.getServiceCategoriesBySportCenterId(
        sportCenterId
      );
    res.json({
      success: true,
      message:
        "Lấy danh sách danh mục dịch vụ theo trung tâm thể thao thành công",
      data: serviceCategories,
      total: serviceCategories.length,
    });
  } catch (error) {
    console.error("Get service categories by sport center error:", error);
    const status = error.message.includes("không hợp lệ") ? 400 : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể lấy danh sách danh mục dịch vụ",
    });
  }
};

exports.updateServiceCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, sportCenterId } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID danh mục dịch vụ là bắt buộc",
      });
    }

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (sportCenterId) updateData.sportCenterId = sportCenterId.trim();

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Không có dữ liệu để cập nhật",
      });
    }

    const serviceCategory = await serviceCategoryService.updateServiceCategory(
      id,
      updateData
    );
    res.json({
      success: true,
      message: "Cập nhật danh mục dịch vụ thành công",
      data: serviceCategory,
    });
  } catch (error) {
    console.error("Update service category error:", error);
    const status = error.message.includes("không hợp lệ")
      ? 400
      : error.message.includes("không tìm thấy")
      ? 404
      : 400;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể cập nhật danh mục dịch vụ",
    });
  }
};

exports.deleteServiceCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID danh mục dịch vụ là bắt buộc",
      });
    }

    await serviceCategoryService.deleteServiceCategory(id);
    res.json({
      success: true,
      message: "Xóa danh mục dịch vụ và tất cả dịch vụ thuộc danh mục thành công",
    });
  } catch (error) {
    console.error("Delete service category error:", error);
    const status = error.message.includes("không hợp lệ")
      ? 400
      : error.message.includes("không tìm thấy")
      ? 404
      : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể xóa danh mục dịch vụ",
    });
  }
};
