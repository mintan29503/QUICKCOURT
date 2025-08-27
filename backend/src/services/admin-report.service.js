const mongoose = require("mongoose");
const Customer = require("../models/customer.model");
const Owner = require("../models/owner.model");
const Employee = require("../models/employee.model");
const SportCenter = require("../models/sportCenter.model");
const Service = require("../models/service.model");
const Booking = require("../models/booking.model");
const Invoice = require("../models/invoice.model");

const toObjectId = (id) => {
  try {
    if (!id) return null;
    return new mongoose.Types.ObjectId(id);
  } catch (err) {
    console.error("Invalid ObjectId:", id, err);
    return null;
  }
};

const safeNumberConversion = (value) => {
  if (value === null || value === undefined || value === "") {
    return 0;
  }
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num;
};

const isValidDateString = (dateString) => {
  if (!dateString || typeof dateString !== "string") return false;

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) return false;

  const date = new Date(dateString);
  return !isNaN(date.getTime());
};

module.exports = {
  getAdminDashboardData: async (startDate, endDate) => {
    try {
      console.log("Processing admin dashboard data with params:", {
        startDate,
        endDate,
      });

      if (!isValidDateString(startDate) || !isValidDateString(endDate)) {
        throw new Error("Invalid date format. Please use YYYY-MM-DD format.");
      }

      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error(
          "Invalid date conversion. Please check your input dates."
        );
      }

      let usersData = { total: 0, data: [] };
      let sportCentersData = { total: 0, active: 0, banned: 0 };
      let servicesData = { total: 0, data: [] };
      let bookingsData = { total: 0, data: [] };
      let revenueData = { total: 0, data: [] };

      try {
        const [customers, owners, employees] = await Promise.all([
          Customer.countDocuments(),
          Owner.countDocuments(),
          Employee.countDocuments(),
        ]);

        usersData.total = customers + owners + employees;
        usersData.data = [
          { name: "Khách hàng", value: customers },
          { name: "Chủ sân", value: owners },
          { name: "Nhân viên", value: employees },
        ];

        const [customerReg, ownerReg, employeeReg] = await Promise.all([
          Customer.aggregate([
            {
              $match: {
                createdAt: { $gte: start, $lte: end },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ]),
          Owner.aggregate([
            {
              $match: {
                createdAt: { $gte: start, $lte: end },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ]),
          Employee.aggregate([
            {
              $match: {
                createdAt: { $gte: start, $lte: end },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ]),
        ]);

        const registrationMap = new Map();

        [...customerReg, ...ownerReg, ...employeeReg].forEach((item) => {
          const date = item._id;
          if (registrationMap.has(date)) {
            registrationMap.set(date, registrationMap.get(date) + item.count);
          } else {
            registrationMap.set(date, item.count);
          }
        });

        usersData.registrationData = Array.from(registrationMap.entries())
          .map(([date, count]) => ({
            date,
            count,
          }))
          .sort((a, b) => new Date(a.date) - new Date(b.date));
      } catch (error) {
        console.error("Error processing users data:", error);
        usersData = { total: 0, data: [] };
      }

      try {
        const sportCenters = await SportCenter.find();
        sportCentersData.total = sportCenters.length;

        const ownerIds = sportCenters.map((center) => center.ownerId);
        const ownerStatuses = await Owner.find({
          _id: { $in: ownerIds },
        }).select("_id status");

        const statusMap = new Map();
        ownerStatuses.forEach((owner) => {
          statusMap.set(owner._id.toString(), owner.status);
        });

        sportCentersData.active = sportCenters.filter(
          (center) => statusMap.get(center.ownerId.toString()) === "active"
        ).length;

        sportCentersData.banned = sportCenters.filter(
          (center) => statusMap.get(center.ownerId.toString()) === "banned"
        ).length;

        const sportCenterReg = await SportCenter.aggregate([
          {
            $match: {
              createdAt: { $gte: start, $lte: end },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]);

        sportCentersData.registrationData = sportCenterReg.map((item) => ({
          date: item._id,
          count: item.count,
        }));
      } catch (error) {
        console.error("Error processing sport centers data:", error);
        sportCentersData = { total: 0, active: 0, banned: 0 };
      }

      try {
        const servicesCount = await Service.countDocuments();
        servicesData.total = servicesCount;

        const servicesByCategory = await Service.aggregate([
          {
            $lookup: {
              from: "servicecategories",
              localField: "serviceCategoryId",
              foreignField: "_id",
              as: "category",
            },
          },
          {
            $unwind: {
              path: "$category",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $group: {
              _id: "$category.name",
              count: { $sum: 1 },
            },
          },
          {
            $sort: { count: -1 },
          },
        ]);

        servicesData.data = servicesByCategory.map((item) => ({
          name: item._id || "Không phân loại",
          value: item.count,
        }));
      } catch (error) {
        console.error("Error processing services data:", error);
        servicesData = { total: 0, data: [] };
      }

      try {
        const totalBookings = await Booking.countDocuments({
          bookingDate: { $gte: start, $lte: end },
        });

        bookingsData.total = totalBookings;

        const bookingsByDate = await Booking.aggregate([
          {
            $match: {
              bookingDate: { $gte: start, $lte: end },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$bookingDate" },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]);

        bookingsData.data = bookingsByDate.map((item) => ({
          date: item._id,
          count: item.count,
        }));
      } catch (error) {
        console.error("Error processing bookings data:", error);
        bookingsData = { total: 0, data: [] };
      }

      try {
        const invoiceRevenuePipeline = [
          {
            $match: {
              createdAt: { $gte: start, $lte: end },
              status: "paid",
            },
          },
          {
            $group: {
              _id: null,
              courtRevenue: { $sum: "$totalAmount" },
              serviceRevenue: { $sum: "$serviceAmount" },
            },
          },
        ];

        const dailyInvoicePipeline = [
          {
            $match: {
              createdAt: { $gte: start, $lte: end },
              status: "paid",
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
              courtRevenue: { $sum: "$totalAmount" },
              serviceRevenue: { $sum: "$serviceAmount" },
            },
          },
          { $sort: { _id: 1 } },
        ];

        const [invoiceResults, dailyResults] = await Promise.all([
          Invoice.aggregate(invoiceRevenuePipeline),
          Invoice.aggregate(dailyInvoicePipeline),
        ]);

        const totalResults = invoiceResults[0] || {
          courtRevenue: 0,
          serviceRevenue: 0,
        };
        revenueData = {
          total: safeNumberConversion(
            totalResults.courtRevenue + totalResults.serviceRevenue
          ),
          courtRevenue: safeNumberConversion(totalResults.courtRevenue),
          serviceRevenue: safeNumberConversion(totalResults.serviceRevenue),
        };

        revenueData.data = dailyResults.map((item) => ({
          date: item._id,
          amount: safeNumberConversion(item.courtRevenue + item.serviceRevenue),
          courtAmount: safeNumberConversion(item.courtRevenue),
          serviceAmount: safeNumberConversion(item.serviceRevenue),
        }));

        console.log("Invoice revenue results:", {
          total: revenueData.total,
          courtRevenue: revenueData.courtRevenue,
          serviceRevenue: revenueData.serviceRevenue,
        });
      } catch (error) {
        console.error("Error processing revenue data:", error);
        revenueData = {
          total: 0,
          courtRevenue: 0,
          serviceRevenue: 0,
          data: [],
        };
      }

      return {
        users: usersData,
        sportCenters: sportCentersData,
        services: servicesData,
        bookings: bookingsData,
        revenue: {
          ...revenueData,
          details: {
            court: revenueData.courtRevenue,
            service: revenueData.serviceRevenue,
          },
        },
      };
    } catch (error) {
      console.error("Admin dashboard data error:", error);
      throw error;
    }
  },
};
