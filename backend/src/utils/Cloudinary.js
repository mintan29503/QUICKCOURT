const { cloudinary, optimizedTransformation } = require("../config/cloudinary");

/**
 * Upload một ảnh lên Cloudinary
 * @param {string|Buffer|object} fileInput - File path, buffer, hoặc multer file object
 * @param {object} options - Tùy chọn upload
 * @returns {Promise} - Kết quả upload
 */
const uploadSingleImage = async (fileInput, options = {}) => {
  try {
    const defaultOptions = {
      folder: "booking-app",
      transformation: optimizedTransformation,
      resource_type: "image",
    };

    const uploadOptions = { ...defaultOptions, ...options };

    let uploadInput;

    if (typeof fileInput === "string") {
      uploadInput = fileInput;
    } else if (Buffer.isBuffer(fileInput)) {
      uploadInput = `data:image/jpeg;base64,${fileInput.toString("base64")}`;
    } else if (fileInput && fileInput.buffer) {
      uploadInput = `data:${
        fileInput.mimetype
      };base64,${fileInput.buffer.toString("base64")}`;
    } else if (fileInput && fileInput.path) {
      uploadInput = fileInput.path;
    } else {
      throw new Error("Invalid file input format");
    }

    const result = await cloudinary.uploader.upload(uploadInput, uploadOptions);

    return {
      success: true,
      data: {
        public_id: result.public_id,
        secure_url: result.secure_url,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
      },
    };
  } catch (error) {
    console.error("Upload single image error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Upload nhiều ảnh lên Cloudinary (tối đa 10 ảnh)
 * @param {Array} files - Mảng các file cần upload
 * @param {object} options - Tùy chọn upload
 * @returns {Promise} - Kết quả upload
 */
const uploadMultipleImages = async (files, options = {}) => {
  try {
    if (!Array.isArray(files) || files.length === 0) {
      return {
        success: false,
        error: "Không có file nào để upload",
      };
    }

    if (files.length > 10) {
      return {
        success: false,
        error: "Chỉ cho phép upload tối đa 10 ảnh",
      };
    }

    const defaultOptions = {
      folder: "booking-app",
      transformation: optimizedTransformation,
      resource_type: "image",
    };

    const uploadOptions = { ...defaultOptions, ...options };

    const uploadPromises = files.map((file) => {
      let uploadInput;

      if (file && file.path) {
        uploadInput = file.path;
      } else if (file && file.buffer) {
        uploadInput = `data:${file.mimetype};base64,${file.buffer.toString(
          "base64"
        )}`;
      } else if (Buffer.isBuffer(file)) {
        uploadInput = `data:image/jpeg;base64,${file.toString("base64")}`;
      } else if (typeof file === "string") {
        uploadInput = file;
      } else {
        throw new Error("Invalid file input format");
      }

      return cloudinary.uploader.upload(uploadInput, uploadOptions);
    });

    const results = await Promise.allSettled(uploadPromises);

    const successResults = [];
    const failedResults = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        successResults.push({
          index,
          public_id: result.value.public_id,
          secure_url: result.value.secure_url,
          width: result.value.width,
          height: result.value.height,
          format: result.value.format,
          bytes: result.value.bytes,
        });
      } else {
        failedResults.push({
          index,
          error: result.reason.message,
        });
      }
    });

    return {
      success: true,
      data: {
        successful: successResults,
        failed: failedResults,
        totalUploaded: successResults.length,
        totalFailed: failedResults.length,
      },
    };
  } catch (error) {
    console.error("Upload multiple images error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Extract publicId từ Cloudinary URL
 * @param {string} cloudinaryUrl - URL Cloudinary
 * @returns {string|null} - Public ID hoặc null nếu invalid
 */
const extractPublicIdFromUrl = (cloudinaryUrl) => {
  try {
    if (!cloudinaryUrl || typeof cloudinaryUrl !== "string") {
      return null;
    }

    const urlParts = cloudinaryUrl.split("/");
    const uploadIndex = urlParts.indexOf("upload");

    if (uploadIndex === -1) return null;

    let pathAfterUpload = urlParts.slice(uploadIndex + 1);

    if (
      pathAfterUpload[0] &&
      pathAfterUpload[0].startsWith("v") &&
      /^v\d+$/.test(pathAfterUpload[0])
    ) {
      pathAfterUpload = pathAfterUpload.slice(1);
    }

    const fullPath = pathAfterUpload.join("/");
    const publicId = fullPath.replace(/\.[^/.]+$/, ""); // Remove file extension

    return publicId;
  } catch (error) {
    console.error("Error extracting publicId from URL:", error);
    return null;
  }
};

/**
 * Xóa một ảnh trên Cloudinary
 * @param {string} publicId - Public ID của ảnh cần xóa
 * @returns {Promise} - Kết quả xóa
 */
const deleteSingleImage = async (publicId) => {
  try {
    if (!publicId) {
      return {
        success: false,
        error: "Public ID không được để trống",
      };
    }

    const result = await cloudinary.uploader.destroy(publicId);

    return {
      success: result.result === "ok",
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Xóa ảnh bằng URL thay vì publicId
 * @param {string} imageUrl - URL của ảnh cần xóa
 * @returns {Promise} - Kết quả xóa
 */
const deleteImageByUrl = async (imageUrl) => {
  try {
    const publicId = extractPublicIdFromUrl(imageUrl);

    if (!publicId) {
      return {
        success: false,
        error: "Không thể extract publicId từ URL",
      };
    }

    return await deleteSingleImage(publicId);
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Xóa nhiều ảnh trên Cloudinary
 * @param {Array} publicIds - Mảng các Public ID cần xóa
 * @returns {Promise} - Kết quả xóa
 */
const deleteMultipleImages = async (publicIds) => {
  try {
    if (!Array.isArray(publicIds) || publicIds.length === 0) {
      return {
        success: false,
        error: "Danh sách Public ID không được để trống",
      };
    }

    // Lọc bỏ các public_id rỗng
    const validPublicIds = publicIds.filter((id) => id && id.trim());

    if (validPublicIds.length === 0) {
      return {
        success: false,
        error: "Không có Public ID hợp lệ",
      };
    }

    const deletePromises = validPublicIds.map((publicId) =>
      cloudinary.uploader.destroy(publicId)
    );

    const results = await Promise.allSettled(deletePromises);

    const successResults = [];
    const failedResults = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled" && result.value.result === "ok") {
        successResults.push({
          public_id: validPublicIds[index],
          status: "deleted",
        });
      } else {
        failedResults.push({
          public_id: validPublicIds[index],
          error:
            result.status === "rejected"
              ? result.reason.message
              : "Failed to delete",
        });
      }
    });

    return {
      success: true,
      data: {
        successful: successResults,
        failed: failedResults,
        totalDeleted: successResults.length,
        totalFailed: failedResults.length,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Xóa nhiều ảnh bằng URLs
 * @param {Array} imageUrls - Mảng URLs cần xóa
 * @returns {Promise} - Kết quả xóa
 */
const deleteImagesByUrls = async (imageUrls) => {
  try {
    if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
      return {
        success: false,
        error: "Danh sách URL không được để trống",
      };
    }

    const publicIds = imageUrls
      .map((url) => extractPublicIdFromUrl(url))
      .filter((id) => id !== null);

    if (publicIds.length === 0) {
      return {
        success: false,
        error: "Không có URL hợp lệ",
      };
    }

    return await deleteMultipleImages(publicIds);
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Tạo URL ảnh tối ưu
 * @param {string} publicId - Public ID của ảnh
 * @param {object} customTransformation - Custom transformation (optional)
 * @returns {string} - URL ảnh đã tối ưu
 */
const getOptimizedImageUrl = (publicId, customTransformation = null) => {
  const transformation = customTransformation || optimizedTransformation;
  return cloudinary.url(publicId, {
    transformation: transformation,
  });
};

/**
 * Lấy thông tin chi tiết của ảnh
 * @param {string} publicId - Public ID của ảnh
 * @returns {Promise} - Thông tin ảnh
 */
const getImageDetails = async (publicId) => {
  try {
    const result = await cloudinary.api.resource(publicId);

    return {
      success: true,
      data: {
        public_id: result.public_id,
        secure_url: result.secure_url,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
        created_at: result.created_at,
        folder: result.folder,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
};

module.exports = {
  uploadSingleImage,
  uploadMultipleImages,
  deleteSingleImage,
  deleteMultipleImages,
  deleteImageByUrl,
  deleteImagesByUrls,
  extractPublicIdFromUrl,
  getOptimizedImageUrl,
  getImageDetails,
};
