const Booking = require("../models/booking.model");
const Customer = require("../models/customer.model");
const recommendationService = require("./recommendation.service");

exports.createBooking = async (data) => {
  try {
    const booking = await Booking.create(data);
    return booking;
  } catch (error) {
    throw error;
  }
};

exports.getAllBookings = async () =>
  Booking.find()
    .populate("customerId", "name email phone")
    .populate("courtId", "name defaultPrice")
    .populate({
      path: "courtId",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    })
    .sort({ createdAt: -1 });

exports.getBookingById = async (id) =>
  Booking.findById(id)
    .populate("customerId", "name email phone")
    .populate("courtId", "name defaultPrice")
    .populate({
      path: "courtId",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    });

exports.getBookingsByCustomerId = async (customerId) =>
  Booking.find({ customerId })
    .populate("customerId", "name email phone")
    .populate("courtId", "name defaultPrice")
    .populate({
      path: "courtId",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    })
    .sort({ createdAt: -1 });

exports.getBookingsByCourtId = async (courtId) =>
  Booking.find({ courtId })
    .populate("customerId", "name email phone")
    .populate("courtId", "name defaultPrice")
    .sort({ createdAt: -1 });

exports.getBookingsBySportCenterId = async (sportCenterId) => {
  const bookings = await Booking.find()
    .populate("customerId", "name email phone avatarImage")
    .populate({
      path: "courtId",
      match: { sportCenterId: sportCenterId },
      select: "name defaultPrice",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    })
    .sort({ createdAt: -1 });

  return bookings.filter((booking) => booking.courtId);
};

exports.updateBooking = async (id, data) => {
  console.log("Update booking data:", data);

  const currentBooking = await Booking.findById(id);
  if (!currentBooking) {
    throw new Error("Booking not found");
  }

  const updatedBooking = await Booking.findByIdAndUpdate(id, data, {
    new: true,
  })
    .populate("customerId", "name email phone trustPoint")
    .populate("courtId", "name defaultPrice")
    .populate({
      path: "courtId",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    });

  if (data.status === "no-show") {
    if (currentBooking.customerId) {
      const customer = await Customer.findById(currentBooking.customerId);
      if (customer && customer.trustPoint > 0) {
        const newTrustPoint = Math.max(0, customer.trustPoint - 2);
        await Customer.findByIdAndUpdate(customer._id, {
          trustPoint: newTrustPoint,
        });
        console.log(
          `Customer ${customer._id} trustPoint updated: ${customer.trustPoint} -> ${newTrustPoint} (no-show)`
        );
      }
    }
  } else if (
    data.status === "completed" ||
    data.status === "paid" ||
    data.status === "commented"
  ) {
    if (currentBooking.customerId) {
      const customer = await Customer.findById(currentBooking.customerId);
      if (customer && customer.trustPoint < 100) {
        const newTrustPoint = Math.min(100, customer.trustPoint + 1);
        await Customer.findByIdAndUpdate(customer._id, {
          trustPoint: newTrustPoint,
        });
        console.log(
          `Customer ${customer._id} trustPoint updated: ${customer.trustPoint} -> ${newTrustPoint} (${data.status})`
        );
      }

      if (data.status === "completed" || data.status === "paid") {
        if (currentBooking.status !== data.status) {
          console.log(
            `Triggering model training for customer ${customer._id} - booking status changed to ${data.status}`
          );
          recommendationService
            .triggerRecommendationUpdate()
            .catch((err) =>
              console.error(
                "Error triggering recommendation update after comment creation:",
                err
              )
            );
        }
      }
    }
  }

  return updatedBooking;
};

exports.deleteBooking = async (id) => Booking.findByIdAndDelete(id);

exports.checkTimeSlotAvailability = async (
  courtId,
  bookingDate,
  startTime,
  endTime,
  excludeBookingId = null
) => {
  console.log("=== CHECKING TIME SLOT AVAILABILITY ===");
  console.log("Parameters:", {
    courtId,
    bookingDate,
    startTime,
    endTime,
    excludeBookingId,
  });

  const timeToMinutes = (timeString) => {
    const [hours, minutes] = timeString.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const startTimeMinutes = timeToMinutes(startTime);
  const endTimeMinutes = timeToMinutes(endTime);

  let bookingDateObj;
  try {
    if (!(bookingDate instanceof Date)) {
      bookingDateObj = new Date(bookingDate);
    } else {
      bookingDateObj = bookingDate;
    }

    if (isNaN(bookingDateObj.getTime())) {
      throw new Error("Invalid date format");
    }
  } catch (error) {
    console.error("Error parsing bookingDate:", error);
    throw new Error("Invalid booking date format");
  }

  const startDate = new Date(bookingDateObj);
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 1);

  console.log("Normalized date range:", {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  });
  console.log("Time range in minutes:", {
    startTimeMinutes,
    endTimeMinutes,
  });

  const bookingsOnSameDay = await Booking.find({
    courtId: courtId,
    status: { $in: ["pending", "confirmed", "paid"] },
  });

  const sameDay = bookingsOnSameDay.filter((booking) => {
    const bookingDate = new Date(booking.bookingDate);
    return (
      bookingDate.getFullYear() === startDate.getFullYear() &&
      bookingDate.getMonth() === startDate.getMonth() &&
      bookingDate.getDate() === startDate.getDate()
    );
  });

  console.log(
    `Found ${sameDay.length} bookings on the same day before filtering`
  );

  let filteredBookings = sameDay;
  if (excludeBookingId) {
    filteredBookings = sameDay.filter(
      (booking) => booking._id.toString() !== excludeBookingId.toString()
    );
    console.log(
      `After excluding booking ${excludeBookingId}, ${filteredBookings.length} bookings remain`
    );
  }

  const conflictBookings = [];

  for (const booking of filteredBookings) {
    const bookingStartMinutes = timeToMinutes(booking.startTime);
    const bookingEndMinutes = timeToMinutes(booking.endTime);

    console.log(`Checking booking: ${booking._id}`);
    console.log(`  Status: ${booking.status}`);
    console.log(`  Time: ${booking.startTime} - ${booking.endTime}`);
    console.log(`  Minutes: ${bookingStartMinutes} - ${bookingEndMinutes}`);
    console.log(`  Date: ${booking.bookingDate}`);

    const isOverlap =
      bookingStartMinutes < endTimeMinutes &&
      bookingEndMinutes > startTimeMinutes;

    console.log(
      `  Overlap check: ${bookingStartMinutes} < ${endTimeMinutes} && ${bookingEndMinutes} > ${startTimeMinutes}`
    );
    console.log(`  Overlap result: ${isOverlap}`);

    if (isOverlap) {
      conflictBookings.push(booking);
    }
  }

  console.log("Conflict bookings found:", conflictBookings.length);

  if (conflictBookings.length > 0) {
    console.log("Conflict booking details:");
    conflictBookings.forEach((booking, index) => {
      console.log(`Conflict #${index + 1}:`, {
        id: booking._id,
        startTime: booking.startTime,
        endTime: booking.endTime,
        status: booking.status,
        date: booking.bookingDate,
      });
    });
  }

  const isAvailable = conflictBookings.length === 0;
  console.log("Time slot is available:", isAvailable);
  console.log("=== END CHECKING TIME SLOT AVAILABILITY ===");

  return isAvailable;
};

