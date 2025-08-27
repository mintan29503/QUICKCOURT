const express = require("express");
const router = express.Router();
const bookingController = require("../controllers/booking.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.get("/check-availability", bookingController.checkAvailability);

router.get(
  "/my-bookings",
  verifyToken,
  allowRoles("Customer"),
  bookingController.getMyBookings
);

router.get(
  "/my-next-7-days",
  verifyToken,
  allowRoles("Customer"),
  bookingController.getMyNext7DaysBookings
);

router.get(
  "/owner/overview",
  verifyToken,
  allowRoles("Owner"),
  bookingController.getOwnerBookingOverview
);

router.get(
  "/court/:courtId/next-7-days",
  bookingController.getNext7DaysBookingsByCourt
);

router.get(
  "/court/:courtId/available-slots/:date",
  bookingController.getAvailableTimeSlots
);

router.get(
  "/sportcenter/:sportCenterId/next-7-days",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee"),
  bookingController.getNext7DaysBookingsBySportCenter
);

router.post("/", bookingController.createBooking);

router.get(
  "/",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee"),
  bookingController.getAllBookings
);

router.get(
  "/court/:courtId",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee"),
  bookingController.getBookingsByCourtId
);

router.get(
  "/sportcenter/:sportCenterId",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee"),
  bookingController.getBookingsBySportCenter
);

router.get("/:id", verifyToken, bookingController.getBookingById);

router.put(
  "/:id",
  verifyToken,
  allowRoles("Customer", "Owner", "Admin", "Employee"),
  bookingController.updateBooking
);

router.put(
  "/:id/status",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee", "Customer"),
  bookingController.updateBookingStatus
);

router.delete(
  "/:id",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee"),
  bookingController.deleteBooking
);

module.exports = router;
