const employeeService = require("../services/employee.service");
const sportCenterService = require("../services/sportCenter.service");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const tokenService = require("../services/token.service");

exports.createEmployee = async (req, res) => {
  try {
    const { name, email, password, phone, sportCenterId } = req.body;
    const ownerId = req.userId;

    if (!name || !email || !password || !sportCenterId) {
      return res.status(400).json({
        success: false,
        message: "Tên, email, mật khẩu và ID trung tâm thể thao là bắt buộc",
      });
    }

    const sportCenter = await sportCenterService.getSportCenterById(
      sportCenterId
    );
    if (!sportCenter) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy trung tâm thể thao",
      });
    }

    if (sportCenter.ownerId._id.toString() !== ownerId.toString()) {
      console.log(
        `Owner ID: ${ownerId}, Sport Center Owner ID: ${sportCenter.ownerId}`
      );
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền tạo nhân viên cho trung tâm này",
      });
    }

    const employeeData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: phone ? phone.trim() : "",
      sportCenterId,
    };

    if (req.file) {
      employeeData.avatarImage = req.file.path;
    }

    const newEmployee = await employeeService.createEmployee(employeeData);

    res.status(201).json({
      success: true,
      message: "Tạo nhân viên thành công",
      data: newEmployee,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại",
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi tạo nhân viên",
    });
  }
};

exports.getAllEmployees = async (req, res) => {
  try {
    const ownerId = req.userId;
    const { sportCenterId } = req.query;

    let employees;

    if (sportCenterId) {
      const sportCenter = await sportCenterService.getSportCenterById(
        sportCenterId
      );
      if (
        !sportCenter ||
        sportCenter.ownerId._id.toString() !== ownerId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "Bạn không có quyền xem nhân viên của trung tâm này",
        });
      }
      employees = await employeeService.getEmployeesBySportCenter(
        sportCenterId
      );
    } else {
      employees = await employeeService.getEmployeesByOwner(ownerId);
    }

    res.json({
      success: true,
      data: employees,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy danh sách nhân viên",
    });
  }
};

exports.getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;
    const ownerId = req.userId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên là bắt buộc",
      });
    }

    const employee = await employeeService.getEmployeeById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên",
      });
    }

    const sportCenter = await sportCenterService.getSportCenterById(
      employee.sportCenterId
    );
    if (
      !sportCenter ||
      sportCenter.ownerId._id.toString() !== ownerId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xem nhân viên này",
      });
    }

    res.json({
      success: true,
      data: employee,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy thông tin nhân viên",
    });
  }
};

exports.updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, status } = req.body;
    const ownerId = req.userId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên là bắt buộc",
      });
    }

    const existingEmployee = await employeeService.getEmployeeById(id);
    if (!existingEmployee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên",
      });
    }

    const sportCenter = await sportCenterService.getSportCenterById(
      existingEmployee.sportCenterId
    );
    if (
      !sportCenter ||
      sportCenter.ownerId._id.toString() !== ownerId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền cập nhật nhân viên này",
      });
    }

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

    if (req.file) {
      updateData.avatarImage = req.file.path;
    }

    const updatedEmployee = await employeeService.updateEmployee(
      id,
      updateData
    );

    res.json({
      success: true,
      message: "Cập nhật nhân viên thành công",
      data: updatedEmployee,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email đã tồn tại",
      });
    }
    console.log("Error updating employee:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi cập nhật nhân viên",
    });
  }
};

exports.deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const ownerId = req.userId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên là bắt buộc",
      });
    }

    const employee = await employeeService.getEmployeeById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên",
      });
    }

    const sportCenter = await sportCenterService.getSportCenterById(
      employee.sportCenterId
    );
    if (
      !sportCenter ||
      sportCenter.ownerId._id.toString() !== ownerId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xóa nhân viên này",
      });
    }

    await employeeService.deleteEmployee(id);

    res.json({
      success: true,
      message: "Xóa nhân viên thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi xóa nhân viên",
    });
  }
};

exports.getEmployeesBySportCenter = async (req, res) => {
  try {
    const { sportCenterId } = req.params;
    const ownerId = req.userId;

    const sportCenter = await sportCenterService.getSportCenterById(
      sportCenterId
    );
    if (!sportCenter) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy trung tâm thể thao",
      });
    }

    if (sportCenter.ownerId._id.toString() !== ownerId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền xem nhân viên của trung tâm này",
      });
    }

    const employees = await employeeService.getEmployeesBySportCenter(
      sportCenterId
    );

    res.json({
      success: true,
      data: employees,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy danh sách nhân viên",
    });
  }
};

