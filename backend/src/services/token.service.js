const Token = require("../models/token.model");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

class TokenService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }

  async generateToken(userId, type) {
    const token = crypto.randomBytes(32).toString("hex");

    await Token.create({
      userId,
      token,
      type,
    });

    return token;
  }

  async verifyToken(token, type) {
    try {
      console.log("Verifying token:", { token, type });
      console.log("Current time:", new Date().toISOString());

      const tokenDoc = await Token.findOne({
        token,
        type,
      });

      console.log("Found token document:", tokenDoc);

      if (!tokenDoc) {
        throw new Error("Token không tồn tại");
      }

      if (tokenDoc.expiresAt && tokenDoc.expiresAt < Date.now()) {
        console.log(
          "Token expired at:",
          new Date(tokenDoc.expiresAt).toISOString()
        );
        throw new Error("Token đã hết hạn");
      }

      return tokenDoc;
    } catch (error) {
      console.error("Token verification error:", error);
      throw error;
    }
  }

  async deleteToken(token, type) {
    await Token.deleteOne({ token, type });
  }

  async sendVerificationEmail(email, token) {
    const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    await this.transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Xác thực email của bạn",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Xác thực email của bạn</h2>
          <p>Vui lòng click vào nút bên dưới để xác thực email của bạn:</p>
          <a href="${verificationLink}" 
             style="display: inline-block; padding: 10px 20px; background-color: #000; color: #fff; text-decoration: none; border-radius: 5px; margin: 20px 0;">
             Xác thực email
          </a>
          <p>Link xác thực này sẽ hết hạn sau 5 phút.</p>
        </div>
      `,
    });
  }

  async sendPasswordResetEmail(email, token, role = "customer") {
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}&role=${role}`;

    let roleText = "khách hàng";
    let loginPath = "/customer/login";

    if (role === "employee") {
      roleText = "nhân viên";
      loginPath = "/employee/login";
    } else if (role === "owner") {
      roleText = "chủ sân";
      loginPath = "/owner/login";
    }

    await this.transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Đặt lại mật khẩu tài khoản ${roleText}`,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Đặt lại mật khẩu tài khoản ${roleText}</h2>
        <p>Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản ${roleText} của mình.</p>
        <p>Vui lòng nhấp vào nút bên dưới để đặt lại mật khẩu:</p>
        <div style="text-align: center; margin: 20px 0;">
          <a href="${resetLink}" 
             style="display: inline-block; padding: 12px 24px; background-color: #000; color: #fff; text-decoration: none; border-radius: 5px;">
             Đặt lại mật khẩu
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">Link này sẽ hết hạn sau 5 phút.</p>
        <p style="color: #666; font-size: 14px;">Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
        <p style="color: #666; font-size: 14px;">Sau khi đặt lại mật khẩu thành công, bạn có thể đăng nhập tại: 
           <a href="${process.env.FRONTEND_URL}${loginPath}">${process.env.FRONTEND_URL}${loginPath}</a>
        </p>
      </div>
    `,
    });
  }
}

module.exports = new TokenService();
