const sportCenterService = require("../services/sportCenter.service");

exports.createSportCenter = async (req, res) => {
  try {
    const data = req.body;

    console.log("Received files:", req.files);
    console.log("Received body:", req.body);

    if (req.files && req.files.length > 0) {
      req.files.forEach((file) => {
        console.log(`Processing file: ${file.fieldname}`);

        if (file.fieldname === "avatarImageFile") {
          data.avatarImageFile = file;
        } else if (file.fieldname === "bigImageFile") {
          data.bigImageFile = file;
        } else if (file.fieldname === "courtImageFiles") {
          if (!data.courtImageFiles) data.courtImageFiles = [];
          data.courtImageFiles.push(file);
        } else if (file.fieldname.startsWith("qrCodeImage")) {
          const index = file.fieldname.replace("qrCodeImage", "");
          if (!data.qrCodeImages) data.qrCodeImages = {};
          data.qrCodeImages[index] = file;
        }
      });
    }

    if (typeof data.address === "string") {
      data.address = JSON.parse(data.address);
    }
    if (typeof data.amenities === "string") {
      data.amenities = JSON.parse(data.amenities);
    }
    if (typeof data.ownerPaymentMethods === "string") {
      data.ownerPaymentMethods = JSON.parse(data.ownerPaymentMethods);
    }

    if (
      data.ownerPaymentMethods &&
      Array.isArray(data.ownerPaymentMethods) &&
      data.qrCodeImages
    ) {
      data.ownerPaymentMethods.forEach((method, index) => {
        if (data.qrCodeImages[index]) {
          method.qrCodeImageFile = data.qrCodeImages[index];
        }
      });
      delete data.qrCodeImages;
    }

    const sportCenter = await sportCenterService.createSportCenter(data);

    res.status(201).json({
      success: true,
      message: "Tạo trung tâm thể thao thành công",
      data: sportCenter,
    });
  } catch (error) {
    console.error("Create sport center error:", error);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateSportCenter = async (req, res) => {
  try {
    const data = {};
    Object.keys(req.body).forEach((key) => {
      data[key] = req.body[key];
    });

    if (req.files) {
      if (req.files.avatarImageFile) {
        data.avatarImageFile = req.files.avatarImageFile[0];
      }
      if (req.files.bigImageFile) {
        data.bigImageFile = req.files.bigImageFile[0];
      }
      if (req.files.courtImageFiles) {
        data.courtImageFiles = req.files.courtImageFiles;
      }

      Object.keys(req.files).forEach((fieldname) => {
        if (fieldname.startsWith("qrCodeImage")) {
          const index = fieldname.replace("qrCodeImage", "");
          if (!data.qrCodeImages) data.qrCodeImages = {};
          data.qrCodeImages[index] = req.files[fieldname][0];
        }
      });
    }

    try {
      if (typeof data.address === "string") {
        data.address = JSON.parse(data.address);
      }
    } catch (e) {
      console.warn("Failed to parse address:", e);
    }

    try {
      if (typeof data.amenities === "string") {
        data.amenities = JSON.parse(data.amenities);
      }
    } catch (e) {
      console.warn("Failed to parse amenities:", e);
    }

    try {
      if (typeof data.ownerPaymentMethods === "string") {
        data.ownerPaymentMethods = JSON.parse(data.ownerPaymentMethods);
      }
    } catch (e) {
      console.warn("Failed to parse ownerPaymentMethods:", e);
    }

    try {
      if (typeof data.courtImage === "string") {
        data.courtImage = JSON.parse(data.courtImage);
      }
    } catch (e) {
      console.warn("Failed to parse courtImage:", e);
    }

    if (data.avatarImage === "null" || data.avatarImage === "undefined") {
      data.avatarImage = null;
    }

    if (data.bigImage === "null" || data.bigImage === "undefined") {
      data.bigImage = null;
    }

    if (
      data.ownerPaymentMethods &&
      Array.isArray(data.ownerPaymentMethods) &&
      data.qrCodeImages
    ) {
      data.ownerPaymentMethods.forEach((method, index) => {
        if (data.qrCodeImages[index]) {
          method.qrCodeImageFile = data.qrCodeImages[index];
        }
      });
      delete data.qrCodeImages;
    }

    const sportCenter = await sportCenterService.updateSportCenter(
      req.params.id,
      data
    );

    if (!sportCenter) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy trung tâm thể thao",
      });
    }

    res.json({
      success: true,
      message: "Cập nhật trung tâm thể thao thành công",
      data: sportCenter,
    });
  } catch (error) {
    console.error("Update sport center error:", error);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAllSportCenters = async (req, res) => {
  try {
    const sportCenters = await sportCenterService.getAllSportCenters();
    res.json({
      success: true,
      data: sportCenters,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getSportCenterById = async (req, res) => {
  try {
    const sportCenter = await sportCenterService.getSportCenterById(
      req.params.id
    );
    if (!sportCenter) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy trung tâm thể thao",
      });
    }
    res.json({
      success: true,
      data: sportCenter,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getMySportCenters = async (req, res) => {
  try {
    const ownerId = req.userId;
    console.log("Owner ID:", ownerId); // Debug log
    const sportCenters = await sportCenterService.getSportCentersByOwnerId(
      ownerId
    );
    res.json({
      success: true,
      data: sportCenters,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteSportCenter = async (req, res) => {
  try {
    const sportCenter = await sportCenterService.deleteSportCenter(
      req.params.id
    );
    if (!sportCenter) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy trung tâm thể thao",
      });
    }
    res.json({
      success: true,
      message: "Xóa trung tâm thể thao thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.searchSportCenters = async (req, res) => {
  try {
    const sportCenters = await sportCenterService.searchSportCenters(req.query);
    res.json({
      success: true,
      data: sportCenters,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
