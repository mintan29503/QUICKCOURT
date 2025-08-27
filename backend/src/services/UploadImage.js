const {
  uploadSingleImage,
  uploadMultipleImages,
  deleteSingleImage,
  deleteMultipleImages,
  deleteImageByUrl,
  deleteImagesByUrls,
  extractPublicIdFromUrl,
  getOptimizedImageUrl,
} = require("../utils/Cloudinary");

class UploadService {
  async uploadOne(filePath, options = {}) {
    return await uploadSingleImage(filePath, options);
  }

  async uploadMany(files, options = {}) {
    return await uploadMultipleImages(files, options);
  }

  async deleteOne(publicId) {
    return await deleteSingleImage(publicId);
  }

  async deleteMany(publicIds) {
    return await deleteMultipleImages(publicIds);
  }

  async deleteByUrl(imageUrl) {
    return await deleteImageByUrl(imageUrl);
  }

  async deleteByUrls(imageUrls) {
    return await deleteImagesByUrls(imageUrls);
  }

  extractPublicId(imageUrl) {
    return extractPublicIdFromUrl(imageUrl);
  }

  getOptimizedUrl(publicId, customTransformation = null) {
    return getOptimizedImageUrl(publicId, customTransformation);
  }

  async cleanupOldImages(oldImages = []) {
    if (oldImages.length === 0) return { success: true };

    const firstImage = oldImages[0];
    if (typeof firstImage === "string" && firstImage.startsWith("http")) {
      return await this.deleteByUrls(oldImages);
    } else {
      return await this.deleteMany(oldImages);
    }
  }
}

module.exports = new UploadService();
