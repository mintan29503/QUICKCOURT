const courtTypeService = require("../services/courtType.service");
const uploadService = require("../services/UploadImage");

exports.createcourtType = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || name.trim() === "") {
      if (req.file) {
        await uploadService.deleteByUrl(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: "Tên loại sân là bắt buộc",
      });
    }

    const courtType = await courtTypeService.createcourtType(
      {
        name: name.trim(),
        description: description || "",
      },
      req.file
    );

    res.status(201).json({
      success: true,
      message: "Tạo loại sân thành công",
      data: courtType,
    });
  } catch (error) {
    console.error("Create court type error:", error);

    if (req.file) {
      await uploadService.deleteByUrl(req.file.path);
    }

    res.status(400).json({
      success: false,
      message: error.message || "Không thể tạo loại sân",
    });
  }
};

exports.getAllcourtTypes = async (req, res) => {
  try {
    const courtTypes = await courtTypeService.getAllcourtTypes();
    res.json({
      success: true,
      message: "Lấy danh sách loại sân thành công",
      data: courtTypes,
      total: courtTypes.length,
    });
  } catch (error) {
    console.error("Get all court types error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Không thể lấy danh sách loại sân",
    });
  }
};

exports.getcourtTypeById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID loại sân là bắt buộc",
      });
    }

    const courtType = await courtTypeService.getcourtTypeById(id);
    res.json({
      success: true,
      message: "Lấy thông tin loại sân thành công",
      data: courtType,
    });
  } catch (error) {
    console.error("Get court type by ID error:", error);
    const status = error.message.includes("không hợp lệ") ? 400 : 404;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể lấy thông tin loại sân",
    });
  }
};

exports.updatecourtType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!id) {
      if (req.file) {
        await uploadService.deleteByUrl(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: "ID loại sân là bắt buộc",
      });
    }

    const updateData = {};
    if (name && name.trim() !== "") updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;

    if (Object.keys(updateData).length === 0 && !req.file) {
      return res.status(400).json({
        success: false,
        message: "Không có dữ liệu để cập nhật",
      });
    }

    const courtType = await courtTypeService.updatecourtType(
      id,
      updateData,
      req.file
    );

    res.json({
      success: true,
      message: "Cập nhật loại sân thành công",
      data: courtType,
    });
  } catch (error) {
    console.error("Update court type error:", error);

    if (req.file) {
      await uploadService.deleteByUrl(req.file.path);
    }

    const status = error.message.includes("không hợp lệ")
      ? 400
      : error.message.includes("không tìm thấy")
      ? 404
      : 400;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể cập nhật loại sân",
    });
  }
};

exports.deletecourtType = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID loại sân là bắt buộc",
      });
    }

    await courtTypeService.deletecourtType(id);
    res.json({
      success: true,
      message: "Xóa loại sân thành công",
    });
  } catch (error) {
    console.error("Delete court type error:", error);
    const status = error.message.includes("không hợp lệ")
      ? 400
      : error.message.includes("không tìm thấy")
      ? 404
      : 500;
    res.status(status).json({
      success: false,
      message: error.message || "Không thể xóa loại sân",
    });
  }
};
