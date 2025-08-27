const AddressService = require("../services/address.service");

exports.getAllProvinces = async (req, res) => {
  try {
    const provinces = await AddressService.getAllProvinces();
    console.log(provinces);
    return res.status(200).json({
      success: true,
      message: "Lấy danh sách tỉnh/thành thành công",
      data: provinces,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Có lỗi xảy ra khi lấy danh sách tỉnh/thành",
    });
  }
};

exports.getProvinceByCode = async (req, res) => {
  try {
    const { code } = req.params;
    const province = await AddressService.getProvinceByCode(code);

    if (!province) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy tỉnh/thành với mã ${code}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lấy thông tin tỉnh/thành thành công",
      data: province,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Có lỗi xảy ra khi lấy thông tin tỉnh/thành",
    });
  }
};

// Lấy tất cả phường/xã
exports.getAllWards = async (req, res) => {
  try {
    const wards = await AddressService.getAllWards();
    return res.status(200).json({
      success: true,
      message: "Lấy danh sách phường/xã thành công",
      data: wards,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Có lỗi xảy ra khi lấy danh sách phường/xã",
    });
  }
};

exports.getWardsByProvinceCode = async (req, res) => {
  try {
    const { provinceCode } = req.params;
    const wards = await AddressService.getWardsByProvinceCode(provinceCode);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách phường/xã theo tỉnh/thành thành công",
      data: wards,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Có lỗi xảy ra khi lấy danh sách phường/xã theo tỉnh/thành",
    });
  }
};

exports.getWardByCode = async (req, res) => {
  try {
    const { code } = req.params;
    const ward = await AddressService.getWardByCode(code);

    if (!ward) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy phường/xã với mã ${code}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lấy thông tin phường/xã thành công",
      data: ward,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Có lỗi xảy ra khi lấy thông tin phường/xã",
    });
  }
};

exports.searchAddress = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Từ khóa tìm kiếm không được để trống",
      });
    }

    const results = await AddressService.searchAddress(q);

    return res.status(200).json({
      success: true,
      message: "Tìm kiếm địa chỉ thành công",
      data: results,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Có lỗi xảy ra khi tìm kiếm địa chỉ",
    });
  }
};
