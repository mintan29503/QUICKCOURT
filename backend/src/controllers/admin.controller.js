const adminService = require("../services/admin.service");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

exports.createAdmin = async (req, res) => {
  try {
    const { fullName, email, password, phone } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Tên, email và mật khẩu là bắt buộc",
      });
    }

    const existingAdmin = await adminService.getAdminByEmail(email);
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: "Email đã được sử dụng",
      });
    }

    const adminData = {
      fullName,
      email,
      password,
      phone,
    };

    if (req.file) {
      adminData.avatarUrl = req.file.path;
    }

    const admin = await adminService.createAdmin(adminData);
    res.status(201).json({
      success: true,
      message: "Tạo admin thành công",
      data: admin,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAllAdmins = async (req, res) => {
  try {
    const admins = await adminService.getAllAdmins();
    res.json({
      success: true,
      data: admins,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAdminById = async (req, res) => {
  try {
    const admin = await adminService.getAdminById(req.params.id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy admin",
      });
    }
    res.json({
      success: true,
      data: admin,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateAdmin = async (req, res) => {
  try {
    const { fullName, phone } = req.body;
    const updateData = { fullName, phone };

    if (req.file) {
      updateData.avatarUrl = req.file.path;
    }

    const admin = await adminService.updateAdmin(req.params.id, updateData);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy admin",
      });
    }
    res.json({
      success: true,
      message: "Cập nhật admin thành công",
      data: admin,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteAdmin = async (req, res) => {
  try {
    const admin = await adminService.deleteAdmin(req.params.id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy admin",
      });
    }
    res.json({
      success: true,
      message: "Xóa admin thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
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

    const admin = await adminService.getAdminByEmail(email);
    if (!admin) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const token = jwt.sign(
      { id: admin._id, role: "Admin" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("adminToken", token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const { password: _, ...adminWithoutPassword } = admin.toObject();

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: adminWithoutPassword,
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server",
    });
  }
};

exports.logout = async (req, res) => {
  try {
    res.clearCookie("adminToken");
    res.json({
      success: true,
      message: "Đăng xuất thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi khi đăng xuất",
    });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const adminId = req.userId;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại và mật khẩu mới là bắt buộc",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    const admin = await adminService.getAdminByIdWithPassword(adminId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy admin",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không đúng",
      });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await adminService.updateAdminPassword(adminId, hashed);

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

exports.getProfile = async (req, res) => {
  try {
    const adminId = req.userId;
    const admin = await adminService.getAdminById(adminId);

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông tin admin",
      });
    }

    res.json({
      success: true,
      data: admin,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy thông tin profile",
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const adminId = req.userId;
    const { fullName, phone } = req.body;

    if (!fullName || fullName.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Tên đầy đủ là bắt buộc",
      });
    }

    const updateData = {
      fullName: fullName.trim(),
      phone: phone || "",
    };

    if (req.file) {
      updateData.avatarUrl = req.file.path;
    }

    const updatedAdmin = await adminService.updateAdmin(adminId, updateData);

    res.json({
      success: true,
      message: "Cập nhật thông tin thành công",
      data: updatedAdmin,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi server khi cập nhật thông tin",
    });
  }
};
