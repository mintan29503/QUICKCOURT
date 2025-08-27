const TimeSlotPolicy = require("../models/timeSlotPolicy.model");

exports.createTimeSlotPolicy = async (data) => {
  const policy = new TimeSlotPolicy(data);
  return await policy.save();
};

exports.getAllTimeSlotPolicies = async (filters = {}) => {
  const query = { isActive: true, ...filters };
  return TimeSlotPolicy.find(query)
    .populate("courtId", "name defaultPrice")
    .populate({
      path: "courtId",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    })
    .sort({ courtId: 1, validFrom: -1, startTime: 1 });
};

exports.getTimeSlotPolicyById = async (id) =>
  TimeSlotPolicy.findById(id)
    .populate("courtId", "name defaultPrice")
    .populate({
      path: "courtId",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    });

exports.getTimeSlotPoliciesByCourtId = async (courtId, options = {}) => {
  const query = { courtId, isActive: true };

  if (options.ruleType) {
    query.ruleType = options.ruleType;
  }

  if (options.dateFrom || options.dateTo) {
    query.$or = [];

    if (options.dateFrom && options.dateTo) {
      query.$or.push({
        date: { $gte: options.dateFrom, $lte: options.dateTo },
      });

      query.$or.push({
        $and: [
          { $or: [{ date: { $exists: false } }, { date: null }] },
          { validFrom: { $lte: new Date(options.dateTo) } },
          {
            $or: [
              { validTo: { $exists: false } },
              { validTo: null },
              { validTo: { $gte: new Date(options.dateFrom) } },
            ],
          },
        ],
      });
    }
  }

  return TimeSlotPolicy.find(query).sort({
    date: 1,
    dayOfWeek: 1,
    startTime: 1,
  });
};

exports.updateTimeSlotPolicy = async (id, data) =>
  TimeSlotPolicy.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });

exports.deleteTimeSlotPolicy = async (id) =>
  TimeSlotPolicy.findByIdAndDelete(id);

exports.deactivateTimeSlotPolicy = async (id) =>
  TimeSlotPolicy.findByIdAndUpdate(id, { isActive: false }, { new: true });

exports.bulkCreateTimeSlotPolicies = async (courtId, policies) => {
  const policiesWithCourtId = policies.map((policy) => ({
    ...policy,
    courtId,
  }));

  return TimeSlotPolicy.insertMany(policiesWithCourtId);
};

exports.getCourtAvailabilityAndPrice = async (courtId, date, time) => {
  const Court = require("../models/court.model");
  const court = await Court.findById(courtId);
  if (!court) return null;

  const dayOfWeek = new Date(date).getDay();
  const policies = await TimeSlotPolicy.getApplicablePolicies(
    courtId,
    date,
    dayOfWeek,
    time
  );

  let finalPrice = court.defaultPrice;
  let isAvailable = true;
  let busyReason = null;

  for (const policy of policies) {
    switch (policy.ruleType) {
      case "SPECIAL_DATE_PRICE":
      case "FIXED_WEEKLY_PRICE":
        finalPrice = policy.price;
        break;

      case "SPECIAL_DATE_BUSY":
      case "WEEKLY_BUSY_SLOT":
        isAvailable = false;
        busyReason = policy.reason || `Court is ${policy.status.toLowerCase()}`;
        break;
    }

    if (policy.date === date) break;
  }

  return {
    price: finalPrice,
    isAvailable,
    busyReason,
    applicablePolicies: policies,
  };
};

exports.getDayPricing = async (courtId, date) => {
  const Court = require("../models/court.model");
  const court = await Court.findById(courtId);
  if (!court) return null;

  const dayOfWeek = new Date(date).getDay();
  const timeSlots = [];

  for (let hour = 6; hour < 22; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const time = `${hour.toString().padStart(2, "0")}:${minute
        .toString()
        .padStart(2, "0")}`;
      const slotInfo = await this.getCourtAvailabilityAndPrice(
        courtId,
        date,
        time
      );

      timeSlots.push({
        time,
        ...slotInfo,
      });
    }
  }

  return {
    court,
    date,
    dayOfWeek,
    timeSlots,
  };
};

exports.getPoliciesByDateRange = async (courtId, startDate, endDate) => {
  return this.getTimeSlotPoliciesByCourtId(courtId, {
    dateFrom: startDate,
    dateTo: endDate,
  });
};

exports.getPoliciesByRuleType = async (courtId, ruleType) => {
  return this.getTimeSlotPoliciesByCourtId(courtId, { ruleType });
};
