const Booking = require("../models/booking.model");
const SportCenter = require("../models/sportCenter.model");

exports.getCustomerDashboard = async (customerId) => {
  const today = new Date();
  const next7Days = new Date();
  next7Days.setDate(today.getDate() + 7);

  const upcomingBookings = await Booking.find({
    customerId,
    bookingDate: { $gte: today, $lte: next7Days },
    status: { $in: ["confirmed", "paid"] },
  })
    .populate("courtId", "name")
    .populate({
      path: "courtId",
      populate: { path: "sportCenterId", select: "name address" },
    })
    .sort({ bookingDate: 1, startTime: 1 })
    .limit(5);

  const totalBookings = await Booking.countDocuments({ customerId });
  const pendingBookings = await Booking.countDocuments({
    customerId,
    status: "pending",
  });

  return {
    upcomingBookings,
    statistics: {
      totalBookings,
      pendingBookings,
      upcomingCount: upcomingBookings.length,
    },
  };
};

exports.getOwnerDashboard = async (ownerId) => {
  const today = new Date();
  const next7Days = new Date();
  next7Days.setDate(today.getDate() + 7);

  const sportCenters = await SportCenter.find({ ownerId }).select("_id name");
  const sportCenterIds = sportCenters.map((sc) => sc._id);

  const todayBookings = await Booking.find({
    bookingDate: {
      $gte: new Date(today.setHours(0, 0, 0, 0)),
      $lte: new Date(today.setHours(23, 59, 59, 999)),
    },
  })
    .populate({
      path: "courtId",
      match: { sportCenterId: { $in: sportCenterIds } },
      select: "name",
    })
    .populate("customerId", "name phone")
    .sort({ startTime: 1 });

  const validTodayBookings = todayBookings.filter((b) => b.courtId);

  const totalSportCenters = sportCenters.length;
  const totalBookingsNext7Days = await Booking.countDocuments({
    bookingDate: { $gte: today, $lte: next7Days },
  });

  return {
    sportCenters,
    todayBookings: validTodayBookings,
    statistics: {
      totalSportCenters,
      todayBookingsCount: validTodayBookings.length,
      next7DaysBookingsCount: totalBookingsNext7Days,
    },
  };
};
