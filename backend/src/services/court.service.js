const Court = require("../models/court.model");
const timeSlotPolicyService = require("./timeSlotPolicy.service");
const Booking = require("../models/booking.model");
const TimeSlotPolicy = require("../models/timeSlotPolicy.model");

exports.createCourt = async (data) => {
  try {
    const { timeSlotPolicies, ...courtData } = data;

    // Tạo court trước
    const court = await Court.create(courtData);

    if (timeSlotPolicies && timeSlotPolicies.length > 0) {
      console.log("Creating timeSlotPolicies:", timeSlotPolicies);
      await timeSlotPolicyService.bulkCreateTimeSlotPolicies(
        court._id,
        timeSlotPolicies
      );
    }

    return court;
  } catch (error) {
    console.error("Court creation error:", error);
    throw error;
  }
};

exports.getAllCourts = async () =>
  Court.find()
    .populate("sportCenterId", "name address")
    .populate("courtTypeId", "name");

exports.getCourtById = async (id) =>
  Court.findById(id)
    .populate("sportCenterId", "name address")
    .populate("courtTypeId", "name");

exports.getCourtsBySportCenterId = async (sportCenterId) =>
  Court.find({ sportCenterId })
    .populate("sportCenterId", "name address")
    .populate("courtTypeId", "name imageIcon");

exports.getCourtsBycourtTypeId = async (courtTypeId) =>
  Court.find({ courtTypeId })
    .populate("sportCenterId", "name address")
    .populate("courtTypeId", "name");

exports.updateCourt = async (id, data) => {
  try {
    const { timeSlotPolicies, ...courtData } = data;

    const court = await Court.findByIdAndUpdate(id, courtData, { new: true })
      .populate("sportCenterId", "name address")
      .populate("courtTypeId", "name");

    if (timeSlotPolicies && timeSlotPolicies.length > 0) {
      await TimeSlotPolicy.deleteMany({ courtId: id });

      console.log("Updating timeSlotPolicies:", timeSlotPolicies);
      await timeSlotPolicyService.bulkCreateTimeSlotPolicies(
        id,
        timeSlotPolicies
      );
    }

    return court;
  } catch (error) {
    console.error("Court update error:", error);
    throw error;
  }
};

exports.deleteCourt = async (id) => {
  try {
    await TimeSlotPolicy.deleteMany({ courtId: id });

    return await Court.findByIdAndDelete(id);
  } catch (error) {
    throw error;
  }
};

exports.searchCourts = async (searchQuery) => {
  const query = {};
  if (searchQuery.name) {
    query.name = { $regex: searchQuery.name, $options: "i" };
  }
  if (searchQuery.sportCenterId) {
    query.sportCenterId = searchQuery.sportCenterId;
  }
  if (searchQuery.courtTypeId) {
    query.courtTypeId = searchQuery.courtTypeId;
  }
  if (searchQuery.minPrice && searchQuery.maxPrice) {
    query.defaultPrice = {
      $gte: searchQuery.minPrice,
      $lte: searchQuery.maxPrice,
    };
  }
  return Court.find(query)
    .populate("sportCenterId", "name address")
    .populate("courtTypeId", "name");
};

