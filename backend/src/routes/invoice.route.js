const express = require("express");
const router = express.Router();
const invoiceController = require("../controllers/invoice.controller");
const { verifyToken, allowRoles } = require("../middlewares/auth.middleware");

router.post(
  "/",
  verifyToken,
  allowRoles("Employee", "Admin"),
  invoiceController.createInvoice
);
router.get(
  "/my-invoices",
  verifyToken,
  allowRoles("Employee"),
  invoiceController.getMyInvoices
);
router.put(
  "/:id/checkin",
  verifyToken,
  allowRoles("Employee", "Admin"),
  invoiceController.checkIn
);
router.put(
  "/:id/checkout",
  verifyToken,
  allowRoles("Employee", "Admin"),
  invoiceController.checkOut
);

router.get(
  "/customer/my-invoices",
  verifyToken,
  allowRoles("Customer"),
  invoiceController.getCustomerInvoices
);

router.get(
  "/sportcenter/:sportCenterId",
  verifyToken,
  allowRoles("Owner", "Admin", "Employee"),
  invoiceController.getInvoicesBySportCenter
);

router.get(
  "/",
  verifyToken,
  allowRoles("Owner", "Admin"),
  invoiceController.getAllInvoices
);
router.get(
  "/stats",
  verifyToken,
  allowRoles("Owner", "Admin"),
  invoiceController.getInvoiceStats
);

router.get("/:id", verifyToken, invoiceController.getInvoiceById);
router.get(
  "/booking/:bookingId",
  verifyToken,
  invoiceController.getInvoicesByBooking
);
router.put(
  "/:id",
  verifyToken,
  allowRoles("Employee", "Owner", "Admin"),
  invoiceController.updateInvoice
);
router.put(
  "/:id/status",
  verifyToken,
  allowRoles("Employee", "Owner", "Admin"),
  invoiceController.updateInvoiceStatus
);

router.delete(
  "/:id",
  verifyToken,
  allowRoles("Admin"),
  invoiceController.deleteInvoice
);

router.post(
  "/:id/services",
  verifyToken,
  allowRoles("Employee", "Admin"),
  invoiceController.addServiceToInvoice
);
router.delete(
  "/:id/services/:detailId",
  verifyToken,
  allowRoles("Employee", "Admin"),
  invoiceController.removeServiceFromInvoice
);
router.put(
  "/:id/services/:detailId",
  verifyToken,
  allowRoles("Employee", "Admin"),
  invoiceController.updateServiceInInvoice
);
router.post(
  "/service",
  verifyToken,
  allowRoles("Employee", "Admin"),
  invoiceController.createServiceInvoice
);

module.exports = router;
