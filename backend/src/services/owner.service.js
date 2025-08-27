const Owner = require("../models/owner.model");
const SportCenter = require("../models/sportCenter.model");
const Court = require("../models/court.model");
const TimeSlotPolicy = require("../models/timeSlotPolicy.model");
const ServiceCategory = require("../models/serviceCategory.model");
const Service = require("../models/service.model");
const Booking = require("../models/booking.model");
const Comment = require("../models/comment.model");
const Employee = require("../models/employee.model");

class OwnerService {
  async createOwner(ownerData) {
    try {
      const owner = new Owner(ownerData);
      const savedOwner = await owner.save();

      return savedOwner;
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async getAllOwners() {
    try {
      const owners = await Owner.find()
        .select("-password")
        .sort({ createdAt: -1 });
      return owners;
    } catch (error) {
      throw error;
    }
  }

  async getAllOwnersWithSportCenter() {
    try {
      const owners = await Owner.find()
        .select("-password")
        .sort({ createdAt: -1 });

      const ownersWithSportCenter = await Promise.all(
        owners.map(async (owner) => {
          const sportCenter = await SportCenter.findOne({
            ownerId: owner._id,
          }).select("name address description");

          return {
            ...owner.toObject(),
            sportCenter: sportCenter || null,
          };
        })
      );

      return ownersWithSportCenter;
    } catch (error) {
      throw error;
    }
  }

  async getOwnerById(id) {
    try {
      return await Owner.findById(id, { password: 0 });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async getOwnerByEmail(email) {
    try {
      return await Owner.findOne({ email });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async updateOwner(id, updateData) {
    try {
      const updatedOwner = await Owner.findByIdAndUpdate(
        id,
        { ...updateData, updatedAt: Date.now() },
        { new: true, runValidators: true }
      ).select("-password");

      return updatedOwner;
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async updateOwnerPassword(id, hashedPassword) {
    try {
      return await Owner.findByIdAndUpdate(
        id,
        { password: hashedPassword, updatedAt: Date.now() },
        { new: true }
      ).select("-password");
    } catch (error) {
      throw new Error(error.message);
    }
  }

  async deleteOwner(id) {
    try {
      const sportCenters = await SportCenter.find({ ownerId: id });

      if (sportCenters.length > 0) {
        const sportCenterIds = sportCenters.map((center) => center._id);

        const courts = await Court.find({
          sportCenterId: { $in: sportCenterIds },
        });
        const courtIds = courts.map((court) => court._id);

        await TimeSlotPolicy.deleteMany({ courtId: { $in: courtIds } });
        console.log(`Đã xóa các chính sách giờ cho ${courtIds.length} sân`);

        await Booking.deleteMany({ courtId: { $in: courtIds } });
        console.log(`Đã xóa các đặt sân liên quan đến ${courtIds.length} sân`);

        await Court.deleteMany({ sportCenterId: { $in: sportCenterIds } });
        console.log(`Đã xóa ${courts.length} sân thuộc các trung tâm thể thao`);

        const serviceCategories = await ServiceCategory.find({
          sportCenterId: { $in: sportCenterIds },
        });
        const serviceCategoryIds = serviceCategories.map(
          (category) => category._id
        );

        await Service.deleteMany({
          serviceCategoryId: { $in: serviceCategoryIds },
        });
        console.log(
          `Đã xóa các dịch vụ thuộc ${serviceCategoryIds.length} danh mục dịch vụ`
        );

        await ServiceCategory.deleteMany({
          sportCenterId: { $in: sportCenterIds },
        });
        console.log(`Đã xóa ${serviceCategories.length} danh mục dịch vụ`);

        await Comment.deleteMany({ bookingId: { $in: courtIds } });
        console.log(`Đã xóa các đánh giá liên quan đến các trung tâm thể thao`);

        await Employee.deleteMany({ sportCenterId: { $in: sportCenterIds } });
        console.log(`Đã xóa các nhân viên thuộc các trung tâm thể thao`);

        await SportCenter.deleteMany({ ownerId: id });
        console.log(
          `Đã xóa ${sportCenters.length} trung tâm thể thao của owner ${id}`
        );
      }

      const deletedOwner = await Owner.findByIdAndDelete(id);

      return {
        owner: deletedOwner,
        sportCentersDeleted: sportCenters.length,
        message: "Đã xóa owner và tất cả dữ liệu liên quan",
      };
    } catch (error) {
      console.error("Lỗi khi xóa owner:", error);
      throw new Error(`Lỗi khi xóa owner: ${error.message}`);
    }
  }

  async updateOwnerStatus(id, status) {
    try {
      const updatedOwner = await Owner.findByIdAndUpdate(
        id,
        { status },
        { new: true }
      ).select("-password");

      return updatedOwner;
    } catch (error) {
      throw error;
    }
  }

  async getOwnerWithSportCenters(ownerId) {
    try {
      const owner = await Owner.findById(ownerId).select("-password");
      if (!owner) {
        throw new Error("Không tìm thấy owner");
      }

      const sportCenters = await SportCenter.find({ ownerId });

      return {
        owner,
        sportCenters,
      };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new OwnerService();
