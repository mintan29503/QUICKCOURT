const Employee = require("../models/employee.model");
const SportCenter = require("../models/sportCenter.model");
const uploadService = require("./UploadImage");

class EmployeeService {
  async createEmployee(employeeData) {
    try {
      const existingEmployee = await Employee.findOne({
        email: employeeData.email,
      });
      if (existingEmployee) {
        throw new Error("Email đã tồn tại");
      }

      const employee = new Employee(employeeData);
      const savedEmployee = await employee.save();

      const populatedEmployee = await Employee.findById(savedEmployee._id)
        .select("-password")
        .populate("sportCenterId", "name address");

      return populatedEmployee;
    } catch (error) {
      throw error;
    }
  }

  async getAllEmployees() {
    try {
      const employees = await Employee.find()
        .select("-password")
        .populate("sportCenterId", "name address")
        .sort({ createdAt: -1 });
      return employees;
    } catch (error) {
      throw error;
    }
  }

  async getEmployeeById(id) {
    try {
      const employee = await Employee.findById(id)
        .select("-password")
        .populate("sportCenterId", "name address");
      return employee;
    } catch (error) {
      throw error;
    }
  }

  async getEmployeeByEmail(email) {
    try {
      const employee = await Employee.findOne({ email }).populate(
        "sportCenterId",
        "name address"
      );
      return employee;
    } catch (error) {
      throw error;
    }
  }

  async updateEmployee(id, updateData) {
    try {
      const employee = await Employee.findById(id);
      if (!employee) {
        throw new Error("Không tìm thấy nhân viên");
      }

      if (updateData.email && updateData.email !== employee.email) {
        const existingEmployee = await Employee.findOne({
          email: updateData.email,
          _id: { $ne: id },
        });
        if (existingEmployee) {
          throw new Error("Email đã tồn tại");
        }
      }

      if (updateData.avatarImage && employee.avatarImage) {
        try {
          await uploadService.deleteByUrl(employee.avatarImage);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete old avatar:",
            deleteError.message
          );
        }
      }

      const updatedEmployee = await Employee.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      })
        .select("-password")
        .populate("sportCenterId", "name address");

      return updatedEmployee;
    } catch (error) {
      throw error;
    }
  }

  async getEmployeeByIdWithPassword(id) {
    try {
      const employee = await Employee.findById(id).populate(
        "sportCenterId",
        "name address"
      );
      return employee;
    } catch (error) {
      throw error;
    }
  }

  async updateEmployeePassword(id, hashedPassword) {
    try {
      const employee = await Employee.findByIdAndUpdate(
        id,
        { password: hashedPassword },
        { new: true }
      )
        .select("-password")
        .populate("sportCenterId", "name address");

      return employee;
    } catch (error) {
      throw error;
    }
  }

  async deleteEmployee(id) {
    try {
      const employee = await Employee.findById(id);
      if (!employee) {
        throw new Error("Không tìm thấy nhân viên");
      }

      if (employee.avatarImage) {
        try {
          await uploadService.deleteByUrl(employee.avatarImage);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete avatar:",
            deleteError.message
          );
        }
      }

      const deletedEmployee = await Employee.findByIdAndDelete(id);
      return deletedEmployee;
    } catch (error) {
      throw error;
    }
  }

  async getEmployeesBySportCenter(sportCenterId) {
    try {
      const employees = await Employee.find({ sportCenterId })
        .select("-password")
        .populate("sportCenterId", "name address")
        .sort({ createdAt: -1 });
      return employees;
    } catch (error) {
      throw error;
    }
  }

  async getEmployeesByOwner(ownerId) {
    try {
      const sportCenters = await SportCenter.find({ ownerId }).select("_id");
      const sportCenterIds = sportCenters.map((sc) => sc._id);

      const employees = await Employee.find({
        sportCenterId: { $in: sportCenterIds },
      })
        .select("-password")
        .populate("sportCenterId", "name address")
        .sort({ createdAt: -1 });

      return employees;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new EmployeeService();
