const mongoose = require("mongoose");
const Booking = require("../models/booking.model");
const SportCenter = require("../models/sportCenter.model");
const Court = require("../models/court.model");
const Invoice = require("../models/invoice.model");
const Comment = require("../models/comment.model");
const Service = require("../models/service.model");
const Employee = require("../models/employee.model");

const getOwnerSportCenterIds = async (ownerId) => {
  try {
    const ownerObjId = toObjectId(ownerId);
    const sportCenters = await SportCenter.find({ ownerId: ownerObjId });
    return sportCenters.map((center) => center._id);
  } catch (error) {
    console.error("Error getting owner sport centers:", error);
    throw error;
  }
};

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
  getDashboardData: async (startDate, endDate, sportCenterId) => {
    try {
      console.log("Processing dashboard data with params:", {
        startDate,
        endDate,
        sportCenterId,
      });

      if (!isValidDateString(startDate) || !isValidDateString(endDate)) {
        throw new Error("Invalid date format. Please use YYYY-MM-DD format.");
      }

      const sportCenterObjId = toObjectId(sportCenterId);

      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error(
          "Invalid date conversion. Please check your input dates."
        );
      }

      const sportCenterIds = sportCenterObjId ? [sportCenterObjId] : [];

      console.log(
        "Using sport centers:",
        sportCenterIds.map((id) => id.toString())
      );

      const COMPLETED_STATUSES = ["completed", "paid", "commented"];

      const revenuePipeline = [
        {
          $match: {
            $or: [
              {
                bookingId: {
                  $in: await Booking.find({
                    courtId: {
                      $in: await Court.find({
                        sportCenterId: { $in: sportCenterIds },
                      }).distinct("_id"),
                    },
                    bookingDate: { $gte: start, $lte: end },
                    status: { $in: COMPLETED_STATUSES },
                  }).distinct("_id"),
                },
              },
              {
                bookingId: null,
                type: "walk-in",
                employeeId: {
                  $in: await Employee.find({
                    sportCenterId: { $in: sportCenterIds },
                  }).distinct("_id"),
                },
                createdAt: { $gte: start, $lte: end },
              },
            ],
            status: { $in: ["paid"] },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            dailyRevenue: { $sum: "$totalAmount" },
            bookingCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ];

      const serviceRevenuePipeline = [
        {
          $match: {
            $or: [
              {
                bookingId: {
                  $in: await Booking.find({
                    courtId: {
                      $in: await Court.find({
                        sportCenterId: { $in: sportCenterIds },
                      }).distinct("_id"),
                    },
                    bookingDate: { $gte: start, $lte: end },
                    status: { $in: COMPLETED_STATUSES },
                  }).distinct("_id"),
                },
              },
              {
                bookingId: null,
                type: "walk-in",
                employeeId: {
                  $in: await Employee.find({
                    sportCenterId: { $in: sportCenterIds },
                  }).distinct("_id"),
                },
                createdAt: { $gte: start, $lte: end },
              },
            ],
            status: { $in: ["paid"] },
          },
        },
        {
          $unwind: "$invoiceDetails",
        },
        {
          $group: {
            _id: {
              date: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
            },
            dailyServiceRevenue: { $sum: "$invoiceDetails.subtotal" },
            serviceCount: { $sum: 1 },
          },
        },
        { $sort: { "_id.date": 1 } },
      ];

      let revenueData = { total: 0, data: [] };
      let serviceRevenueData = { total: 0, data: [] };
      let bookingsData = { total: 0, data: [] };
      let courtUsageData = [];
      let timeSlotsData = [];
      let reviewsData = [];
      let combinedRevenueData = [];
      let revenueResults = [];

      try {
        console.log("Running revenue pipeline...");
        revenueResults = await Invoice.aggregate(revenuePipeline);
        console.log("Revenue results:", revenueResults);

        revenueData = {
          total: revenueResults.reduce(
            (sum, item) => sum + safeNumberConversion(item.dailyRevenue),
            0
          ),
          data: revenueResults.map((item) => ({
            name: item._id,
            revenue: safeNumberConversion(item.dailyRevenue),
          })),
        };
        console.log("Processed revenue data:", revenueData);
      } catch (error) {
        console.error("Error in revenue pipeline:", error);
        revenueData = { total: 0, data: [] };
      }

      try {
        const serviceResults = await Invoice.aggregate(serviceRevenuePipeline);
        serviceRevenueData = {
          total: serviceResults.reduce(
            (sum, item) => sum + safeNumberConversion(item.dailyServiceRevenue),
            0
          ),
          data: serviceResults.map((item) => ({
            name: item._id.date,
            serviceRevenue: safeNumberConversion(item.dailyServiceRevenue),
          })),
        };

        const serviceCategoriesPipeline = [
          {
            $match: {
              $or: [
                {
                  bookingId: {
                    $in: await Booking.find({
                      courtId: {
                        $in: await Court.find({
                          sportCenterId: { $in: sportCenterIds },
                        }).distinct("_id"),
                      },
                      bookingDate: { $gte: start, $lte: end },
                      status: { $in: COMPLETED_STATUSES },
                    }).distinct("_id"),
                  },
                },
                {
                  bookingId: null,
                  type: "walk-in",
                  employeeId: {
                    $in: await Employee.find({
                      sportCenterId: { $in: sportCenterIds },
                    }).distinct("_id"),
                  },
                  createdAt: { $gte: start, $lte: end },
                },
              ],
              status: { $in: ["paid"] },
            },
          },
          {
            $unwind: "$invoiceDetails",
          },
          {
            $lookup: {
              from: "services",
              localField: "invoiceDetails.serviceId",
              foreignField: "_id",
              as: "serviceInfo",
            },
          },
          {
            $unwind: "$serviceInfo",
          },
          {
            $lookup: {
              from: "servicecategories",
              localField: "serviceInfo.serviceCategoryId",
              foreignField: "_id",
              as: "categoryInfo",
            },
          },
          {
            $unwind: {
              path: "$categoryInfo",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $group: {
              _id: {
                categoryId: "$serviceInfo.serviceCategoryId",
                categoryName: "$categoryInfo.name",
              },
              value: { $sum: "$invoiceDetails.subtotal" },
            },
          },
        ];

        const topServicesPipeline = [
          {
            $match: {
              $or: [
                {
                  bookingId: {
                    $in: await Booking.find({
                      courtId: {
                        $in: await Court.find({
                          sportCenterId: { $in: sportCenterIds },
                        }).distinct("_id"),
                      },
                      bookingDate: { $gte: start, $lte: end },
                      status: { $in: COMPLETED_STATUSES },
                    }).distinct("_id"),
                  },
                },
                {
                  bookingId: null,
                  type: "walk-in",
                  employeeId: {
                    $in: await Employee.find({
                      sportCenterId: { $in: sportCenterIds },
                    }).distinct("_id"),
                  },
                  createdAt: { $gte: start, $lte: end },
                },
              ],
              status: { $in: ["paid"] },
            },
          },
          {
            $unwind: "$invoiceDetails",
          },
          {
            $lookup: {
              from: "services",
              localField: "invoiceDetails.serviceId",
              foreignField: "_id",
              as: "serviceInfo",
            },
          },
          {
            $unwind: "$serviceInfo",
          },
          {
            $lookup: {
              from: "servicecategories",
              localField: "serviceInfo.serviceCategoryId",
              foreignField: "_id",
              as: "categoryInfo",
            },
          },
          {
            $unwind: {
              path: "$categoryInfo",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $group: {
              _id: "$serviceInfo._id",
              name: { $first: "$serviceInfo.name" },
              value: { $sum: "$invoiceDetails.subtotal" },
              image: { $first: "$serviceInfo.image" },
              description: { $first: "$serviceInfo.description" },
              category: { $first: "$categoryInfo.name" },
              serviceCategoryId: { $first: "$serviceInfo.serviceCategoryId" }, // Sửa tên trường
              quantity: { $sum: "$invoiceDetails.quantity" },
              price: { $first: "$serviceInfo.price" }, // Thêm trường giá
              attribute: { $first: "$serviceInfo.attribute" }, // Thêm trường thuộc tính
            },
          },
          {
            $sort: { value: -1 },
          },
          {
            $limit: 5,
          },
        ];

        const categoriesResults = await Invoice.aggregate(
          serviceCategoriesPipeline
        );
        serviceRevenueData.categories = categoriesResults.map((item) => ({
          name: item._id.categoryName || "Không phân loại",
          categoryId: item._id.categoryId || null, // Giữ tên trường categoryId cho frontend
          value: safeNumberConversion(item.value),
        }));

        const topServicesResults = await Invoice.aggregate(topServicesPipeline);
        serviceRevenueData.topServices = topServicesResults.map((item) => ({
          id: item._id,
          name: item.name || "Không xác định",
          value: safeNumberConversion(item.value),
          image: item.image || null,
          description: item.description || "",
          category: item.category || "Không phân loại",
          categoryId: item.serviceCategoryId || null,
          quantity: item.quantity || 0,
          price: item.price || 0,
          attribute: item.attribute || "",
        }));
      } catch (error) {
        console.error("Error in service revenue pipeline:", error);
        serviceRevenueData = {
          total: 0,
          data: [],
          categories: [],
          topServices: [],
        };
      }

      try {
        const reviewResults = await Comment.find({
          bookingId: {
            $in: await Booking.find({
              courtId: {
                $in: await Court.find({
                  sportCenterId: { $in: sportCenterIds },
                }).distinct("_id"),
              },
            }).distinct("_id"),
          },
          status: "active",
        })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate({
            path: "customerId",
            select: "name avatarImage",
          })
          .populate({
            path: "bookingId",
            populate: {
              path: "courtId",
              select: "name sportCenterId",
              populate: {
                path: "sportCenterId",
                select: "name",
              },
            },
          });

        reviewsData = reviewResults || [];

        if (reviewResults.length > 0) {
          const averageRating =
            reviewResults.reduce(
              (sum, review) => sum + (review.rating || 0),
              0
            ) / reviewResults.length;

          revenueData.rating = averageRating;
          revenueData.reviews = reviewResults.length;
        } else {
          revenueData.rating = 0;
          revenueData.reviews = 0;
        }
      } catch (error) {
        console.error("Error fetching reviews:", error);
        reviewsData = [];
        revenueData.rating = 0;
        revenueData.reviews = 0;
      }

      try {
        if (revenueResults && revenueResults.length > 0) {
          bookingsData = {
            total: revenueResults.reduce(
              (sum, item) => sum + (item.bookingCount || 0),
              0
            ),
            data: revenueResults.map((item) => ({
              name: item._id,
              bookings: item.bookingCount || 0,
            })),
          };
        } else {
          const bookingsCountPipeline = [
            {
              $match: {
                courtId: {
                  $in: await Court.find({
                    sportCenterId: { $in: sportCenterIds },
                  }).distinct("_id"),
                },
                bookingDate: { $gte: start, $lte: end },
                status: { $in: COMPLETED_STATUSES },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$bookingDate" },
                },
                bookings: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ];

          const bookingsResults = await Booking.aggregate(
            bookingsCountPipeline
          );

          bookingsData = {
            total: bookingsResults.reduce(
              (sum, item) => sum + (item.bookings || 0),
              0
            ),
            data: bookingsResults.map((item) => ({
              name: item._id,
              bookings: item.bookings || 0,
            })),
          };
        }
      } catch (error) {
        console.error("Error processing booking data:", error);
        bookingsData = { total: 0, data: [] };
      }

      try {
        const courtUsagePipeline = [
          {
            $match: {
              courtId: {
                $in: await Court.find({
                  sportCenterId: { $in: sportCenterIds },
                }).distinct("_id"),
              },
              bookingDate: { $gte: start, $lte: end },
              status: { $in: COMPLETED_STATUSES },
            },
          },
          {
            $lookup: {
              from: "courts",
              localField: "courtId",
              foreignField: "_id",
              as: "courtInfo",
            },
          },
          {
            $unwind: "$courtInfo",
          },
          {
            $group: {
              _id: "$courtInfo.name",
              value: { $sum: 1 },
            },
          },
          {
            $sort: { value: -1 },
          },
        ];

        const courtUsageResults = await Booking.aggregate(courtUsagePipeline);

        courtUsageData = courtUsageResults.map((item) => ({
          name: item._id || "Không xác định",
          value: item.value || 0,
        }));
      } catch (error) {
        console.error("Error processing court usage data:", error);
        courtUsageData = [];
      }

      try {
        const timeSlotsPipeline = [
          {
            $match: {
              courtId: {
                $in: await Court.find({
                  sportCenterId: { $in: sportCenterIds },
                }).distinct("_id"),
              },
              bookingDate: { $gte: start, $lte: end },
              status: { $in: COMPLETED_STATUSES },
            },
          },
          {
            $group: {
              _id: "$startTime",
              bookings: { $sum: 1 },
            },
          },
          {
            $sort: { _id: 1 },
          },
        ];

        const timeSlotsResults = await Booking.aggregate(timeSlotsPipeline);

        timeSlotsData = timeSlotsResults.map((item) => ({
          time: item._id || "N/A",
          bookings: item.bookings || 0,
        }));
      } catch (error) {
        console.error("Error processing time slots data:", error);
        timeSlotsData = [];
      }

      try {
        const revenueMap = new Map();

        if (revenueData.data && revenueData.data.length > 0) {
          revenueData.data.forEach((item) => {
            revenueMap.set(item.name, {
              name: item.name,
              court: item.revenue || 0,
              service: 0,
              total: item.revenue || 0,
            });
          });
        }

        if (serviceRevenueData.data && serviceRevenueData.data.length > 0) {
          serviceRevenueData.data.forEach((item) => {
            const date = item.name;
            if (revenueMap.has(date)) {
              const entry = revenueMap.get(date);
              entry.service = item.serviceRevenue || 0;
              entry.total += item.serviceRevenue || 0;
              revenueMap.set(date, entry);
            } else {
              revenueMap.set(date, {
                name: date,
                court: 0,
                service: item.serviceRevenue || 0,
                total: item.serviceRevenue || 0,
              });
            }
          });
        }

        combinedRevenueData = Array.from(revenueMap.values()).sort(
          (a, b) => new Date(a.name) - new Date(b.name)
        );
      } catch (error) {
        console.error("Error creating combined revenue data:", error);
        combinedRevenueData = [];
      }

      return {
        revenue: {
          total: safeNumberConversion(revenueData?.total),
          data: revenueData?.data || [],
          trend: 0,
          rating: revenueData?.rating || 0,
          reviews: revenueData?.reviews || 0,
        },
        serviceRevenue: {
          total: safeNumberConversion(serviceRevenueData?.total),
          data: serviceRevenueData?.data || [],
          trend: 0,
          categories: serviceRevenueData?.categories || [],
          topServices: serviceRevenueData?.topServices || [],
        },
        bookings: {
          total: bookingsData?.total || 0,
          trend: 0,
          data: bookingsData?.data || [],
        },
        timeSlots: timeSlotsData || [],
        courtUsage: courtUsageData || [],
        recentReviews: reviewsData || [],
        combinedRevenueData: combinedRevenueData || [],
      };
    } catch (error) {
      console.error("Dashboard data error:", error);
      throw error;
    }
  },
};
