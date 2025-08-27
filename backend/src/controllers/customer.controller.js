const customerService = require("../services/customer.service");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

exports.createCustomer = async (req, res) => {
  try {
    const { name, email, password, phone, trustPoint } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: "Tên, email, mật khẩu và số điện thoại là bắt buộc",
      });
    }

    if (trustPoint !== undefined) {
      const trustPointNum = Number(trustPoint);
      if (trustPointNum < 0 || trustPointNum > 100) {
        return res.status(400).json({
          success: false,
          message: "Điểm uy tín phải từ 0 đến 100",
        });
      }
    }

    const customerData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: phone.trim(),
      trustPoint: trustPoint ? Number(trustPoint) : 100,
    };

    if (req.file) {
      customerData.avatarImage = req.file.path;
    }

    const newCustomer = await customerService.createCustomer(customerData);

    res.status(201).json({
      success: true,
      message: "Tạo khách hàng thành công",
      data: newCustomer,
    });
  } catch (error) {
    console.error("Error creating customer:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi tạo khách hàng",
    });
  }
};

exports.getAllCustomers = async (req, res) => {
  try {
    const customers = await customerService.getAllCustomers();
    res.json({
      success: true,
      data: customers,
    });
  } catch (error) {
    console.error("Error getting customers:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy danh sách khách hàng",
    });
  }
};

exports.getCustomerById = async (req, res) => {
  try {
    const customer = await customerService.getCustomerById(req.params.id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khách hàng",
      });
    }

    res.json({
      success: true,
      data: customer,
    });
  } catch (error) {
    console.error("Error getting customer:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy thông tin khách hàng",
    });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    console.log("Update request body:");
    const { id } = req.params;
    const { name, email, phone, status, trustPoint } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: "Tên và email là bắt buộc",
      });
    }

    const updateData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone || "",
    };

    if (status) {
      updateData.status = status;
    }

    if (trustPoint !== undefined) {
      const trustPointNum = Number(trustPoint);
      if (trustPointNum < 0 || trustPointNum > 100) {
        return res.status(400).json({
          success: false,
          message: "Điểm uy tín phải từ 0 đến 100",
        });
      }
      updateData.trustPoint = trustPointNum;
    }

    if (req.file) {
      console.log("Avatar file:", req.file.path);
      updateData.avatarImage = req.file.path;
    }

    const updatedCustomer = await customerService.updateCustomer(
      id,
      updateData
    );

    if (!updatedCustomer) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khách hàng",
      });
    }

    res.json({
      success: true,
      message: "Cập nhật thông tin khách hàng thành công",
      data: updatedCustomer,
    });
  } catch (error) {
    console.error("Error updating customer:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi cập nhật thông tin khách hàng",
    });
  }
};

exports.updateCustomerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !["active", "warning", "banned"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái không hợp lệ",
      });
    }

    const updatedCustomer = await customerService.updateCustomerStatus(
      id,
      status
    );

    if (!updatedCustomer) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khách hàng",
      });
    }

    res.json({
      success: true,
      message: "Cập nhật trạng thái thành công",
      data: updatedCustomer,
    });
  } catch (error) {
    console.error("Error updating customer status:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi cập nhật trạng thái",
    });
  }
};

exports.deleteCustomer = async (req, res) => {
  try {
    const deleted = await customerService.deleteCustomer(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khách hàng",
      });
    }

    res.json({
      success: true,
      message: "Xóa khách hàng thành công",
    });
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi xóa khách hàng",
    });
  }
};

exports.login = async (req, res) => {
  try {
    console.log("Login request body:", req.body);
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email và mật khẩu là bắt buộc",
      });
    }

    const customer = await customerService.getCustomerByEmail(email);
    console.log("Customer found:", customer ? "Yes" : "No");

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    if (customer.status === "banned") {
      return res.status(403).json({
        success: false,
        message: "Tài khoản của bạn đã bị khóa",
      });
    }

    console.log("Customer:", customer.isEmailVerified);
    const isEmailVerified =
      customer.isEmailVerified === undefined ? true : customer.isEmailVerified;

    if (!isEmailVerified) {
      return res.status(401).json({
        success: false,
        message: "Vui lòng xác thực email trước khi đăng nhập",
      });
    }

    console.log("🔍 === PASSWORD DEBUG ===");
    console.log("🔍 Input password:", password);
    console.log("🔍 Stored hash:", customer.password);

    const isPasswordValid = await bcrypt.compare(password, customer.password);
    console.log("🔍 Password comparison result:", isPasswordValid);

    const newHash = await bcrypt.hash(password, 10);
    console.log("🔍 New hash from input:", newHash);
    console.log("🔍 ========================");

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const token = jwt.sign(
      {
        id: customer._id,
        role: "Customer",
        email: customer.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    res.cookie("customerToken", token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const { password: _, ...customerData } = customer.toObject();

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        user: customerData,
        token: token,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng nhập",
    });
  }
};

exports.logout = (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Đăng xuất thành công" });
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    console.log(
      "Change password request body:",
      currentPassword ? "******" : undefined,
      newPassword ? "******" : undefined,
      req.userId
    );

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

    const customer = await customerService.getCustomerWithPasswordById(
      req.userId
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông tin khách hàng",
      });
    }

    console.log("Customer found:", customer ? "Yes" : "No");
    console.log("Password exists:", customer.password ? "Yes" : "No");

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      customer.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Mật khẩu hiện tại không chính xác",
      });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await customerService.updateCustomerPassword(req.userId, hashed);

    res.json({
      success: true,
      message: "Đổi mật khẩu thành công",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Có lỗi xảy ra khi đổi mật khẩu",
    });
  }
};
