const ownerService = require("../services/owner.service");
const sportCenterService = require("../services/sportCenter.service");
const { deleteImageByUrl } = require("../utils/Cloudinary");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const tokenService = require("../services/token.service");

exports.createOwner = async (req, res) => {
  try {
    const { fullName, email, password, phone } = req.body;

    console.log("Request body:", req.body);
    console.log("Request file:", req.file);

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Họ tên, email và mật khẩu là bắt buộc",
      });
    }

    const ownerData = {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: phone || "",
    };

    if (req.file) {
      ownerData.avatarUrl = req.file.path;
    }

    const newOwner = await ownerService.createOwner(ownerData);

    const defaultSportCenterData = {
      ownerId: newOwner._id,
      name: `Trung tâm thể thao của ${fullName}`,
      address: {
        province: "Chưa cập nhật",
        district: "Chưa cập nhật",
        ward: "Chưa cập nhật",
        street: "Chưa cập nhật",
      },
      description: "Mô tả trung tâm thể thao sẽ được cập nhật sau",
      amenities: [],
      ownerPaymentMethods: [],
    };

    await sportCenterService.createSportCenter(defaultSportCenterData);

    res.status(201).json({
      success: true,
      message: "Tạo chủ sân thành công",
      data: newOwner,
    });
  } catch (error) {
    console.error("Error creating owner:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi tạo chủ sân",
    });
  }
};

exports.getAllOwners = async (req, res) => {
  try {
    const { includeSportCenter } = req.query;

    let owners;
    if (includeSportCenter === "true") {
      owners = await ownerService.getAllOwnersWithSportCenter();
    } else {
      owners = await ownerService.getAllOwners();
    }

    res.json({
      success: true,
      data: owners,
    });
  } catch (error) {
    console.error("Error getting owners:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy danh sách chủ sân",
    });
  }
};

exports.getOwnerById = async (req, res) => {
  try {
    const owner = await ownerService.getOwnerById(req.params.id);
    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chủ sân",
      });
    }

    res.json({
      success: true,
      data: owner,
    });
  } catch (error) {
    console.error("Error getting owner:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy thông tin chủ sân",
    });
  }
};

exports.updateOwner = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, email, phone, status } = req.body;

    console.log("Update owner - Request body:", req.body);
    console.log("Update owner - Request file:", req.file);

    if (!fullName || !email) {
      return res.status(400).json({
        success: false,
        message: "Họ tên và email là bắt buộc",
      });
    }

    const updateData = {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone || "",
    };

    if (status) {
      updateData.status = status;
    }

    if (req.file) {
      const currentOwner = await ownerService.getOwnerById(id);
      if (currentOwner && currentOwner.avatarUrl) {
        await deleteImageByUrl(currentOwner.avatarUrl);
      }
      updateData.avatarUrl = req.file.path;
    }

    const updatedOwner = await ownerService.updateOwner(id, updateData);

    if (!updatedOwner) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chủ sân",
      });
    }

    res.json({
      success: true,
      message: "Cập nhật thông tin chủ sân thành công",
      data: updatedOwner,
    });
  } catch (error) {
    console.error("Error updating owner:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi cập nhật thông tin chủ sân",
    });
  }
};

exports.deleteOwner = async (req, res) => {
  try {
    const owner = await ownerService.getOwnerById(req.params.id);
    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chủ sân",
      });
    }

    if (owner.avatarUrl) {
      await deleteImageByUrl(owner.avatarUrl);
    }

    await ownerService.deleteOwner(req.params.id);

    res.json({
      success: true,
      message: "Xóa chủ sân thành công",
    });
  } catch (error) {
    console.error("Error deleting owner:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi xóa chủ sân",
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email và mật khẩu là bắt buộc",
      });
    }

    const owner = await ownerService.getOwnerByEmail(
      email.trim().toLowerCase()
    );
    if (!owner) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const isMatch = await bcrypt.compare(password, owner.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const token = jwt.sign(
      { id: owner._id, role: "Owner" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    console.log("Setting ownerToken cookie for owner login");

    res.cookie("ownerToken", token, {
      httpOnly: false,
      secure: false,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const { password: _, ...ownerWithoutPassword } = owner.toObject();

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: ownerWithoutPassword,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi khi đăng nhập",
    });
  }
};

exports.logout = async (req, res) => {
  try {
    res.clearCookie("ownerToken");
    res.json({
      success: true,
      message: "Đăng xuất thành công",
    });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi khi đăng xuất",
    });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const ownerId = req.userId;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại và mật khẩu mới là bắt buộc",
      });
    }

    const owner = await ownerService.getOwnerById(ownerId);
    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chủ sân",
      });
    }

    const ownerWithPassword = await ownerService.getOwnerByEmail(owner.email);
    const isMatch = await bcrypt.compare(
      currentPassword,
      ownerWithPassword.password
    );
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không đúng",
      });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await ownerService.updateOwnerPassword(ownerId, hashed);

    res.json({
      success: true,
      message: "Đổi mật khẩu thành công",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi khi đổi mật khẩu",
    });
  }
};