exports.getCourtOverviewData = async (sportCenterId, date) => {
  try {
    const targetDate = new Date(date);
    const dayOfWeek = targetDate.getDay();
    const dateString = date.split("T")[0];

    console.log("=== DEBUG COURT OVERVIEW ===");
    console.log("Target date:", targetDate);
    console.log("Day of week:", dayOfWeek);
    console.log("Date string:", dateString);

    const courts = await Court.find({ sportCenterId })
      .populate("courtTypeId", "name")
      .sort({ name: 1 });

    console.log("Found courts:", courts.length);

    const bookings = await Booking.find({
      courtId: { $in: courts.map((c) => c._id) },
      bookingDate: targetDate,
      status: { $in: ["pending", "confirmed", "paid", "commented"] },
    }).populate("customerId", "name phone avatarImage");

    console.log("Found bookings:", bookings.length);

    const policies = await TimeSlotPolicy.find({
      courtId: { $in: courts.map((c) => c._id) },
      isActive: true,
      $and: [
        { validFrom: { $lte: targetDate } },
        {
          $or: [
            { validTo: { $exists: false } },
            { validTo: null },
            { validTo: { $gte: targetDate } },
          ],
        },
        {
          $or: [
            {
              date: dateString,
              ruleType: { $in: ["SPECIAL_DATE_PRICE", "SPECIAL_DATE_BUSY"] },
            },
            {
              dayOfWeek: { $in: [dayOfWeek] },
              ruleType: { $in: ["FIXED_WEEKLY_PRICE", "WEEKLY_BUSY_SLOT"] },
              $or: [{ date: { $exists: false } }, { date: null }],
            },
          ],
        },
      ],
    });

    console.log("Found policies:", policies.length);
    console.log(
      "Policies details:",
      policies.map((p) => ({
        id: p._id,
        courtId: p.courtId,
        ruleType: p.ruleType,
        dayOfWeek: p.dayOfWeek,
        date: p.date,
        startTime: p.startTime,
        endTime: p.endTime,
        price: p.price,
        status: p.status,
      }))
    );

    console.log("=== END DEBUG ===");

    return {
      courts,
      bookings,
      policies,
      date: targetDate,
    };
  } catch (error) {
    console.error("Error in getCourtOverviewData:", error);
    throw new Error(`Error getting court overview data: ${error.message}`);
  }
};

exports.getCourtOverview = async (sportCenterId, date) => {
  try {
    if (!sportCenterId) {
      throw new Error("SportCenter ID là bắt buộc");
    }

    if (!date) {
      throw new Error("Date là bắt buộc");
    }

    const targetDate = new Date(date);
    const dayOfWeek = targetDate.getDay();
    const dateString = targetDate.toISOString().split("T")[0];

    const courts = await Court.find({ sportCenterId })
      .populate("courtTypeId", "name imageIcon")
      .sort({ name: 1 });

    if (courts.length === 0) {
      return {
        courts: [],
        bookings: [],
        policies: [],
        date: targetDate,
        dayOfWeek,
      };
    }

    const courtIds = courts.map((c) => c._id);

    const bookings = await Booking.find({
      courtId: { $in: courtIds },
      bookingDate: {
        $gte: new Date(targetDate.setHours(0, 0, 0, 0)),
        $lte: new Date(targetDate.setHours(23, 59, 59, 999)),
      },
      status: {
        $in: ["pending", "confirmed", "paid", "completed", "commented"],
      },
    }).populate("customerId", "name phone avatarImage");

    const policies = await TimeSlotPolicy.find({
      courtId: { $in: courtIds },
      isActive: true,
      validFrom: { $lte: targetDate },
      $or: [
        { validTo: { $exists: false } },
        { validTo: null },
        { validTo: { $gte: targetDate } },
      ],
      $or: [
        {
          ruleType: { $in: ["SPECIAL_DATE_PRICE", "SPECIAL_DATE_BUSY"] },
          date: dateString,
        },
        {
          ruleType: { $in: ["FIXED_WEEKLY_PRICE", "WEEKLY_BUSY_SLOT"] },
          dayOfWeek: { $in: [dayOfWeek] },
          $or: [{ date: { $exists: false } }, { date: null }, { date: "" }],
        },
      ],
    });

    const courtsWithPolicies = courts.map((court) => {
      const courtPolicies = policies.filter(
        (policy) => policy.courtId.toString() === court._id.toString()
      );

      return {
        ...court.toObject(),
        timeSlotPolicy: courtPolicies,
      };
    });

    return {
      courts: courtsWithPolicies,
      bookings,
      policies,
      date: targetDate,
      dayOfWeek,
    };
  } catch (error) {
    console.error("Error in getCourtOverview:", error);
    throw error;
  }
};
