import React from "react";

const InvoicePrintTemplate = React.forwardRef(({ invoiceData }, ref) => {
  console.log("Rendering invoice template with data:", invoiceData);

  if (!invoiceData) {
    return (
      <div ref={ref} className="p-8 bg-white">
        <p>Không có dữ liệu hóa đơn</p>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    if (!amount) return "0 ₫";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatTime = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ✅ HÀM MỚI: Tách thông tin khách hàng từ note cho walk-in
  const parseWalkInCustomerInfo = (note) => {
    if (!note || invoiceData.type !== "walk-in") {
      return null;
    }

    // Tìm pattern "Khách hàng: [Tên], SĐT: [Số điện thoại]"
    const customerPattern = /Khách hàng:\s*([^,]+),\s*SĐT:\s*([^.]+)/i;
    const match = note.match(customerPattern);

    if (match) {
      return {
        name: match[1].trim(),
        phone: match[2].trim(),
      };
    }

    return null;
  };

  // ✅ HÀM MỚI: Tách thông tin khách hàng từ note cho service
  const parseServiceCustomerInfo = (note) => {
    if (!note || invoiceData.type !== "service") {
      return null;
    }

    // Tìm pattern "Khách hàng dịch vụ - Tên: [Tên], SĐT: [Số điện thoại]"
    const customerPattern = /Khách hàng dịch vụ - Tên:\s*([^,]+),\s*SĐT:\s*([^.]*)/i;
    const match = note.match(customerPattern);

    if (match) {
      return {
        name: match[1].trim(),
        phone: match[2].trim(),
      };
    }

    return null;
  };

  // ✅ HÀM MỚI: Làm sạch note bằng cách loại bỏ thông tin khách hàng đã tách cho walk-in
  const cleanWalkInNote = (note) => {
    if (!note || invoiceData.type !== "walk-in") {
      return note;
    }

    // Loại bỏ phần "Khách hàng: [Tên], SĐT: [Số điện thoại]. "
    const customerPattern = /Khách hàng:\s*[^,]+,\s*SĐT:\s*[^.]+\.\s*/i;
    return note.replace(customerPattern, "").trim();
  };

  // ✅ HÀM MỚI: Làm sạch note bằng cách loại bỏ thông tin khách hàng đã tách cho service
  const cleanServiceNote = (note) => {
    if (!note || invoiceData.type !== "service") {
      return note;
    }

    // Loại bỏ phần "Khách hàng dịch vụ - Tên: [Tên], SĐT: [Số điện thoại]"
    const customerPattern = /Khách hàng dịch vụ - Tên:\s*[^,]+,\s*SĐT:\s*[^.]*/i;
    return note.replace(customerPattern, "").trim();
  };

  // Tạo danh sách items để hiển thị
  const invoiceItems = [];

  // TRƯỜNG HỢP 1: HÓA ĐƠN DỊCH VỤ (chỉ bán dịch vụ)
  if (invoiceData.type === "service") {
    // Chỉ thêm services, không có thông tin sân
    if (invoiceData.invoiceDetails && invoiceData.invoiceDetails.length > 0) {
      invoiceData.invoiceDetails.forEach((detail) => {
        invoiceItems.push({
          name: detail.serviceId?.name || "Dịch vụ",
          quantity: detail.quantity || 1,
          unitPrice: detail.unitPrice || 0,
          subtotal: detail.subtotal || detail.quantity * detail.unitPrice,
        });
      });
    }
  }

  // TRƯỜNG HỢP 2: HÓA ĐƠN BOOKING (khách đã đặt trước)
  else if (invoiceData.type === "booking") {
    const booking = invoiceData.bookingDetails || invoiceData.bookingId;

    if (booking) {
      const courtName =
        booking.courtId?.name ||
        invoiceData.courtDetails?.name ||
        "Sân thể thao";

      // Sử dụng thời gian booking gốc (đã thỏa thuận)
      const startTime = booking.startTime || "N/A";
      const endTime = booking.endTime || "N/A";
      const courtPrice = booking.price || 0;

      // Tính số slot dựa trên thời gian booking
      let timeSlots = 1;
      if (startTime !== "N/A" && endTime !== "N/A") {
        const [startHour, startMin] = startTime.split(":").map(Number);
        const [endHour, endMin] = endTime.split(":").map(Number);
        const startTotalMin = startHour * 60 + startMin;
        const endTotalMin = endHour * 60 + endMin;
        const durationMin = endTotalMin - startTotalMin;
        timeSlots = Math.ceil(durationMin / 30);
      }

      const unitPrice = timeSlots > 0 ? courtPrice / timeSlots : courtPrice;

      // KHÔNG hiển thị thời gian trong tên sản phẩm cho booking
      invoiceItems.push({
        name: `${courtName} - Đặt sân`,
        quantity: timeSlots,
        unitPrice: unitPrice,
        subtotal: courtPrice,
      });
    }

    // Thêm services
    if (invoiceData.invoiceDetails && invoiceData.invoiceDetails.length > 0) {
      invoiceData.invoiceDetails.forEach((detail) => {
        invoiceItems.push({
          name: detail.serviceId?.name || "Dịch vụ",
          quantity: detail.quantity || 1,
          unitPrice: detail.unitPrice || 0,
          subtotal: detail.subtotal || detail.quantity * detail.unitPrice,
        });
      });
    }
  }

  // TRƯỜNG HỢP 3: HÓA ĐƠN WALK-IN (khách chơi ngay)
  else if (invoiceData.type === "walk-in") {
    const booking = invoiceData.bookingDetails || invoiceData.bookingId;

    if (booking) {
      const courtName =
        booking.courtId?.name ||
        invoiceData.courtDetails?.name ||
        "Sân thể thao";

      // Sử dụng thời gian thực tế check-in/check-out
      const checkInTime = invoiceData.checkInTime
        ? formatTime(invoiceData.checkInTime)
        : "N/A";
      const checkOutTime = invoiceData.checkOutTime
        ? formatTime(invoiceData.checkOutTime)
        : "N/A";

      const courtPrice = booking.price || 0;

      // Tính số slot dựa trên thời gian thực tế
      let timeSlots = 1;
      if (invoiceData.checkInTime && invoiceData.checkOutTime) {
        const checkIn = new Date(invoiceData.checkInTime);
        const checkOut = new Date(invoiceData.checkOutTime);
        const durationMs = checkOut - checkIn;
        const durationMin = Math.ceil(durationMs / (1000 * 60));
        timeSlots = Math.max(1, Math.ceil(durationMin / 30));
      }

      const unitPrice = timeSlots > 0 ? courtPrice / timeSlots : courtPrice;

      // Hiển thị thời gian thực tế cho walk-in
      invoiceItems.push({
        name: `${courtName} - Chơi ngay (${checkInTime} - ${checkOutTime})`,
        quantity: timeSlots,
        unitPrice: unitPrice,
        subtotal: courtPrice,
      });
    }

    // Thêm services
    if (invoiceData.invoiceDetails && invoiceData.invoiceDetails.length > 0) {
      invoiceData.invoiceDetails.forEach((detail) => {
        invoiceItems.push({
          name: detail.serviceId?.name || "Dịch vụ",
          quantity: detail.quantity || 1,
          unitPrice: detail.unitPrice || 0,
          subtotal: detail.subtotal || detail.quantity * detail.unitPrice,
        });
      });
    }
  }

  // ✅ XỬ LÝ THÔNG TIN KHÁCH HÀNG - Ưu tiên thông tin từ note cho walk-in và service
  let customerInfo;
  
  if (invoiceData.type === "walk-in") {
    // Đối với walk-in, ưu tiên lấy thông tin từ note
    const walkInCustomerInfo = parseWalkInCustomerInfo(invoiceData.note);
    if (walkInCustomerInfo) {
      customerInfo = {
        name: walkInCustomerInfo.name,
        phone: walkInCustomerInfo.phone,
        email: invoiceData.customerInfo?.email || ""
      };
    } else {
      // Fallback về customerInfo nếu không parse được từ note
      customerInfo = invoiceData.customerInfo || {};
    }
  } else if (invoiceData.type === "service") {
    // ✅ THÊM XỬ LÝ CHO SERVICE - Ưu tiên lấy thông tin từ note
    const serviceCustomerInfo = parseServiceCustomerInfo(invoiceData.note);
    if (serviceCustomerInfo) {
      customerInfo = {
        name: serviceCustomerInfo.name,
        phone: serviceCustomerInfo.phone,
        email: invoiceData.customerInfo?.email || ""
      };
    } else {
      // Fallback về customerInfo nếu không parse được từ note
      customerInfo = invoiceData.customerInfo || {};
    }
  } else {
    // Đối với booking, sử dụng logic cũ
    customerInfo = invoiceData.bookingId?.customerId || invoiceData.customerInfo || {};
  }

  return (
    <div
      ref={ref}
      className="p-8 bg-white min-h-screen"
      style={{ width: "210mm", fontSize: "12px" }}
    >
      <style>
        {`
          @media print {
            @page { 
              margin: 0.5in; 
              size: A4;
            }
            body { 
              -webkit-print-color-adjust: exact;
              font-size: 12px;
            }
            .no-print { display: none !important; }
          }
        `}
      </style>

      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold mb-2">HÓA ĐƠN THANH TOÁN</h1>
          <div className="text-lg text-gray-600">
            <p>Số hóa đơn: #{invoiceData._id?.slice(-8) || "N/A"}</p>
            <p className="text-sm">
              Ngày tạo: {formatDate(invoiceData.createdAt)}
            </p>
          </div>
        </div>

        {/* Customer & Transaction Info */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="border border-gray-300 p-4">
            <h3 className="font-semibold mb-2">Thông tin khách hàng:</h3>
            <p>
              <strong>Tên:</strong> {customerInfo.name || "Khách lẻ"}
            </p>
            <p>
              <strong>SĐT:</strong> {customerInfo.phone || "N/A"}
            </p>
            {customerInfo.email && (
              <p>
                <strong>Email:</strong> {customerInfo.email}
              </p>
            )}
          </div>

          <div className="border border-gray-300 p-4">
            <h3 className="font-semibold mb-2">Thông tin giao dịch:</h3>
            <p>
              <strong>Loại:</strong>{" "}
              {invoiceData.type === "service"
                ? "Hóa đơn dịch vụ"
                : invoiceData.type === "booking"
                ? "Hóa đơn đặt sân"
                : "Hóa đơn chơi ngay"}
            </p>
            <p>
              <strong>Nhân viên:</strong>{" "}
              {invoiceData.employeeId?.name || "N/A"}
            </p>
            <p>
              <strong>Thanh toán:</strong>{" "}
              {invoiceData.paymentMethod === "cash"
                ? "Tiền mặt"
                : invoiceData.paymentMethod === "card"
                ? "Thẻ"
                : invoiceData.paymentMethod === "transfer"
                ? "Chuyển khoản"
                : "Tiền mặt"}
            </p>

            {/* Thông tin thời gian cho từng loại hóa đơn */}
            {invoiceData.type === "booking" && (
              <>
                <p>
                  <strong>Thời gian đặt:</strong>{" "}
                  {invoiceData.bookingDetails?.startTime ||
                    invoiceData.bookingId?.startTime ||
                    "N/A"}{" "}
                  -{" "}
                  {invoiceData.bookingDetails?.endTime ||
                    invoiceData.bookingId?.endTime ||
                    "N/A"}
                </p>
                {invoiceData.checkInTime && (
                  <p>
                    <strong>Check-in:</strong>{" "}
                    {formatTime(invoiceData.checkInTime)}
                  </p>
                )}
                {invoiceData.checkOutTime && (
                  <p>
                    <strong>Check-out:</strong>{" "}
                    {formatTime(invoiceData.checkOutTime)}
                  </p>
                )}
              </>
            )}

            {invoiceData.type === "walk-in" && (
              <>
                <p>
                  <strong>Check-in:</strong>{" "}
                  {invoiceData.checkInTime
                    ? formatTime(invoiceData.checkInTime)
                    : "N/A"}
                </p>
                <p>
                  <strong>Check-out:</strong>{" "}
                  {invoiceData.checkOutTime
                    ? formatTime(invoiceData.checkOutTime)
                    : "N/A"}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Invoice Details Table */}
        <div className="mb-6">
          <h3 className="font-semibold mb-3">Chi tiết hóa đơn:</h3>
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 p-2 text-left">STT</th>
                <th className="border border-gray-300 p-2 text-left">
                  Dịch vụ/Sản phẩm
                </th>
                <th className="border border-gray-300 p-2 text-center">
                  Số lượng
                </th>
                <th className="border border-gray-300 p-2 text-right">
                  Đơn giá
                </th>
                <th className="border border-gray-300 p-2 text-right">
                  Thành tiền
                </th>
              </tr>
            </thead>
            <tbody>
              {invoiceItems.length > 0 ? (
                invoiceItems.map((item, index) => (
                  <tr key={index}>
                    <td className="border border-gray-300 p-2 text-center">
                      {index + 1}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {item.name}
                      {/* Hiển thị note riêng cho booking */}
                      {item.note && (
                        <div className="text-xs text-gray-600 mt-1">
                          {item.note}
                        </div>
                      )}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {item.quantity}
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      {formatCurrency(item.subtotal)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="5"
                    className="border border-gray-300 p-2 text-center text-gray-500"
                  >
                    Không có chi tiết hóa đơn
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ✅ Chi tiết walk-in - SỬ DỤNG NOTE ĐÃ ĐƯỢC LÀM SẠCH */}
        {invoiceData.type === "walk-in" &&
          invoiceData.note &&
          invoiceData.note.includes("Chi tiết walk-in:") && (
            <div className="mb-6">
              <h3 className="font-semibold mb-2">Chi tiết thời gian chơi:</h3>
              <div className="border border-gray-300 p-3 bg-gray-50 text-sm">
                {cleanWalkInNote(invoiceData.note)
                  .split("Chi tiết walk-in:")[1]
                  ?.split(";")
                  .map((slot, index) => (
                    <div key={index} className="mb-1">
                      {slot.trim()}
                    </div>
                  )) || "Không có chi tiết"}
              </div>
            </div>
          )}

        {/* Total Amount */}
        <div className="flex justify-end mb-6">
          <div className="w-72 border border-gray-300 p-4">
            {/* Hiển thị chi tiết từng loại tiền */}
            {invoiceData.type !== "service" && (
              <>
                {/* Tính tiền sân */}
                {(() => {
                  let courtAmount = 0;
                  if (invoiceData.type === "booking") {
                    const booking =
                      invoiceData.bookingDetails || invoiceData.bookingId;
                    courtAmount = booking?.price || 0;
                  } else if (invoiceData.type === "walk-in") {
                    const booking =
                      invoiceData.bookingDetails || invoiceData.bookingId;
                    courtAmount = booking?.price || 0;
                  }

                  if (courtAmount > 0) {
                    return (
                      <div className="flex justify-between mb-2">
                        <span>Tiền sân:</span>
                        <span>{formatCurrency(courtAmount)}</span>
                      </div>
                    );
                  }
                  return null;
                })()}

                {/* Tính tiền dịch vụ */}
                {(() => {
                  let serviceAmount = 0;
                  if (
                    invoiceData.invoiceDetails &&
                    invoiceData.invoiceDetails.length > 0
                  ) {
                    serviceAmount = invoiceData.invoiceDetails.reduce(
                      (total, detail) => {
                        return (
                          total +
                          (detail.subtotal ||
                            detail.quantity * detail.unitPrice)
                        );
                      },
                      0
                    );
                  }

                  if (serviceAmount > 0) {
                    return (
                      <div className="flex justify-between mb-2">
                        <span>Tiền dịch vụ:</span>
                        <span>{formatCurrency(serviceAmount)}</span>
                      </div>
                    );
                  }
                  return null;
                })()}
              </>
            )}

            {/* Cho hóa đơn dịch vụ thuần túy */}
            {invoiceData.type === "service" && (
              <>
                {(() => {
                  let serviceAmount = 0;
                  if (
                    invoiceData.invoiceDetails &&
                    invoiceData.invoiceDetails.length > 0
                  ) {
                    serviceAmount = invoiceData.invoiceDetails.reduce(
                      (total, detail) => {
                        return (
                          total +
                          (detail.subtotal ||
                            detail.quantity * detail.unitPrice)
                        );
                      },
                      0
                    );
                  }

                  if (serviceAmount > 0) {
                    return (
                      <div className="flex justify-between mb-2">
                        <span>Tổng tiền dịch vụ:</span>
                        <span>{formatCurrency(serviceAmount)}</span>
                      </div>
                    );
                  }
                  return null;
                })()}
              </>
            )}

            {/* Giảm giá (nếu có) */}
            {invoiceData.discountAmount > 0 && (
              <div className="flex justify-between mb-2">
                <span>Giảm giá:</span>
                <span>-{formatCurrency(invoiceData.discountAmount)}</span>
              </div>
            )}

            <hr className="my-2" />

            {/* Tổng thanh toán cuối cùng */}
            <div className="flex justify-between text-lg font-bold">
              <span>Tổng thanh toán:</span>
              <span>
                {formatCurrency(
                  invoiceData.finalAmount || invoiceData.totalAmount
                )}
              </span>
            </div>
          </div>
        </div>

        {/* ✅ Note - CHỈ HIỂN THỊ GHI CHÚ KHÁC, LOẠI BỎ THÔNG TIN ĐÃ HIỂN THỊ RIÊNG */}
        {invoiceData.note && (
          <div className="mb-6">
            <h3 className="font-semibold mb-2">Ghi chú:</h3>
            <div className="border border-gray-300 p-3 bg-gray-50">
              {invoiceData.type === "walk-in" ? (
                // Đối với walk-in, hiển thị note đã được làm sạch
                cleanWalkInNote(invoiceData.note)
                  .split("\n")
                  .map((line, index) => {
                    // Bỏ qua dòng chi tiết walk-in vì đã hiển thị riêng
                    if (line.includes("Chi tiết walk-in:")) {
                      return null;
                    }
                    // Hiển thị các dòng ghi chú khác
                    return line.trim() ? (
                      <p key={index} className="mb-1 text-gray-700">
                        {line}
                      </p>
                    ) : null;
                  })
              ) : invoiceData.type === "service" ? (
                // ✅ THÊM XỬ LÝ CHO SERVICE - Hiển thị note đã được làm sạch
                cleanServiceNote(invoiceData.note)
                  .split("\n")
                  .map((line, index) => {
                    // Hiển thị các dòng ghi chú khác (nếu có)
                    return line.trim() ? (
                      <p key={index} className="mb-1 text-gray-700">
                        {line}
                      </p>
                    ) : null;
                  })
              ) : (
                // Đối với booking, hiển thị note bình thường
                invoiceData.note.split("\n").map((line, index) => {
                  // Bỏ qua dòng chi tiết walk-in vì đã hiển thị riêng
                  if (line.includes("Chi tiết walk-in:")) {
                    return null;
                  }
                  // Hiển thị các dòng ghi chú khác
                  return line.trim() ? (
                    <p key={index} className="mb-1 text-gray-700">
                      {line}
                    </p>
                  ) : null;
                })
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-gray-500 mt-8">
          <p>Cảm ơn quý khách đã sử dụng dịch vụ!</p>
          <p>Hóa đơn được tạo tự động bởi hệ thống</p>
        </div>
      </div>
    </div>
  );
});

InvoicePrintTemplate.displayName = "InvoicePrintTemplate";

export default InvoicePrintTemplate;
