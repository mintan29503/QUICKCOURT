const CourtType = require("../models/courtType.model");
const uploadService = require("./UploadImage");
const mongoose = require("mongoose");

class CourtTypeService {
  async createcourtType(data, imageFile = null) {
    try {
      const existingType = await CourtType.findOne({ name: data.name });
      if (existingType) {
        throw new Error("Tên loại sân đã tồn tại");
      }

      const courtTypeData = {
        name: data.name,
        description: data.description || "",
      };

      if (imageFile) {
        courtTypeData.imageIcon = imageFile.path;
      }

      const courtType = new CourtType(courtTypeData);
      return await courtType.save();
    } catch (error) {
      throw error;
    }
  }

  async getAllcourtTypes() {
    try {
      return await CourtType.find().sort({ createdAt: -1 });
    } catch (error) {
      throw new Error("Không thể lấy danh sách loại sân");
    }
  }

  async getcourtTypeById(id) {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error("ID loại sân không hợp lệ");
      }

      const courtType = await CourtType.findById(id);
      if (!courtType) {
        throw new Error("Không tìm thấy loại sân");
      }

      return courtType;
    } catch (error) {
      throw error;
    }
  }

  async updatecourtType(id, updateData, imageFile = null) {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error("ID loại sân không hợp lệ");
      }

      const courtType = await CourtType.findById(id);
      if (!courtType) {
        throw new Error("Không tìm thấy loại sân");
      }

      // Kiểm tra tên trùng (ngoại trừ chính nó)
      if (updateData.name && updateData.name !== courtType.name) {
        const existingType = await CourtType.findOne({
          name: updateData.name,
          _id: { $ne: id },
        });
        if (existingType) {
          throw new Error("Tên loại sân đã tồn tại");
        }
      }

      // Nếu có upload file mới
      if (imageFile) {
        // Xóa ảnh cũ bằng URL
        if (courtType.imageIcon) {
          await uploadService.deleteByUrl(courtType.imageIcon);
        }

        updateData.imageIcon = imageFile.path; // Chỉ lưu URL mới
      }

      const updatedCourtType = await CourtType.findByIdAndUpdate(
        id,
        updateData,
        { new: true }
      );

      return updatedCourtType;
    } catch (error) {
      throw error;
    }
  }

  async deletecourtType(id) {
    try {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error("ID loại sân không hợp lệ");
      }

      const courtType = await CourtType.findById(id);
      if (!courtType) {
        throw new Error("Không tìm thấy loại sân");
      }

      // Xóa ảnh bằng URL
      if (courtType.imageIcon) {
        await uploadService.deleteByUrl(courtType.imageIcon);
      }

      await CourtType.findByIdAndDelete(id);
      return true;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new CourtTypeService();
