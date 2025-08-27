const sendBookingNotification = async (booking, io, connections) => {
  try {
    if (!booking || !booking.courtId || !booking.courtId.sportCenterId) {
      console.log("Invalid booking data for notification", booking);
      return false;
    }

    const sportCenterId =
      typeof booking.courtId.sportCenterId === "object"
        ? booking.courtId.sportCenterId._id.toString()
        : booking.courtId.sportCenterId.toString();

    console.log(
      `Sending booking notification to sportCenter: ${sportCenterId}`
    );

    // Tạo payload thông báo
    const notificationPayload = {
      type: "NEW_BOOKING",
      title: "Đặt sân mới",
      message: `Có đơn đặt sân mới cho ${booking.courtId.name}`,
      data: {
        bookingId: booking._id,
        courtId: booking.courtId._id,
        courtName: booking.courtId.name,
        sportCenterId: sportCenterId,
        customerName: booking.customerName,
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
        status: booking.status,
        createdAt: booking.createdAt,
      },
    };

    io.to(`sportCenter-${sportCenterId}`).emit(
      "booking_notification",
      notificationPayload
    );

    console.log(`Notification sent to sportCenter-${sportCenterId}`);
    return true;
  } catch (error) {
    console.error("Error sending booking notification:", error);
    return false;
  }
};

module.exports = {
  sendBookingNotification,
};
