const bookingService = require("../services/booking.service");
const customerService = require("../services/customer.service");
const notificationService = require("../services/notification.service");

const createNotificationPayload = (booking, type, title, message) => {
  return {
    type,
    title,
    message,
    data: {
      bookingId: booking._id,
      courtId: booking.courtId._id,
      courtName: booking.courtId.name,
      sportCenterId: booking.courtId.sportCenterId._id.toString(),
      customerName: booking.customerName,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
      createdAt: booking.createdAt,
    },
  };
};

exports.createBooking = async (req, res) => {
  try {
    const {
      customerId,
      courtId,
      startTime,
      endTime,
      bookingDate,
      price,
      note,
      status,
      forceBooking,
    } = req.body;

    console.log("Creating booking with data:", {
      customerId,
      courtId,
      startTime,
      endTime,
      bookingDate,
      price,
      note,
      status,
      forceBooking,
    });

    if (!forceBooking) {
      const isAvailable = await bookingService.checkTimeSlotAvailability(
        courtId,
        new Date(bookingDate),
        startTime,
        endTime
      );

      if (!isAvailable) {
        console.error("Booking time slot conflict detected:", {
          courtId,
          bookingDate,
          startTime,
          endTime,
        });

        return res.status(400).json({
          success: false,
          message: "Khung giờ đã được đặt, vui lòng chọn khung giờ khác",
        });
      }
    } else {
      console.log("Force booking enabled - skipping availability check");
    }

    const isWalkInBooking = note && note.toLowerCase().includes("walk-in");
    if (isWalkInBooking) {
      console.log("Creating walk-in booking");
    }

    if (customerId === "684694a0f7a3889835811fa1") {
      await customerService.getOrCreateWalkInCustomer();
    }

    const newBooking = await bookingService.createBooking({
      customerId,
      courtId,
      startTime,
      endTime,
      bookingDate,
      price,
      note: note || "",
      status: status || "pending",
    });

    const io = req.app.get("io");
    if (io && newBooking) {
      try {
        const Court = require("../models/court.model");
        const court = await Court.findById(newBooking.courtId).populate(
          "sportCenterId"
        );

        if (court && court.sportCenterId) {
          const sportCenterId = court.sportCenterId._id.toString();

          console.log(
            `📡 Auto-emitting booking events for sportCenter: ${sportCenterId}`
          );

          io.to(`sportCenter-${sportCenterId}`).emit("booking_notification", {
            type: "booking_created",
            message: `Có booking mới từ ${newBooking.customerName}`,
            booking: newBooking,
            timestamp: new Date().toISOString(),
          });

          io.to(`public-sportCenter-${sportCenterId}`).emit(
            "public_booking_created",
            {
              sportCenterId,
              bookings: [newBooking],
              timestamp: new Date().toISOString(),
            }
          );

          console.log(
            `✅ Booking events emitted successfully for sportCenter: ${sportCenterId}`
          );
        }
      } catch (socketError) {
        console.error("❌ Error emitting socket events:", socketError);
      }
    }

    const connections = req.app.get("connections");

    if (newBooking && newBooking.courtId) {
      const populatedBooking = await bookingService.getBookingById(
        newBooking._id
      );
      await notificationService.sendBookingNotification(
        populatedBooking,
        io,
        connections
      );
    }

    res.status(201).json({
      success: true,
      message: "Đặt sân thành công",
      data: newBooking,
    });
  } catch (error) {
    console.error("Create booking error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Lỗi khi tạo booking",
    });
  }
};

exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await bookingService.getAllBookings();
    res.json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBookingById = async (req, res) => {
  try {
    const booking = await bookingService.getBookingById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyBookings = async (req, res) => {
  try {
    const customerId = req.userId;
    const bookings = await bookingService.getBookingsByCustomerId(customerId);
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBookingsByCourtId = async (req, res) => {
  try {
    const bookings = await bookingService.getBookingsByCourtId(
      req.params.courtId
    );
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBookingsBySportCenter = async (req, res) => {
  try {
    const { sportCenterId } = req.params;

    if (!sportCenterId) {
      return res.status(400).json({
        success: false,
        message: "SportCenter ID là bắt buộc",
      });
    }

    const bookings = await bookingService.getBookingsBySportCenterId(
      sportCenterId
    );

    res.json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    console.error("Get bookings by sport center error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy danh sách booking",
    });
  }
};

exports.updateBooking = async (req, res) => {
  try {
    console.log("Update booking data controller:", req);
    const booking = await bookingService.updateBooking(req.params.id, req.body);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    res.json(booking);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await bookingService.updateBooking(req.params.id, {
      status,
    });
    console.log("Booking status updated:", booking);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const io = req.app.get("io");
    const connections = req.app.get("connections");

    const populatedBooking = await bookingService.getBookingById(booking._id);

    if (status === "cancelled") {
      const notificationPayload = createNotificationPayload(
        populatedBooking,
        "BOOKING_CANCELLED",
        "Đơn đặt sân đã bị hủy",
        `Đơn đặt sân ${populatedBooking.courtId.name} đã bị hủy`
      );

      const sportCenterId =
        populatedBooking.courtId.sportCenterId._id.toString();
      io.to(`sportCenter-${sportCenterId}`).emit(
        "booking_cancelled",
        notificationPayload
      );

      console.log(
        `Cancellation notification sent to sportCenter-${sportCenterId}`
      );
    }

    res.json({
      success: true,
      data: booking,
      message: "Cập nhật trạng thái thành công",
    });
  } catch (error) {
    console.error("Update booking status error:", error);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

exports.deleteBooking = async (req, res) => {
  try {
    const booking = await bookingService.deleteBooking(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    res.json({
      success: true,
      message: "Booking deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.checkAvailability = async (req, res) => {
  try {
    const { courtId, bookingDate, startTime, endTime } = req.query;
    const isAvailable = await bookingService.checkTimeSlotAvailability(
      courtId,
      new Date(bookingDate),
      startTime,
      endTime
    );
    res.json({ available: isAvailable });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getNext7DaysBookingsByCourt = async (req, res) => {
  try {
    const bookings = await bookingService.getNext7DaysBookingsByCourt(
      req.params.courtId
    );
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getNext7DaysBookingsBySportCenter = async (req, res) => {
  try {
    const bookings = await bookingService.getNext7DaysBookingsBySportCenter(
      req.params.sportCenterId
    );
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAvailableTimeSlots = async (req, res) => {
  try {
    const { courtId, date } = req.params;
    const availableSlots = await bookingService.getAvailableTimeSlotsForDate(
      courtId,
      date
    );
    res.json(availableSlots);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyNext7DaysBookings = async (req, res) => {
  try {
    const customerId = req.userId;
    const bookings = await bookingService.getNext7DaysBookingsByCustomer(
      customerId
    );
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getOwnerBookingOverview = async (req, res) => {
  try {
    const ownerId = req.userId;

    const SportCenter = require("../models/sportCenter.model");
    const sportCenters = await SportCenter.find({ ownerId }).select("_id name");

    const overview = [];

    for (const center of sportCenters) {
      const bookings = await bookingService.getNext7DaysBookingsBySportCenter(
        center._id
      );
      overview.push({
        sportCenter: center,
        bookings,
        totalBookings: bookings.length,
      });
    }

    res.json(overview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
