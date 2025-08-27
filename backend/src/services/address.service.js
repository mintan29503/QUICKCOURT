const Province = require("../models/province.model");
const Ward = require("../models/ward.model");

class AddressService {
  async createProvince(data) {
    try {
      const province = new Province(data);
      return await province.save();
    } catch (error) {
      throw new Error(`Lỗi khi tạo tỉnh/thành: ${error.message}`);
    }
  }

  async getAllProvinces() {
    try {
      return await Province.find().sort({ name: 1 });
    } catch (error) {
      throw new Error(`Lỗi khi lấy danh sách tỉnh/thành: ${error.message}`);
    }
  }

  async getProvinceByCode(code) {
    try {
      return await Province.findOne({ code });
    } catch (error) {
      throw new Error(`Lỗi khi lấy thông tin tỉnh/thành: ${error.message}`);
    }
  }

  async updateProvince(code, data) {
    try {
      return await Province.findOneAndUpdate({ code }, data, { new: true });
    } catch (error) {
      throw new Error(`Lỗi khi cập nhật tỉnh/thành: ${error.message}`);
    }
  }

  async deleteProvince(code) {
    try {
      await Ward.deleteMany({ parent_code: code });

      return await Province.findOneAndDelete({ code });
    } catch (error) {
      throw new Error(`Lỗi khi xóa tỉnh/thành: ${error.message}`);
    }
  }

  async createWard(data) {
    try {
      const province = await Province.findOne({ code: data.parent_code });
      if (!province) {
        throw new Error(`Tỉnh/thành với mã ${data.parent_code} không tồn tại`);
      }

      const ward = new Ward(data);
      return await ward.save();
    } catch (error) {
      throw new Error(`Lỗi khi tạo phường/xã: ${error.message}`);
    }
  }

  async getAllWards() {
    try {
      return await Ward.find().sort({ name: 1 });
    } catch (error) {
      throw new Error(`Lỗi khi lấy danh sách phường/xã: ${error.message}`);
    }
  }

  async getWardsByProvinceCode(provinceCode) {
    try {
      return await Ward.find({ parent_code: provinceCode }).sort({ name: 1 });
    } catch (error) {
      throw new Error(
        `Lỗi khi lấy danh sách phường/xã theo tỉnh/thành: ${error.message}`
      );
    }
  }

  async getWardByCode(code) {
    try {
      return await Ward.findOne({ code });
    } catch (error) {
      throw new Error(`Lỗi khi lấy thông tin phường/xã: ${error.message}`);
    }
  }

  async updateWard(code, data) {
    try {
      if (data.parent_code) {
        const province = await Province.findOne({ code: data.parent_code });
        if (!province) {
          throw new Error(
            `Tỉnh/thành với mã ${data.parent_code} không tồn tại`
          );
        }
      }

      return await Ward.findOneAndUpdate({ code }, data, { new: true });
    } catch (error) {
      throw new Error(`Lỗi khi cập nhật phường/xã: ${error.message}`);
    }
  }

  async deleteWard(code) {
    try {
      return await Ward.findOneAndDelete({ code });
    } catch (error) {
      throw new Error(`Lỗi khi xóa phường/xã: ${error.message}`);
    }
  }

  async importProvinces(provinces) {
    try {
      const result = await Province.insertMany(provinces);
      return result;
    } catch (error) {
      throw new Error(`Lỗi khi import tỉnh/thành: ${error.message}`);
    }
  }

  async importWards(wards) {
    try {
      const result = await Ward.insertMany(wards);
      return result;
    } catch (error) {
      throw new Error(`Lỗi khi import phường/xã: ${error.message}`);
    }
  }

  async searchAddress(query) {
    try {
      const provinces = await Province.find({
        $or: [
          { name: { $regex: query, $options: "i" } },
          { name_with_type: { $regex: query, $options: "i" } },
          { slug: { $regex: query, $options: "i" } },
        ],
      }).limit(10);

      const wards = await Ward.find({
        $or: [
          { name: { $regex: query, $options: "i" } },
          { name_with_type: { $regex: query, $options: "i" } },
          { path: { $regex: query, $options: "i" } },
          { path_with_type: { $regex: query, $options: "i" } },
          { slug: { $regex: query, $options: "i" } },
        ],
      }).limit(20);

      return {
        provinces,
        wards,
      };
    } catch (error) {
      throw new Error(`Lỗi khi tìm kiếm địa chỉ: ${error.message}`);
    }
  }
}

module.exports = new AddressService();