exports.updateEmployeeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const ownerId = req.userId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên là bắt buộc",
      });
    }

    if (!status || !["active", "warning", "banned"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái không hợp lệ",
      });
    }

    const existingEmployee = await employeeService.getEmployeeById(id);
    if (!existingEmployee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên",
      });
    }

    const sportCenter = await sportCenterService.getSportCenterById(
      existingEmployee.sportCenterId
    );
    if (
      !sportCenter ||
      sportCenter.ownerId._id.toString() !== ownerId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền cập nhật nhân viên này",
      });
    }

    const updatedEmployee = await employeeService.updateEmployee(id, {
      status,
    });

    res.json({
      success: true,
      message: "Cập nhật trạng thái nhân viên thành công",
      data: updatedEmployee,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi cập nhật trạng thái nhân viên",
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

    const employee = await employeeService.getEmployeeByEmail(email);
    if (!employee) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const token = jwt.sign(
      { id: employee._id, role: "Employee" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("employeeToken", token, {
      httpOnly: false,
      secure: false,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const { password: _, ...employeeWithoutPassword } = employee.toObject();

    res.json({
      success: true,
      message: "Đăng nhập thành công",
      data: employeeWithoutPassword,
    });
  } catch (error) {
    console.error("Employee login error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server",
    });
  }
};

exports.logout = async (req, res) => {
  try {
    res.clearCookie("employeeToken");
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
    const { oldPassword, newPassword } = req.body;
    const employeeId = req.userId;

    if (!oldPassword || oldPassword.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu cũ không được để trống",
      });
    }

    if (!newPassword || newPassword.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới không được để trống",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    const employee = await employeeService.getEmployeeByIdWithPassword(
      employeeId
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên",
      });
    }

    console.log("Employee found:", {
      id: employee._id,
      hasPassword: !!employee.password,
    });
    console.log("Old password provided:", !!oldPassword);

    if (!employee.password) {
      return res.status(500).json({
        success: false,
        message: "Lỗi dữ liệu người dùng",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, employee.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu cũ không đúng",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await employeeService.updateEmployeePassword(employeeId, hashedPassword);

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
    const employeeId = req.userId;

    const employee = await employeeService.getEmployeeById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông tin nhân viên",
      });
    }

    res.json({
      success: true,
      data: employee,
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
    const employeeId = req.userId;
    const { name, phone } = req.body;

    console.log("Update profile - Employee ID:", employeeId);
    console.log("Update profile - Data:", { name, phone });
    console.log("Update profile - File:", req.file);

    if (!employeeId) {
      return res.status(401).json({
        success: false,
        message: "Không tìm thấy thông tin xác thực",
      });
    }

    const existingEmployee = await employeeService.getEmployeeById(employeeId);
    if (!existingEmployee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên",
      });
    }

    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Tên là bắt buộc",
      });
    }

    const updateData = {
      name: name.trim(),
      phone: phone || "",
    };

    if (req.file) {
      updateData.avatarImage = req.file.path;
    }

    const updatedEmployee = await employeeService.updateEmployee(
      employeeId,
      updateData
    );

    res.json({
      success: true,
      message: "Cập nhật thông tin thành công",
      data: updatedEmployee,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi server khi cập nhật thông tin",
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const employee = await employeeService.getEmployeeByEmail(email);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Email không tồn tại",
      });
    }

    const resetToken = await tokenService.generateToken(
      employee._id,
      "passwordReset"
    );
    await tokenService.sendPasswordResetEmail(email, resetToken, "employee");

    res.json({
      success: true,
      message: "Hướng dẫn đặt lại mật khẩu đã được gửi đến email của bạn",
    });
  } catch (error) {
    console.error("Employee forgot password error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    console.log("Received employee reset password request:", { token });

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
    await employeeService.updateEmployeePassword(
      tokenDoc.userId,
      hashedPassword
    );

    await tokenService.deleteToken(token, "passwordReset");

    res.json({
      success: true,
      message: "Đặt lại mật khẩu thành công",
    });
  } catch (error) {
    console.error("Employee reset password error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Token không hợp lệ hoặc đã hết hạn",
    });
  }
};

exports.verifyResetToken = async (req, res) => {
  try {
    console.log("TEST LAY TOKEN");
    const { token } = req.query;
    console.log("Received employee verify reset token request:", { token });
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
    console.error("Employee verify reset token error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Token không hợp lệ hoặc đã hết hạn",
    });
  }
};
