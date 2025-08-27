const Customer = require("../models/customer.model");
const tokenService = require("../services/token.service");

exports.register = async (req, res) => {
  try {
    const { email, password, name, phone } = req.body;

    const existingCustomer = await Customer.findOne({ email });

    if (existingCustomer) {
      if (!existingCustomer.isEmailVerified) {
        const verificationToken = await tokenService.generateToken(
          existingCustomer._id,
          "emailVerification"
        );

        await tokenService.sendVerificationEmail(email, verificationToken);

        return res.status(200).json({
          message:
            "Email chưa được xác thực. Chúng tôi đã gửi lại email xác thực, vui lòng kiểm tra hộp thư của bạn.",
          user: existingCustomer,
        });
      } else {
        return res.status(400).json({
          message: "Email này đã được đăng ký và xác thực.",
        });
      }
    }

    const customer = await Customer.create({
      email,
      password,
      name,
      phone,
    });

    const verificationToken = await tokenService.generateToken(
      customer._id,
      "emailVerification"
    );
    await tokenService.sendVerificationEmail(email, verificationToken);

    res.status(201).json({
      message:
        "Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản.",
      user: customer,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Token xác thực không được cung cấp",
      });
    }

    console.log("Verifying email with token:", token);

    const tokenDoc = await tokenService.verifyToken(token, "emailVerification");
    console.log("Token document found:", tokenDoc);

    if (!tokenDoc) {
      return res.status(400).json({
        success: false,
        message: "Token không hợp lệ hoặc đã hết hạn",
      });
    }

    const customer = await Customer.findById(tokenDoc.userId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản",
      });
    }

    if (customer.isEmailVerified) {
      console.log("Email already verified for customer:", customer.email);
      return res.status(200).json({
        success: true,
        message: "Email đã được xác thực trước đó",
        data: {
          email: customer.email,
          isEmailVerified: true,
          customerId: customer._id,
        },
      });
    }

    await Customer.findByIdAndUpdate(tokenDoc.userId, {
      $set: {
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    await tokenService.deleteToken(token, "emailVerification");

    console.log(`Email verified successfully for customer: ${customer.email}`);

    res.status(200).json({
      success: true,
      message: "Email đã được xác thực thành công",
      data: {
        email: customer.email,
        isEmailVerified: true,
        customerId: customer._id,
      },
    });
  } catch (error) {
    console.error("Verify email error:", error);

    let errorMessage = "Lỗi khi xác thực email";
    let statusCode = 500;

    if (error.message.includes("không tồn tại")) {
      errorMessage = "Token không hợp lệ";
      statusCode = 400;
    } else if (error.message.includes("hết hạn")) {
      errorMessage = "Token đã hết hạn";
      statusCode = 400;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: error.message,
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const customer = await Customer.findOne({ email });

    if (!customer) {
      return res.status(404).json({ message: "Email không tồn tại" });
    }

    const resetToken = await tokenService.generateToken(
      customer._id,
      "passwordReset"
    );
    await tokenService.sendPasswordResetEmail(email, resetToken);

    res.json({
      message: "Hướng dẫn đặt lại mật khẩu đã được gửi đến email của bạn",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    console.log("Received reset password request:", { token });

    const tokenDoc = await tokenService.verifyToken(token, "passwordReset");
    console.log("Token document for reset:", tokenDoc);

    if (!tokenDoc) {
      return res
        .status(400)
        .json({ message: "Token không hợp lệ hoặc đã hết hạn" });
    }

    const customer = await Customer.findById(tokenDoc.userId);
    if (!customer) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    customer.password = newPassword;
    await customer.save();

    await tokenService.deleteToken(token, "passwordReset");

    res.json({ message: "Mật khẩu đã được cập nhật thành công" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(400).json({ message: error.message });
  }
};

exports.verifyResetToken = async (req, res) => {
  try {
    const { token } = req.query;
    console.log("Received token for verification:", token);

    const tokenDoc = await tokenService.verifyToken(token, "passwordReset");
    console.log("Token document:", tokenDoc);

    if (!tokenDoc) {
      return res
        .status(400)
        .json({ message: "Token không hợp lệ hoặc đã hết hạn" });
    }

    res.json({ message: "Token hợp lệ" });
  } catch (error) {
    console.error("Verify reset token error:", error);
    res.status(400).json({ message: error.message });
  }
};
