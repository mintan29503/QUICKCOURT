const Invoice = require("../models/invoice.model");
const serviceService = require("./service.service");

exports.createInvoice = async (data) => {
  let invoiceDetails = [];
  let serviceAmount = 0;

  if (data.services && data.services.length > 0) {
    for (const service of data.services) {
      const serviceDoc = await serviceService.getServiceById(service._id);
      if (!serviceDoc) {
        throw new Error(`Service with ID ${service._id} not found`);
      }
      if (serviceDoc.quantity < service.quantity) {
        throw new Error(
          `Insufficient quantity for service ${serviceDoc.name}. Available: ${serviceDoc.quantity}, Requested: ${service.quantity}`
        );
      }

      const subtotal = serviceDoc.price * service.quantity;
      serviceAmount += subtotal;

      invoiceDetails.push({
        serviceId: service._id,
        quantity: service.quantity,
        unitPrice: serviceDoc.price,
        subtotal: subtotal,
      });

      await serviceService.decreaseServiceQuantity(
        service._id,
        service.quantity
      );
    }
  }

  if (data.invoiceDetails && data.invoiceDetails.length > 0) {
    for (const detail of data.invoiceDetails) {
      const service = await serviceService.getServiceById(detail.serviceId);
      if (!service) {
        throw new Error(`Service with ID ${detail.serviceId} not found`);
      }
      if (service.quantity < detail.quantity) {
        throw new Error(
          `Insufficient quantity for service ${service.name}. Available: ${service.quantity}, Requested: ${detail.quantity}`
        );
      }
    }

    for (const detail of data.invoiceDetails) {
      await serviceService.decreaseServiceQuantity(
        detail.serviceId,
        detail.quantity
      );
    }

    invoiceDetails = data.invoiceDetails;
    serviceAmount = invoiceDetails.reduce(
      (sum, detail) => sum + detail.subtotal,
      0
    );
  }

  const bookingAmount =
    data.type === "booking" ? data.totalAmount - serviceAmount : 0;
  const walkInAmount =
    data.type === "walk-in" ? data.totalAmount - serviceAmount : 0;

  let customerNote = data.note || "";

  if (data.bookingId && data.customerId === "684694a0f7a3889835811fa1") {
    const Booking = require("../models/booking.model");
    const booking = await Booking.findById(data.bookingId);
    if (booking && booking.note) {
      customerNote = booking.note;
    }
  }

  if (
    data.customerId !== "684694a0f7a3889835811fa1" &&
    data.customerInfo &&
    (data.customerInfo.name || data.customerInfo.phone)
  ) {
    const notePrefix = `Khách hàng: ${data.customerInfo.name || "N/A"}, SĐT: ${
      data.customerInfo.phone || "N/A"
    }`;
    customerNote = customerNote
      ? `${notePrefix}. Ghi chú: ${customerNote}`
      : notePrefix;
  }

  const invoiceData = {
    bookingId: data.bookingId || null,
    customerId: data.customerId || null,
    employeeId: data.employeeId,
    type: data.type || "booking",
    totalAmount: bookingAmount + walkInAmount,
    serviceAmount: serviceAmount,
    finalAmount: data.totalAmount,
    paymentMethod: data.paymentMethod || "cash",
    status: "paid",
    note: customerNote,
    invoiceDetails: invoiceDetails,
    courtId: data.courtId || null,
    startTime: data.startTime || null,
    endTime: data.endTime || null,
    checkInTime: data.checkInTime || null,
    checkOutTime: data.checkOutTime || null,
    sportCenterId: data.sportCenterId,
  };

  const invoice = new Invoice(invoiceData);
  return await invoice.save();
};

exports.getAllInvoices = async () =>
  Invoice.find()
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image")
    .sort({ createdAt: -1 });

exports.getInvoiceById = async (id) =>
  Invoice.findById(id)
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image");

exports.getInvoicesByEmployeeId = async (employeeId) =>
  Invoice.find({ employeeId })
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image")
    .sort({ createdAt: -1 });

exports.updateInvoice = async (id, data) =>
  Invoice.findByIdAndUpdate(id, data, { new: true })
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image");

exports.deleteInvoice = async (id) => Invoice.findByIdAndDelete(id);

exports.addServiceToInvoice = async (invoiceId, serviceData) => {
  const { serviceId, quantity } = serviceData;

  const service = await serviceService.getServiceById(serviceId);
  if (!service) throw new Error("Service not found");

  if (service.quantity < quantity) {
    throw new Error("Insufficient service quantity");
  }

  const subtotal = service.price * quantity;
  const invoiceDetail = {
    serviceId,
    quantity,
    unitPrice: service.price,
    subtotal,
  };

  await serviceService.decreaseServiceQuantity(serviceId, quantity);

  const invoice = await Invoice.findByIdAndUpdate(
    invoiceId,
    { $push: { invoiceDetails: invoiceDetail } },
    { new: true }
  )
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image");

  return invoice;
};

