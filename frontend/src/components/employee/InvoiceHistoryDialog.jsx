import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  IconSearch,
  IconCalendar,
  IconInfoSquareRounded,
  IconPrinter,
  IconRefresh,
  IconFilter,
} from "@tabler/icons-react";
import { useInvoicesBySportCenter } from "@/hooks/useInvoice";
import { invoiceService } from "@/services/invoice.service";
import DatePicker from "@/components/DatePicker";
import { toast } from "sonner";
import { useReactToPrint } from "react-to-print";
import InvoicePrintTemplate from "@/components/InvoicePrintTemplate";
import { useRef } from "react";

export default function InvoiceHistoryDialog({
  open,
  onOpenChange,
  sportCenterId,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showInvoiceDetail, setShowInvoiceDetail] = useState(false);
  const [invoiceData, setInvoiceData] = useState(null);
  const [employeeFilter, setEmployeeFilter] = useState("all");

  const printRef = useRef();

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Hóa đơn thanh toán",
    onAfterPrint: () => {
      setInvoiceData(null);
    },
  });

  const {
    data: invoicesResponse,
    isLoading,
    error,
    refetch,
  } = useInvoicesBySportCenter(
    sportCenterId,
    {},
    {
      enabled: !!sportCenterId && open,
    }
  );

  useEffect(() => {
    if (!open) {
      setSearchTerm("");
      setTypeFilter("all");
      setStatusFilter("all");
      setStartDate(null);
      setEndDate(null);
      setSelectedInvoice(null);
      setShowInvoiceDetail(false);
      setInvoiceData(null);
    }
  }, [open]);

  const handleStartDateChange = (date) => {
    console.log("Start date changed:", date);
    setStartDate(date);

    if (endDate && date && new Date(date) > new Date(endDate)) {
      setEndDate(null);
      toast.warning("Ngày bắt đầu không thể lớn hơn ngày kết thúc");
    }
  };

  const handleEndDateChange = (date) => {
    console.log("End date changed:", date);

    if (startDate && date && new Date(date) < new Date(startDate)) {
      toast.warning("Ngày kết thúc không thể nhỏ hơn ngày bắt đầu");
      return;
    }
    setEndDate(date);
  };

  const invoices = useMemo(() => {
    let filtered = invoicesResponse?.data || [];

    if (searchTerm) {
      filtered = filtered.filter(
        (invoice) =>
          invoice._id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          invoice.note?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (invoice.bookingId?.customerId?.name &&
            invoice.bookingId.customerId.name
              .toLowerCase()
              .includes(searchTerm.toLowerCase())) ||
          (invoice.bookingId?.customerId?.phone &&
            invoice.bookingId.customerId.phone.includes(searchTerm))
      );
    }

    if (typeFilter !== "all") {
      filtered = filtered.filter((invoice) => invoice.type === typeFilter);
    }

    if (employeeFilter !== "all") {
      filtered = filtered.filter(
        (invoice) => invoice.employeeId?._id === employeeFilter
      );
    }

    if (startDate) {
      const startOfDay = new Date(startDate);
      startOfDay.setHours(0, 0, 0, 0);
      filtered = filtered.filter(
        (invoice) => new Date(invoice.createdAt) >= startOfDay
      );
    }

    if (endDate) {
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);
      filtered = filtered.filter(
        (invoice) => new Date(invoice.createdAt) <= endOfDay
      );
    }

    return filtered.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [
    invoicesResponse?.data,
    searchTerm,
    typeFilter,
    employeeFilter,
    startDate,
    endDate,
  ]);

  const totalStats = useMemo(() => {
    const totalAmount = invoices.reduce(
      (sum, invoice) => sum + (invoice.finalAmount || invoice.totalAmount),
      0
    );
    const totalInvoices = invoices.length;
    const byType = invoices.reduce((acc, invoice) => {
      acc[invoice.type] = (acc[invoice.type] || 0) + 1;
      return acc;
    }, {});

    return { totalAmount, totalInvoices, byType };
  }, [invoices]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getTypeLabel = (type) => {
    const types = {
      service: "Dịch vụ",
      booking: "Đặt sân",
      "walk-in": "Chơi ngay",
    };
    return types[type] || type;
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      paid: {
        label: "Đã thanh toán",
        variant: "default",
        className: "bg-green-600",
      },
      pending: {
        label: "Chờ thanh toán",
        variant: "secondary",
        className: "bg-yellow-600",
      },
      cancelled: {
        label: "Đã hủy",
        variant: "destructive",
        className: "bg-red-600",
      },
      refunded: {
        label: "Đã hoàn tiền",
        variant: "outline",
        className: "bg-blue-600",
      },
    };

    const config = statusConfig[status] || {
      label: status,
      variant: "secondary",
    };
    return (
      <Badge
        variant={config.variant}
        className={`${config.className} text-white`}
      >
        {config.label}
      </Badge>
    );
  };

  const getCustomerInfo = (invoice) => {
    if (invoice.type === "service") {
      const customerData = invoice.note?.match(/Tên: ([^,]+), SĐT: ([^,]+)/);
      if (customerData) {
        return {
          name: customerData[1],
          phone: customerData[2],
        };
      }
      return { name: "Khách lẻ", phone: "N/A" };
    } else {
      return {
        name: invoice.bookingId?.customerId?.name || "Khách lẻ",
        phone: invoice.bookingId?.customerId?.phone || "N/A",
      };
    }
  };

  const handleViewInvoice = async (invoice) => {
    try {
      const response = await invoiceService.getById(invoice._id);
      setSelectedInvoice(response);
      setShowInvoiceDetail(true);
    } catch (error) {
      toast.error("Không thể tải chi tiết hóa đơn");
    }
  };

  const handlePrintInvoice = async (invoice) => {
    try {
      const response = await invoiceService.getById(invoice._id);
      setInvoiceData(response);

      setTimeout(() => {
        if (printRef.current) {
          handlePrint();
        }
      }, 500);
    } catch (error) {
      toast.error("Không thể in hóa đơn");
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setTypeFilter("all");
    setEmployeeFilter("all");
    setStartDate(null);
    setEndDate(null);
  };

  const employees = useMemo(() => {
    const uniqueEmployees = [];
    const employeeMap = new Map();

    invoicesResponse?.data?.forEach((invoice) => {
      if (invoice.employeeId && !employeeMap.has(invoice.employeeId._id)) {
        employeeMap.set(invoice.employeeId._id, invoice.employeeId);
        uniqueEmployees.push(invoice.employeeId);
      }
    });

    return uniqueEmployees;
  }, [invoicesResponse?.data]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-6xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IconCalendar size={20} />
              Lịch sử hóa đơn
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-7 gap-4">
              <div className="relative">
                <IconSearch
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  size={16}
                />
                <Input
                  placeholder="Tìm kiếm..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Loại hóa đơn" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả loại</SelectItem>
                  <SelectItem value="service">Dịch vụ</SelectItem>
                  <SelectItem value="booking">Đặt sân</SelectItem>
                  <SelectItem value="walk-in">Chơi ngay</SelectItem>
                </SelectContent>
              </Select>

              <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Nhân viên" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả nhân viên</SelectItem>
                  {employees.map((employee) => (
                    <SelectItem key={employee._id} value={employee._id}>
                      {employee.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <DatePicker
                value={startDate}
                onValueChange={handleStartDateChange}
                placeholder="Từ ngày"
              />

              <DatePicker
                value={endDate}
                onValueChange={handleEndDateChange}
                placeholder="Đến ngày"
                minDate={startDate}
              />

              <Button variant="outline" onClick={clearFilters}>
                <IconFilter size={16} className="mr-2" />
                Xóa lọc
              </Button>

              <Button variant="outline" onClick={refetch}>
                <IconRefresh size={16} className="mr-2" />
                Làm mới
              </Button>
            </div>

            <Card className="bg-purple-50 border-purple-200">
              <CardContent className="p-0">
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div className="text-center">
                    <span className="text-gray-700 block">Tổng hóa đơn</span>
                    <p className="font-semibold text-black text-lg">
                      {totalStats.totalInvoices}
                    </p>
                  </div>
                  <div className="text-center">
                    <span className="text-gray-700 block">Tổng tiền</span>
                    <p className="font-semibold text-black text-lg">
                      {formatCurrency(totalStats.totalAmount)}
                    </p>
                  </div>
                  <div className="text-center">
                    <span className="text-gray-700 block">Đặt sân</span>
                    <p className="font-semibold text-black text-lg">
                      {totalStats.byType.booking || 0}
                    </p>
                  </div>
                  <div className="text-center">
                    <span className="text-gray-600 block">Dịch vụ</span>
                    <p className="font-semibold text-black text-lg">
                      {totalStats.byType.service || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <ScrollArea className="h-[400px] m-0 p-0">
                  <Table>
                    <TableHeader className="sticky top-0 bg-white z-10">
                      <TableRow>
                        <TableHead>Mã HĐ</TableHead>
                        <TableHead>Loại</TableHead>
                        <TableHead>Khách hàng</TableHead>
                        <TableHead>Nhân viên</TableHead>
                        <TableHead>Tổng tiền</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Ngày tạo</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8">
                            Đang tải...
                          </TableCell>
                        </TableRow>
                      ) : invoices.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="text-center py-8 text-gray-500"
                          >
                            Không có hóa đơn nào
                          </TableCell>
                        </TableRow>
                      ) : (
                        invoices.map((invoice) => {
                          const customerInfo = getCustomerInfo(invoice);
                          return (
                            <TableRow key={invoice._id}>
                              <TableCell className="font-mono text-sm">
                                #{invoice._id.slice(-8)}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {getTypeLabel(invoice.type)}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-medium">
                                    {customerInfo.name}
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {customerInfo.phone}
                                  </p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="text-sm font-medium">
                                    {invoice.employeeId?.name || "N/A"}
                                  </p>
                                </div>
                              </TableCell>
                              <TableCell className="font-semibold">
                                {formatCurrency(
                                  invoice.finalAmount || invoice.totalAmount
                                )}
                              </TableCell>
                              <TableCell>
                                {getStatusBadge(invoice.status)}
                              </TableCell>
                              <TableCell className="text-sm">
                                {formatDate(invoice.createdAt)}
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleViewInvoice(invoice)}
                                  >
                                    <IconInfoSquareRounded
                                      stroke={1.5}
                                      size={14}
                                    />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePrintInvoice(invoice)}
                                  >
                                    <IconPrinter stroke={1.5} size={14} />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showInvoiceDetail} onOpenChange={setShowInvoiceDetail}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Chi tiết hóa đơn</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            {selectedInvoice && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Mã hóa đơn:</label>
                    <p>#{selectedInvoice._id?.slice(-8)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Loại:</label>
                    <p>{getTypeLabel(selectedInvoice.type)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Khách hàng:</label>
                    <p>{getCustomerInfo(selectedInvoice).name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">
                      Số điện thoại:
                    </label>
                    <p>{getCustomerInfo(selectedInvoice).phone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Trạng thái:</label>
                    <div className="mt-1">
                      {getStatusBadge(selectedInvoice.status)}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Ngày tạo:</label>
                    <p>{formatDate(selectedInvoice.createdAt)}</p>
                  </div>
                </div>

                {selectedInvoice.invoiceDetails &&
                  selectedInvoice.invoiceDetails.length > 0 && (
                    <div>
                      <label className="text-sm font-medium">
                        Chi tiết dịch vụ:
                      </label>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Dịch vụ</TableHead>
                            <TableHead>SL</TableHead>
                            <TableHead>Đơn giá</TableHead>
                            <TableHead>Thành tiền</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedInvoice.invoiceDetails.map(
                            (detail, index) => (
                              <TableRow key={index}>
                                <TableCell>
                                  {detail.serviceId?.name || "N/A"}
                                </TableCell>
                                <TableCell>{detail.quantity}</TableCell>
                                <TableCell>
                                  {formatCurrency(detail.unitPrice)}
                                </TableCell>
                                <TableCell>
                                  {formatCurrency(detail.subtotal)}
                                </TableCell>
                              </TableRow>
                            )
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Tổng cộng:</span>
                    <span className="font-semibold text-lg">
                      {formatCurrency(
                        selectedInvoice.finalAmount ||
                          selectedInvoice.totalAmount
                      )}
                    </span>
                  </div>
                </div>

                {selectedInvoice.note && (
                  <div>
                    <label className="text-sm font-medium">Ghi chú:</label>
                    <p className="bg-gray-50 p-2 rounded">
                      {selectedInvoice.note}
                    </p>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium">Nhân viên:</label>
                  <p>{selectedInvoice.employeeId?.name || "N/A"}</p>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <div style={{ position: "absolute", left: "-9999px", top: "-9999px" }}>
        <div ref={printRef}>
          {invoiceData && <InvoicePrintTemplate invoiceData={invoiceData} />}
        </div>
      </div>
    </>
  );
}