exports.updateOwnerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !["active", "warning", "banned"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái không hợp lệ",
      });
    }

    const updatedOwner = await ownerService.updateOwnerStatus(id, status);

    if (!updatedOwner) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy chủ sân",
      });
    }

    res.json({
      success: true,
      message: "Cập nhật trạng thái thành công",
      data: updatedOwner,
    });
  } catch (error) {
    console.error("Error updating owner status:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi cập nhật trạng thái",
    });
  }
};

exports.getMySportCenter = async (req, res) => {
  try {
    const ownerId = req.userId;

    const sportCenters = await sportCenterService.getSportCentersByOwnerId(
      ownerId
    );

    if (!sportCenters || sportCenters.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Chưa có trung tâm thể thao nào",
        data: [],
      });
    }

    res.json({
      success: true,
      message: "Lấy thông tin trung tâm thể thao thành công",
      data: sportCenters,
    });
  } catch (error) {
    console.error("Error getting owner's sport center:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy thông tin trung tâm thể thao",
    });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const ownerId = req.userId;
    const owner = await ownerService.getOwnerById(ownerId);

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông tin tài khoản",
      });
    }

    res.json({
      success: true,
      data: owner,
    });
  } catch (error) {
    console.error("Error getting profile:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi khi lấy thông tin tài khoản",
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const ownerId = req.userId;
    console.log("Updating profile for ownerId:", ownerId);
    const { fullName, phone } = req.body;
    if (!fullName) {
      return res.status(400).json({
        success: false,
        message: "Họ tên là bắt buộc",
      });
    }
    const updateData = {
      fullName: fullName.trim(),
      phone: phone || "",
    };

    if (req.file) {
      const currentOwner = await ownerService.getOwnerById(ownerId);
      if (currentOwner && currentOwner.avatarUrl) {
        await deleteImageByUrl(currentOwner.avatarUrl);
      }
      updateData.avatarUrl = req.file.path;
    }

    const updatedOwner = await ownerService.updateOwner(ownerId, updateData);

    if (!updatedOwner) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản",
      });
    }
    res.json({
      success: true,
      message: "Cập nhật thông tin thành công",
      data: updatedOwner,
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi khi cập nhật thông tin",
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const owner = await ownerService.getOwnerByEmail(email);

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: "Email không tồn tại",
      });
    }

    const resetToken = await tokenService.generateToken(
      owner._id,
      "passwordReset"
    );
    await tokenService.sendPasswordResetEmail(email, resetToken, "owner");

    res.json({
      success: true,
      message: "Hướng dẫn đặt lại mật khẩu đã được gửi đến email của bạn",
    });
  } catch (error) {
    console.error("Owner forgot password error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    console.log("Received owner reset password request:", { token });

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Token và mật khẩu mới là bắt buộc",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    const tokenDoc = await tokenService.verifyToken(token, "passwordReset");

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await ownerService.updateOwnerPassword(tokenDoc.userId, hashedPassword);

    await tokenService.deleteToken(token, "passwordReset");

    res.json({
      success: true,
      message: "Đặt lại mật khẩu thành công",
    });
  } catch (error) {
    console.error("Owner reset password error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Token không hợp lệ hoặc đã hết hạn",
    });
  }
};

exports.verifyResetToken = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Token là bắt buộc",
      });
    }

    await tokenService.verifyToken(token, "passwordReset");

    res.json({
      success: true,
      message: "Token hợp lệ",
    });
  } catch (error) {
    console.error("Owner verify reset token error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Token không hợp lệ hoặc đã hết hạn",
    });
  }
};
