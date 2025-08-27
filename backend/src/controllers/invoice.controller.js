const invoiceService = require("../services/invoice.service");
const bookingService = require("../services/booking.service");
exports.createInvoice = async (req, res) => {
  try {
    if (!req.body.totalAmount) {
      return res.status(400).json({ message: "totalAmount is required" });
    }

    const invoice = await invoiceService.createInvoice(req.body);

    if (invoice.bookingId) {
      await bookingService.updateBooking(invoice.bookingId, { status: "paid" });
    }
    res.status(201).json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.getAllInvoices = async (req, res) => {
  try {
    const invoices = await invoiceService.getAllInvoices();
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getInvoiceById = async (req, res) => {
  try {
    const invoice = await invoiceService.getInvoiceById(req.params.id);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyInvoices = async (req, res) => {
  try {
    const employeeId = req.userId;
    const invoices = await invoiceService.getInvoicesByEmployeeId(employeeId);
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getInvoicesByBooking = async (req, res) => {
  try {
    const invoices = await invoiceService.getInvoicesByBookingId(
      req.params.bookingId
    );
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCustomerInvoices = async (req, res) => {
  try {
    const customerId = req.userId;
    const invoices = await invoiceService.getInvoicesByCustomerId(customerId);
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateInvoice = async (req, res) => {
  try {
    const invoice = await invoiceService.updateInvoice(req.params.id, req.body);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.updateInvoiceStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const invoice = await invoiceService.updateInvoice(req.params.id, {
      status,
    });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.checkIn = async (req, res) => {
  try {
    const checkInTime = new Date();
    const invoice = await invoiceService.updateInvoice(req.params.id, {
      checkInTime,
    });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.checkOut = async (req, res) => {
  try {
    const checkOutTime = new Date();
    const invoice = await invoiceService.updateInvoice(req.params.id, {
      checkOutTime,
    });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.deleteInvoice = async (req, res) => {
  try {
    const invoice = await invoiceService.deleteInvoice(req.params.id);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json({ message: "Invoice deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getInvoiceStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const stats = await invoiceService.getInvoiceStatsByDateRange(
      startDate,
      endDate
    );
    res.json(
      stats[0] || { totalRevenue: 0, totalInvoices: 0, averageAmount: 0 }
    );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addServiceToInvoice = async (req, res) => {
  try {
    const invoice = await invoiceService.addServiceToInvoice(
      req.params.id,
      req.body
    );
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.removeServiceFromInvoice = async (req, res) => {
  try {
    const invoice = await invoiceService.removeServiceFromInvoice(
      req.params.id,
      req.params.detailId
    );
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.updateServiceInInvoice = async (req, res) => {
  try {
    const { quantity } = req.body;
    const invoice = await invoiceService.updateServiceInInvoice(
      req.params.id,
      req.params.detailId,
      quantity
    );
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.createServiceInvoice = async (req, res) => {
  try {
    const {
      customerInfo,
      services,
      sportCenterId,
      note,
      paymentMethod = "cash",
    } = req.body;

    if (!services || services.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Phải có ít nhất một dịch vụ",
      });
    }

    const serviceInvoiceData = {
      customerInfo,
      services,
      sportCenterId,
      note,
      paymentMethod,
      employeeId: req.userId,
    };

    const serviceInvoice = await invoiceService.createServiceInvoice(
      serviceInvoiceData
    );

    res.status(201).json({
      success: true,
      message: "Tạo hóa đơn dịch vụ thành công",
      data: serviceInvoice,
    });
  } catch (error) {
    console.error("Create service invoice error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Không thể tạo hóa đơn dịch vụ",
    });
  }
};

exports.getInvoicesBySportCenter = async (req, res) => {
  try {
    const { sportCenterId } = req.params;

    const invoices = await invoiceService.getInvoicesBySportCenter(
      sportCenterId
    );

    res.status(200).json({
      success: true,
      message: "Lấy danh sách hóa đơn theo trung tâm thể thao thành công",
      data: invoices,
    });
  } catch (error) {
    console.error("Get invoices by sport center error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi server khi lấy danh sách hóa đơn",
    });
  }
};
