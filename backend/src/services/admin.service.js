const Admin = require("../models/admin.model");

exports.createAdmin = async (data) => Admin.create(data);

exports.getAllAdmins = async () => Admin.find().select("-password");

exports.getAdminById = async (id) => Admin.findById(id).select("-password");

exports.getAdminByIdWithPassword = async (id) => Admin.findById(id);

exports.getAdminByEmail = async (email) => Admin.findOne({ email });

exports.updateAdmin = async (id, data) =>
  Admin.findByIdAndUpdate(id, data, { new: true }).select("-password");

exports.deleteAdmin = async (id) => Admin.findByIdAndDelete(id);

exports.updateAdminPassword = async (id, hashedPassword) =>
  Admin.findByIdAndUpdate(id, { password: hashedPassword });
