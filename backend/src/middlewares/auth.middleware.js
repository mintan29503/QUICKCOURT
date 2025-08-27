const jwt = require("jsonwebtoken");
const Customer = require("../models/customer.model");

exports.verifyToken = async (req, res, next) => {
  let token = null;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7);
  }

  if (!token) {
    token =
      req.cookies.adminToken ||
      req.cookies.ownerToken ||
      req.cookies.employeeToken ||
      req.cookies.token;
  }

  console.log("token found:", !!token);

  if (!token) {
    return res.status(401).json({ message: "Token is missing" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    req.role = decoded.role;

    if (req.role === "customer") {
      const customer = await Customer.findById(req.userId);
      if (!customer || customer.trustPoint < 75) {
        return res.status(403).json({
          message:
            "Tài khoản của bạn đã bị khóa tạm thời do điểm tin cậy dưới 75 vì nhiều lần không đến sau khi đặt sân. Nếu có nhầm lẫn, vui lòng liên hệ hỗ trợ để được xem xét.",
        });
      }
    }

    console.log("role:", req.role);
    next();
  } catch (error) {
    console.log("Token verification failed:", error.message);
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

exports.allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.role)) {
      return res.status(403).json({
        message: `Permission denied. Required roles: ${roles.join(
          ", "
        )}, but got: ${req.role}`,
      });
    }
    next();
  };
};