exports.removeServiceFromInvoice = async (invoiceId, detailId) => {
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) throw new Error("Invoice not found");

  const detail = invoice.invoiceDetails.id(detailId);
  if (!detail) throw new Error("Invoice detail not found");

  await serviceService.increaseServiceQuantity(
    detail.serviceId,
    detail.quantity
  );

  invoice.invoiceDetails.pull(detailId);

  const updatedInvoice = await invoice.save();
  return await Invoice.findById(invoiceId)
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image");
};

exports.updateServiceInInvoice = async (invoiceId, detailId, newQuantity) => {
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) throw new Error("Invoice not found");

  const detail = invoice.invoiceDetails.id(detailId);
  if (!detail) throw new Error("Invoice detail not found");

  const service = await serviceService.getServiceById(detail.serviceId);
  const quantityDiff = newQuantity - detail.quantity;

  if (quantityDiff > 0 && service.quantity < quantityDiff) {
    throw new Error("Insufficient service quantity");
  }

  detail.quantity = newQuantity;
  detail.subtotal = detail.unitPrice * newQuantity;

  if (quantityDiff > 0) {
    await serviceService.decreaseServiceQuantity(
      detail.serviceId,
      quantityDiff
    );
  } else if (quantityDiff < 0) {
    await serviceService.increaseServiceQuantity(
      detail.serviceId,
      Math.abs(quantityDiff)
    );
  }

  await invoice.save();
  return await Invoice.findById(invoiceId)
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image");
};

exports.getInvoiceStatsByDateRange = async (startDate, endDate) => {
  return Invoice.aggregate([
    {
      $match: {
        createdAt: { $gte: new Date(startDate), $lte: new Date(endDate) },
        status: "paid",
      },
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: "$finalAmount" },
        totalInvoices: { $sum: 1 },
        averageAmount: { $avg: "$finalAmount" },
        totalServiceRevenue: { $sum: "$serviceAmount" },
      },
    },
  ]);
};

exports.getInvoicesBySportCenter = async (sportCenterId) => {
  const Employee = require("../models/employee.model");

  const employees = await Employee.find({ sportCenterId }).select("_id");
  const employeeIds = employees.map((emp) => emp._id);

  const invoices = await Invoice.find({ employeeId: { $in: employeeIds } })
    .populate("bookingId", "startTime endTime bookingDate price")
    .populate({
      path: "bookingId",
      populate: [
        { path: "customerId", select: "name email phone" },
        { path: "courtId", select: "name defaultPrice" },
      ],
    })
    .populate("employeeId", "name email")
    .populate("invoiceDetails.serviceId", "name price image")
    .sort({ createdAt: -1 });

  return invoices;
};

exports.createServiceInvoice = async (data) => {
  const {
    customerInfo,
    services,
    sportCenterId,
    note,
    paymentMethod,
    employeeId,
  } = data;

  let totalAmount = 0;
  const invoiceDetails = [];

  for (const serviceItem of services) {
    const service = await serviceService.getServiceById(serviceItem._id);
    if (!service) {
      throw new Error(`Service with ID ${serviceItem._id} not found`);
    }

    if (service.quantity < serviceItem.quantity) {
      throw new Error(
        `Insufficient quantity for service ${service.name}. Available: ${service.quantity}, Requested: ${serviceItem.quantity}`
      );
    }

    const subtotal = service.price * serviceItem.quantity;
    totalAmount += subtotal;

    invoiceDetails.push({
      serviceId: service._id,
      quantity: serviceItem.quantity,
      unitPrice: service.price,
      subtotal: subtotal,
    });

    await serviceService.decreaseServiceQuantity(
      service._id,
      serviceItem.quantity
    );
  }

  let customerNote = "";
  if (customerInfo.name || customerInfo.phone) {
    customerNote = `Khách hàng dịch vụ - Tên: ${customerInfo.name}, SĐT: ${
      customerInfo.phone
    }${customerInfo.email ? `, Email: ${customerInfo.email}` : ""}${
      note ? `, Ghi chú: ${note}` : ""
    }`;
  }

  const invoice = new Invoice({
    totalAmount: 0,
    serviceAmount: totalAmount,
    finalAmount: totalAmount,
    paymentMethod: paymentMethod || "cash",
    employeeId,
    status: "paid",
    note: customerNote,
    invoiceDetails,
    type: "service",
    sportCenterId: sportCenterId,
  });

  return await invoice.save();
};
