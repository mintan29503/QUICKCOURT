import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconCalendarEvent,
  IconRefresh,
  IconLoader2,
  IconUser,
  IconPhone,
  IconMail,
  IconClock,
  IconMapPin,
  IconSoccerField,
  IconCurrencyDong,
  IconFilter,
  IconX,
  IconMessageCircle,
} from "@tabler/icons-react";
import {
  useBookingsBySportCenter,
  useUpdateBookingStatus,
  useDeleteBooking,
} from "@/hooks/useBooking";
import { useCourts } from "@/hooks/useCourt";
import { useEmployeeStore } from "@/store/EmployeeStore";
import Loading from "@/components/Loading";
import DatePicker from "@/components/DatePicker";
import { useSocket } from "@/store/SocketContext";

export default function EmployeeManageBooking() {
  const { user } = useEmployeeStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [courtFilter, setCourtFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const sportCenterId = user?.sportCenterId?._id || user?.sportCenterId;

  const {
    data: bookingsResponse,
    isLoading: isLoadingBookings,
    isError: isBookingsError,
    error: bookingsError,
    refetch: refetchBookings,
  } = useBookingsBySportCenter(sportCenterId);

  const {
    data: courtsResponse,
    isLoading: isLoadingCourts,
    isError: isCourtsError,
    error: courtsError,
  } = useCourts(sportCenterId);

  const updateStatusMutation = useUpdateBookingStatus();

  const bookings = bookingsResponse?.data || [];
  const courts = courtsResponse?.data || [];

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesSearch =
        booking.customerId?.name
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        booking.customerId?.email
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        booking.customerId?.phone?.includes(searchTerm) ||
        booking.courtId?.name?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || booking.status === statusFilter;

      const matchesCourt =
        courtFilter === "all" || booking.courtId?._id === courtFilter;

      let matchesDate = true;
      if (dateFilter) {
        const bookingDateStr = booking.bookingDate;
        console.log("Raw booking date from DB:", bookingDateStr);

        const bookingDate = new Date(bookingDateStr);
        console.log("Parsed booking date:", bookingDate);
        console.log("Booking date ISO:", bookingDate.toISOString());

        const filterDate = new Date(dateFilter);
        console.log("Filter date:", filterDate);
        console.log("Filter date ISO:", filterDate.toISOString());

        const bookingDay = bookingDate.getDate();
        const bookingMonth = bookingDate.getMonth();
        const bookingYear = bookingDate.getFullYear();

        const filterDay = filterDate.getDate();
        const filterMonth = filterDate.getMonth();
        const filterYear = filterDate.getFullYear();

        matchesDate =
          bookingDay === filterDay &&
          bookingMonth === filterMonth &&
          bookingYear === filterYear;

        console.log(
          `Booking: ${bookingDay}/${bookingMonth + 1}/${bookingYear}`
        );
        console.log(`Filter: ${filterDay}/${filterMonth + 1}/${filterYear}`);
        console.log("Matches date:", matchesDate);
        console.log("---");
      }

      const result =
        matchesSearch && matchesStatus && matchesCourt && matchesDate;

      if (dateFilter) {
        console.log(
          `Booking ${booking._id}: ${result ? "INCLUDED" : "EXCLUDED"}`
        );
      }

      return result;
    });
  }, [bookings, searchTerm, statusFilter, courtFilter, dateFilter]);

  const handleStatusUpdate = async (bookingId, newStatus) => {
    try {
      await updateStatusMutation.mutateAsync({
        id: bookingId,
        status: newStatus,
      });

      const statusMessages = {
        confirmed: "Đã xác nhận booking thành công",
        cancelled: "Đã hủy booking thành công",
        paid: "Đã cập nhật trạng thái thanh toán",
        "no-show": "Đã cập nhật trạng thái không đến",
        completed: "Đã hoàn thành booking",
        commented: "Đã cập nhật trạng thái đã đánh giá",
      };
      toast.success(
        statusMessages[newStatus] || "Đã cập nhật trạng thái thành công"
      );
    } catch (error) {
      console.error("Status update error:", error);
      toast.error(
        error.response?.data?.message || "Có lỗi xảy ra khi cập nhật trạng thái"
      );
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "confirmed":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "paid":
        return "bg-green-100 text-green-700 border-green-200";
      case "completed":
        return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "cancelled":
        return "bg-red-100 text-red-700 border-red-200";
      case "no-show":
        return "bg-gray-100 text-gray-700 border-gray-200";
      case "commented": // Thêm style cho commented
        return "bg-purple-100 text-purple-700 border-purple-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "pending":
        return "Chờ xác nhận";
      case "confirmed":
        return "Đã xác nhận";
      case "paid":
        return "Đã thanh toán";
      case "completed":
        return "Hoàn thành";
      case "cancelled":
        return "Đã hủy";
      case "no-show":
        return "Không đến";
      case "commented":
        return "Đã đánh giá";
      default:
        return "Không xác định";
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatTime = (timeString) => {
    return timeString;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setCourtFilter("all");
    setDateFilter(null);
  };

  const hasActiveFilters =
    searchTerm || statusFilter !== "all" || courtFilter !== "all" || dateFilter;

  const { socket, notifications } = useSocket();

  useEffect(() => {
    if (!socket) return;

    const handleBookingNotification = (notification) => {
      if (notification.type === "NEW_BOOKING") {
        refetchBookings();

        toast.info("Có đơn đặt sân mới!", {
          description: notification.message,
          duration: 5000,
        });
      }
    };

    socket.on("booking_notification", handleBookingNotification);

    return () => {
      socket.off("booking_notification", handleBookingNotification);
    };
  }, [socket, refetchBookings]);

  if (isLoadingBookings || isLoadingCourts) {
    return <Loading />;
  }

  if (isBookingsError) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconCalendarEvent size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu booking
          </h3>
          <p className="text-gray-600 mb-4">
            {bookingsError?.response?.data?.message ||
              "Đã xảy ra lỗi khi tải danh sách booking"}
          </p>
          <Button
            onClick={() => refetchBookings()}
            className="flex items-center gap-2"
          >
            <IconRefresh size={16} />
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-2">
      <div className="h-full flex flex-col">
        <div className="p-4 flex-shrink-0">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <IconSearch
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  size={20}
                />
                <Input
                  placeholder="Tìm kiếm theo khách hàng, sân..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-gray-400 bg-white shadow-xl"
                />
              </div>

              <Dialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
              >
                <Button
                  onClick={() => setIsCreateDialogOpen(true)}
                  className="flex items-center gap-2 shrink-0 shadow-xl bg-black hover:bg-gray-800"
                >
                  <IconPlus size={20} />
                  Tạo booking
                </Button>

                <DialogContent className="sm:max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Tạo booking mới</DialogTitle>
                    <DialogDescription>
                      Tạo booking mới cho khách hàng
                    </DialogDescription>
                  </DialogHeader>
                  <div className="text-center py-8">
                    <p className="text-gray-600">
                      Chức năng này sẽ được phát triển sau.
                    </p>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="flex flex-col lg:flex-row gap-4">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full lg:w-48 border-gray-400 bg-white shadow-xl">
                  <SelectValue placeholder="Lọc theo trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="pending">Chờ xác nhận</SelectItem>
                  <SelectItem value="confirmed">Đã xác nhận</SelectItem>
                  <SelectItem value="paid">Đã thanh toán</SelectItem>
                  <SelectItem value="completed">Hoàn thành</SelectItem>
                  <SelectItem value="commented">Đã đánh giá</SelectItem>{" "}
                  {/* Thêm option commented */}
                  <SelectItem value="cancelled">Đã hủy</SelectItem>
                  <SelectItem value="no-show">Không đến</SelectItem>
                </SelectContent>
              </Select>

              <Select value={courtFilter} onValueChange={setCourtFilter}>
                <SelectTrigger className="w-full lg:w-48 border-gray-400 bg-white shadow-xl">
                  <SelectValue placeholder="Lọc theo sân" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả sân</SelectItem>
                  {courts.map((court) => (
                    <SelectItem key={court._id} value={court._id}>
                      {court.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="w-full lg:w-48">
                <DatePicker
                  value={dateFilter}
                  onValueChange={setDateFilter}
                  placeholder="Lọc theo ngày chơi"
                  className="[&>button]:border-gray-400 [&>button]:h-9 [&>button]:bg-white [&>button]:shadow-xl"
                />
              </div>

              {hasActiveFilters && (
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="flex items-center gap-2 border-gray-400 bg-white shadow-xl"
                >
                  <IconX size={16} />
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {filteredBookings.length > 0 ? (
              filteredBookings.map((booking) => (
                <div
                  key={booking._id}
                  className="bg-white border border-gray-300 rounded-lg shadow-sm hover:shadow-lg transition-all duration-200 hover:scale-[1.02]"
                >
                  <div className="p-3">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center">
                          <img
                            className="rounded-full w-8 h-8 object-cover"
                            src={booking.customerId?.avatarImage}
                            alt=""
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-medium truncate text-gray-900">
                            {booking.customerId?.name || "N/A"}
                          </h3>
                        </div>
                      </div>

                      <Badge
                        className={`text-xs px-2 py-1 ${getStatusColor(
                          booking.status
                        )}`}
                      >
                        {/* Thêm icon cho status commented */}
                        {booking.status === "commented" && (
                          <IconMessageCircle size={12} className="mr-1" />
                        )}
                        {getStatusText(booking.status)}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <IconSoccerField size={12} />
                          <span className="truncate">
                            {booking.courtId?.name || "N/A"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <IconCalendarEvent size={12} />
                          <span>{formatDate(booking.bookingDate)}</span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <IconClock size={12} />
                          <span>
                            {formatTime(booking.startTime)} -{" "}
                            {formatTime(booking.endTime)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <IconCurrencyDong size={12} />
                          <span className="font-medium truncate">
                            {formatCurrency(booking.price)}
                          </span>
                        </div>

                        {booking.customerId?.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-600">
                            <IconPhone size={12} />
                            <span className="truncate">
                              {booking.customerId.phone}
                            </span>
                          </div>
                        )}

                        <div className="text-xs text-gray-500">
                          {new Date(booking.createdAt).toLocaleDateString(
                            "vi-VN"
                          )}
                        </div>
                      </div>
                    </div>

                    {booking.status === "pending" && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(booking._id, "confirmed")
                          }
                          className="flex-1 h-8 text-xs bg-black hover:bg-gray-800"
                        >
                          Xác nhận
                        </Button>
                        <Button
                          size="sm"
                          variant={"outline"}
                          onClick={() =>
                            handleStatusUpdate(booking._id, "cancelled")
                          }
                          className="flex-1 h-8 text-xs bg-white hover:bg-gray-100 border-gray-400"
                        >
                          Hủy
                        </Button>
                      </div>
                    )}

                    {booking.status === "confirmed" && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(booking._id, "paid")
                          }
                          className="flex-1 h-8 text-xs bg-black hover:bg-gray-800"
                        >
                          Đã thanh toán
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(booking._id, "no-show")
                          }
                          className="flex-1 h-8 text-xs bg-black hover:bg-gray-800"
                        >
                          Không đến
                        </Button>
                      </div>
                    )}

                    {booking.status === "paid" && (
                      <div className="flex">
                        <Button
                          size="sm"
                          onClick={() =>
                            handleStatusUpdate(booking._id, "completed")
                          }
                          className="w-full h-8 text-xs bg-black hover:bg-gray-800"
                        >
                          Hoàn thành
                        </Button>
                      </div>
                    )}

                    {/* Thêm hiển thị cho status commented - không có action buttons */}
                    {booking.status === "commented" && (
                      <div className="flex items-center justify-center py-2">
                        <span className="text-xs text-purple-600 font-medium flex items-center gap-1">
                          <IconMessageCircle size={14} />
                          Khách hàng đã đánh giá
                        </span>
                      </div>
                    )}

                    {/* Completed status - cũng không có action buttons */}
                    {booking.status === "completed" && (
                      <div className="flex items-center justify-center py-2">
                        <span className="text-xs text-emerald-600 font-medium">
                          Booking đã hoàn thành
                        </span>
                      </div>
                    )}

                    {/* Cancelled và no-show status */}
                    {(booking.status === "cancelled" ||
                      booking.status === "no-show") && (
                      <div className="flex items-center justify-center py-2">
                        <span className="text-xs text-gray-500 font-medium">
                          {booking.status === "cancelled"
                            ? "Booking đã bị hủy"
                            : "Khách không đến"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full">
                <div className="bg-white border border-gray-200 rounded-lg shadow-sm text-center py-16">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <IconCalendarEvent size={24} className="text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {hasActiveFilters
                      ? "Không tìm thấy kết quả"
                      : "Chưa có booking nào"}
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                    {hasActiveFilters
                      ? "Không tìm thấy booking nào phù hợp với điều kiện tìm kiếm. Hãy thử thay đổi từ khóa hoặc bộ lọc."
                      : "Chưa có booking nào cho trung tâm thể thao này."}
                  </p>
                  {!hasActiveFilters && (
                    <Button
                      onClick={() => setIsCreateDialogOpen(true)}
                      size="lg"
                      className="bg-black hover:bg-gray-800"
                    >
                      <IconPlus size={18} className="mr-2" />
                      Tạo booking đầu tiên
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {filteredBookings.length > 0 && (
          <div className="p-4 flex-shrink-0">
            <div className="text-center">
              <div className="inline-flex items-center gap-4 text-sm text-gray-600 bg-white px-4 py-2 rounded-lg shadow">
                <span>
                  Hiển thị <strong>{filteredBookings.length}</strong> trên tổng
                  số <strong>{bookings.length}</strong> booking
                </span>
                {hasActiveFilters && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <IconFilter size={12} />
                    Đã lọc
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