exports.getNext7DaysBookingsByCourt = async (courtId) => {
  const today = new Date();
  const next7Days = new Date();
  next7Days.setDate(today.getDate() + 7);

  return Booking.find({
    courtId,
    bookingDate: {
      $gte: today,
      $lte: next7Days,
    },
    status: { $in: ["pending", "confirmed", "paid"] },
  })
    .populate("customerId", "name phone")
    .sort({ bookingDate: 1, startTime: 1 });
};

exports.getNext7DaysBookingsBySportCenter = async (sportCenterId) => {
  const today = new Date();
  const next7Days = new Date();
  next7Days.setDate(today.getDate() + 7);

  const bookings = await Booking.find({
    bookingDate: {
      $gte: today,
      $lte: next7Days,
    },
    status: { $in: ["pending", "confirmed", "paid"] },
  })
    .populate("customerId", "name phone")
    .populate({
      path: "courtId",
      match: { sportCenterId },
      select: "name",
    })
    .sort({ bookingDate: 1, startTime: 1 });

  return bookings.filter((booking) => booking.courtId);
};

exports.getAvailableTimeSlotsForDate = async (courtId, date) => {
  const bookingDate = new Date(date);

  const existingBookings = await Booking.find({
    courtId,
    bookingDate,
    status: { $in: ["pending", "confirmed", "paid"] },
  }).select("startTime endTime");

  const Court = require("../models/court.model");
  const court = await Court.findById(courtId).select("operatingHour");

  if (!court || !court.operatingHour) {
    return [];
  }

  const dayOfWeek = bookingDate.getDay();
  const operatingHour = court.operatingHour.find(
    (oh) => oh.dayOfWeek === dayOfWeek
  );

  if (!operatingHour) {
    return [];
  }

  const allTimeSlots = [];
  let currentTime = operatingHour.open;
  const endTime = operatingHour.close;

  while (currentTime < endTime) {
    const nextSlot = add30Minutes(currentTime);
    allTimeSlots.push({
      startTime: currentTime,
      endTime: nextSlot,
    });
    currentTime = nextSlot;
  }

  const availableSlots = allTimeSlots.filter((slot) => {
    return !existingBookings.some(
      (booking) =>
        slot.startTime < booking.endTime && slot.endTime > booking.startTime
    );
  });

  return availableSlots;
};

function add30Minutes(timeString) {
  const [hours, minutes] = timeString.split(":").map(Number);
  let newMinutes = minutes + 30;
  let newHours = hours;

  if (newMinutes >= 60) {
    newMinutes = newMinutes - 60;
    newHours = hours + 1;
  }

  return `${newHours.toString().padStart(2, "0")}:${newMinutes
    .toString()
    .padStart(2, "0")}`;
}

exports.getNext7DaysBookingsByCustomer = async (customerId) => {
  const today = new Date();
  const next7Days = new Date();
  next7Days.setDate(today.getDate() + 7);

  return Booking.find({
    customerId,
    bookingDate: {
      $gte: today,
      $lte: next7Days,
    },
    status: { $in: ["pending", "confirmed", "paid"] },
  })
    .populate("courtId", "name")
    .populate({
      path: "courtId",
      populate: {
        path: "sportCenterId",
        select: "name address",
      },
    })
    .sort({ bookingDate: 1, startTime: 1 });
};

exports.validateBookingTimeSlot = (startTime, endTime) => {
  const timeToMinutes = (timeString) => {
    const [hours, minutes] = timeString.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  const duration = endMinutes - startMinutes;

  if (startMinutes % 30 !== 0) {
    throw new Error(
      "Start time must be on 30-minute intervals (e.g., 08:00, 08:30, 09:00)"
    );
  }

  if (endMinutes % 30 !== 0) {
    throw new Error(
      "End time must be on 30-minute intervals (e.g., 08:30, 09:00, 09:30)"
    );
  }

  if (duration < 30) {
    throw new Error("Minimum booking duration is 30 minutes");
  }

  if (duration % 30 !== 0) {
    throw new Error("Booking duration must be in 30-minute increments");
  }

  return true;
};
