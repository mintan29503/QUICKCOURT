import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  IconCalendarEvent,
  IconRefresh,
  IconMoodHappy,
  IconMoodEmpty,
  IconMoodSadDizzy,
  IconChevronLeft,
  IconChevronRight,
  IconSoccerField,
  IconMoodXd,
  IconUserPlus,
  IconX,
  IconMoodSmileBeam,
  IconClock,
} from "@tabler/icons-react";
import { useCourtOverviewData } from "@/hooks/useCourt";
import { useCreateBooking } from "@/hooks/useBooking";
import { useEmployeeStore } from "@/store/EmployeeStore";
import Loading from "@/components/Loading";
import DatePicker from "@/components/DatePicker";
import { toast } from "sonner";
import { useSocket } from "@/store/SocketContext";

const WALK_IN_CUSTOMER_ID = "684694a0f7a3889835811fa1";

export default function EmployeeManageCourt() {
  const { user } = useEmployeeStore();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [showBookingDialog, setShowBookingDialog] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    phone: "",
    note: "",
  });

  const createBookingMutation = useCreateBooking();
  const { socket } = useSocket();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    console.log("Employee user data:", user);
    console.log(
      "SportCenter ID:",
      user?.sportCenterId?._id || user?.sportCenterId
    );
  }, [user]);

  const sportCenterId = user?.sportCenterId?._id || user?.sportCenterId;

  const formatDateForAPI = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const {
    data: overviewData,
    isLoading,
    isError,
    error,
    refetch,
  } = useCourtOverviewData(sportCenterId, formatDateForAPI(selectedDate), {
    enabled: !!sportCenterId,
    retry: 3,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    console.log("Overview data:", overviewData);
    console.log("Loading:", isLoading);
    console.log("Error:", error);
  }, [overviewData, isLoading, error]);

  const isToday = useMemo(() => {
    const today = new Date();
    return (
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear()
    );
  }, [selectedDate]);

  const isTimeSlotPast = (timeSlot, endTimeSlot) => {
    if (!isToday) return false;

    const [endHour, endMinute] = endTimeSlot.split(":").map(Number);
    const slotEndTime = new Date();
    slotEndTime.setHours(endHour, endMinute, 0, 0);

    return currentTime > slotEndTime;
  };

  const getCurrentTimePosition = (timeSlots) => {
    if (!isToday || timeSlots.length === 0) return null;

    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentTotalMinutes = currentHour * 60 + currentMinute;

    const firstSlot = timeSlots[0];
    const [firstHour, firstMinute] = firstSlot.startTime.split(":").map(Number);
    const firstSlotMinutes = firstHour * 60 + firstMinute;

    if (currentTotalMinutes < firstSlotMinutes) return null;

    const minutesFromStart = currentTotalMinutes - firstSlotMinutes;
    const position = minutesFromStart * 2;

    return position;
  };

  const roundStartTimeDown = (timeString) => {
    const [hour, minute] = timeString.split(":").map(Number);

    if (minute < 30) {
      return `${hour.toString().padStart(2, "0")}:00`;
    } else {
      return `${hour.toString().padStart(2, "0")}:30`;
    }
  };

  const roundEndTimeUp = (timeString) => {
    const [hour, minute] = timeString.split(":").map(Number);

    if (minute === 0) {
      return timeString;
    } else if (minute <= 30) {
      return `${hour.toString().padStart(2, "0")}:30`;
    } else {
      const nextHour = hour + 1;
      return `${nextHour.toString().padStart(2, "0")}:00`;
    }
  };

  const isSlotInBookingRange = (
    slotStartTime,
    slotEndTime,
    bookingStartTime,
    bookingEndTime
  ) => {
    const roundedBookingStart = roundStartTimeDown(bookingStartTime);
    const roundedBookingEnd = roundEndTimeUp(bookingEndTime);

    const toMinutes = (timeStr) => {
      const [hour, minute] = timeStr.split(":").map(Number);
      return hour * 60 + minute;
    };

    const slotStart = toMinutes(slotStartTime);
    const slotEnd = toMinutes(slotEndTime);
    const bookingStart = toMinutes(roundedBookingStart);
    const bookingEnd = toMinutes(roundedBookingEnd);

    const isOverlapping = slotStart >= bookingStart && slotEnd <= bookingEnd;

    if (isOverlapping) {
      console.log("🔍 Slot overlap detected:", {
        slot: `${slotStartTime}-${slotEndTime}`,
        originalBooking: `${bookingStartTime}-${bookingEndTime}`,
        roundedBooking: `${roundedBookingStart}-${roundedBookingEnd}`,
        slotMinutes: `${slotStart}-${slotEnd}`,
        bookingMinutes: `${bookingStart}-${bookingEnd}`,
      });
    }

    return isOverlapping;
  };

  const processedData = useMemo(() => {
    console.log("Processing data with:", { overviewData, selectedDate });

    if (!overviewData?.data) {
      console.log("No overview data available");
      return { timeSlots: [], overview: [] };
    }

    const { courts, bookings, policies } = overviewData.data;

    console.log("Raw data:", {
      courts: courts?.length || 0,
      bookings: bookings?.length || 0,
      policies: policies?.length || 0,
    });

    const selectedDayOfWeek = selectedDate.getDay();

    const generateTimeSlots = (openTime, closeTime) => {
      const slots = [];
      const [openHour, openMinute] = openTime.split(":").map(Number);
      const [closeHour, closeMinute] = closeTime.split(":").map(Number);

      const startMinutes = openHour * 60 + openMinute;
      const endMinutes = closeHour * 60 + closeMinute;

      for (let minutes = startMinutes; minutes < endMinutes; minutes += 30) {
        const hour = Math.floor(minutes / 60);
        const minute = minutes % 60;
        const nextMinutes = minutes + 30;
        const nextHour = Math.floor(nextMinutes / 60);
        const nextMinute = nextMinutes % 60;

        const startTime = `${hour.toString().padStart(2, "0")}:${minute
          .toString()
          .padStart(2, "0")}`;
        const endTime = `${nextHour.toString().padStart(2, "0")}:${nextMinute
          .toString()
          .padStart(2, "0")}`;

        slots.push({
          startTime,
          endTime,
          label: `${startTime} - ${endTime}`,
        });
      }
      return slots;
    };

    const isTimeInRange = (time, startTime, endTime) => {
      const timeMinutes = time
        .split(":")
        .reduce((acc, val, i) => acc + parseInt(val) * (i === 0 ? 60 : 1), 0);
      const startMinutes = startTime
        .split(":")
        .reduce((acc, val, i) => acc + parseInt(val) * (i === 0 ? 60 : 1), 0);
      const endMinutes = endTime
        .split(":")
        .reduce((acc, val, i) => acc + parseInt(val) * (i === 0 ? 60 : 1), 0);

      return timeMinutes >= startMinutes && timeMinutes < endMinutes;
    };

    const getCourtOperatingHours = (court, dayOfWeek) => {
      const operatingHour = court.operatingHour?.find(
        (oh) => oh.dayOfWeek === dayOfWeek
      );
      return operatingHour
        ? { openTime: operatingHour.open, closeTime: operatingHour.close }
        : { openTime: "06:00", closeTime: "22:00" };
    };

    const parseWalkInNote = (note) => {
      if (!note || !note.includes("Khách vãn lai")) return null;

      const nameMatch = note.match(/Tên:\s*([^,]+)/);
      const phoneMatch = note.match(/SĐT:\s*([^,]+)/);
      const noteMatch = note.match(/Ghi chú:\s*(.+)$/);

      return {
        customerName: nameMatch ? nameMatch[1].trim() : "Khách vãn lai",
        customerPhone: phoneMatch ? phoneMatch[1].trim() : null,
        customerNote: noteMatch ? noteMatch[1].trim() : null,
      };
    };

    if (!courts || courts.length === 0) {
      console.log("No courts found");
      return { timeSlots: [], overview: [] };
    }

    const courtsWithHours = courts.map((court) => ({
      ...court,
      ...getCourtOperatingHours(court, selectedDayOfWeek),
    }));

    const globalOpenTime = Math.min(
      ...courtsWithHours.map((court) => {
        const [hour] = court.openTime.split(":").map(Number);
        return hour;
      })
    );

    const globalCloseTime = Math.max(
      ...courtsWithHours.map((court) => {
        const [hour] = court.closeTime.split(":").map(Number);
        return hour;
      })
    );

    const timeSlots = generateTimeSlots(
      `${globalOpenTime.toString().padStart(2, "0")}:00`,
      `${globalCloseTime.toString().padStart(2, "0")}:00`
    );

    const overview = courtsWithHours.map((court) => {
      const courtBookings =
        bookings?.filter(
          (b) =>
            (b.courtId?.toString() === court._id?.toString() ||
              b.courtId === court._id) &&
            b.status !== "cancelled"
        ) || [];

      console.log(`Court ${court.name} bookings:`, courtBookings.length);

      const courtPolicies =
        policies?.filter((p) => {
          const isMatchingCourt =
            p.courtId?.toString() === court._id?.toString() ||
            p.courtId === court._id;
          return isMatchingCourt;
        }) || [];

      const slots = timeSlots.map((slot) => {
        const isCourtOpen = isTimeInRange(
          slot.startTime,
          court.openTime,
          court.closeTime
        );

        const isPast = isTimeSlotPast(slot.startTime, slot.endTime);

        if (!isCourtOpen) {
          return {
            time: slot.startTime,
            endTime: slot.endTime,
            status: "closed",
            price: 0,
            isPast,
            info: {
              type: "closed",
              reason: "Sân đóng cửa",
            },
          };
        }

        const booking = courtBookings.find((b) => {
          return isSlotInBookingRange(
            slot.startTime,
            slot.endTime,
            b.startTime,
            b.endTime
          );
        });

        const policy = courtPolicies.find((p) => {
          const timeMatch = isTimeInRange(
            slot.startTime,
            p.startTime,
            p.endTime
          );
          return timeMatch;
        });

        let status = "available";
        let info = null;
        let price = court.defaultPrice || 0;

        if (policy) {
          if (
            ["WEEKLY_BUSY_SLOT", "SPECIAL_DATE_BUSY"].includes(policy.ruleType)
          ) {
            status = "busy";
            info = {
              type: "policy",
              reason:
                policy.reason || policy.status || "Slot bận theo chính sách",
              policyType: policy.ruleType,
            };
          } else if (
            ["FIXED_WEEKLY_PRICE", "SPECIAL_DATE_PRICE"].includes(
              policy.ruleType
            )
          ) {
            price = policy.price;
          }
        }

        if (booking) {
          const isWalkIn =
            booking.customerId?._id === WALK_IN_CUSTOMER_ID ||
            booking.customerId?.toString() === WALK_IN_CUSTOMER_ID;

          if (isWalkIn) {
            status = "walk-in";
            const walkInInfo = parseWalkInNote(booking.note);
            info = {
              type: "walk-in-booking",
              customer: walkInInfo?.customerName || "Khách vãn lai",
              walkInPhone: walkInInfo?.customerPhone,
              note: walkInInfo?.customerNote,
              bookingId: booking._id,
              status: booking.status,
              price: booking.price || price,
              isWalkIn: true,
              originalStartTime: booking.startTime,
              originalEndTime: booking.endTime,
              roundedStartTime: roundStartTimeDown(booking.startTime),
              roundedEndTime: roundEndTimeUp(booking.endTime),
            };
          } else {
            status = "booked";
            info = {
              type: "booking",
              customer: booking.customerId?.name || "Khách hàng",
              phone: booking.customerId?.phone || "N/A",
              avatar: booking.customerId?.avatarImage,
              bookingId: booking._id,
              status: booking.status,
              price: booking.price || price,
              isWalkIn: false,
              originalStartTime: booking.startTime,
              originalEndTime: booking.endTime,
              roundedStartTime: roundStartTimeDown(booking.startTime),
              roundedEndTime: roundEndTimeUp(booking.endTime),
            };
          }
        }

        return {
          time: slot.startTime,
          endTime: slot.endTime,
          status,
          price,
          isPast,
          info,
          courtId: court._id,
          courtName: court.name,
        };
      });

      return {
        court: {
          _id: court._id,
          name: court.name,
          defaultPrice: court.defaultPrice || 0,
          courtType: court.courtTypeId?.name || "N/A",
          openTime: court.openTime,
          closeTime: court.closeTime,
        },
        slots,
      };
    });

    console.log("Processed overview:", overview.length, "courts");
    return { timeSlots, overview };
  }, [overviewData, selectedDate, currentTime]);

  const groupConsecutiveSlots = (slots) => {
    if (slots.length === 0) return [];

    const sortedSlots = [...slots].sort((a, b) => {
      if (a.courtId !== b.courtId) {
        return a.courtId.localeCompare(b.courtId);
      }
      return a.time.localeCompare(b.time);
    });

    const groups = [];
    let currentGroup = [sortedSlots[0]];

    for (let i = 1; i < sortedSlots.length; i++) {
      const current = sortedSlots[i];
      const previous = sortedSlots[i - 1];

      if (
        current.courtId === previous.courtId &&
        current.time === previous.endTime
      ) {
        currentGroup.push(current);
      } else {
        groups.push(currentGroup);
        currentGroup = [current];
      }
    }
    groups.push(currentGroup);

    return groups.map((group) => ({
      courtId: group[0].courtId,
      courtName: group[0].courtName,
      startTime: group[0].time,
      endTime: group[group.length - 1].endTime,
      slots: group,
      totalPrice: group.reduce((sum, slot) => sum + slot.price, 0),
      slotCount: group.length,
    }));
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const getSlotStatusColor = (status, isSelected = false, isPast = false) => {
    if (isSelected) {
      return "bg-blue-200 text-blue-900 border-blue-300 hover:bg-blue-300";
    }

    switch (status) {
      case "available":
        return "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200";
      case "booked":
        return "bg-green-100 text-green-800 border-green-200 hover:bg-green-200";
      case "walk-in":
        return "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200";
      case "busy":
        return "bg-red-100 text-red-800 border-red-200 hover:bg-red-200";
      case "closed":
        return "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getSlotIcon = (status, isSelected = false, isPast = false) => {
    if (isSelected) {
      return <IconUserPlus size={25} stroke={1} className="text-blue-600" />;
    }

    switch (status) {
      case "available":
        return <IconMoodEmpty size={25} stroke={1} className="text-gray-600" />;
      case "booked":
        return (
          <IconMoodHappy size={25} stroke={1} className="text-green-600" />
        );
      case "walk-in":
        return (
          <IconMoodHappy size={25} stroke={1} className="text-purple-600" />
        );
      case "busy":
        return (
          <IconMoodSadDizzy size={25} stroke={1} className="text-red-600" />
        );
      case "closed":
        return <IconMoodXd size={25} stroke={1} className="text-orange-600" />;
      default:
        return null;
    }
  };

  const handleSlotClick = (slot) => {
    if (slot.status !== "available" || slot.isPast) return;

    const isSelected = selectedSlots.some(
      (s) => s.courtId === slot.courtId && s.time === slot.time
    );

    if (isSelected) {
      setSelectedSlots(
        selectedSlots.filter(
          (s) => !(s.courtId === slot.courtId && s.time === slot.time)
        )
      );
    } else {
      setSelectedSlots([...selectedSlots, slot]);
    }
  };

  const isSlotSelected = (slot) => {
    return selectedSlots.some(
      (s) => s.courtId === slot.courtId && s.time === slot.time
    );
  };

  const handleConfirmBooking = async () => {
    if (!customerInfo.name.trim() || !customerInfo.phone.trim()) {
      toast.error("Vui lòng nhập tên và số điện thoại khách hàng!");
      return;
    }

    try {
      const note = `Khách vãn lai - Tên: ${customerInfo.name}, SĐT: ${
        customerInfo.phone
      }${customerInfo.note ? `, Ghi chú: ${customerInfo.note}` : ""}`;

      const groupedSlots = groupConsecutiveSlots(selectedSlots);

      const bookingPromises = groupedSlots.map((group) => {
        return createBookingMutation.mutateAsync({
          customerId: WALK_IN_CUSTOMER_ID,
          courtId: group.courtId,
          startTime: group.startTime,
          endTime: group.endTime,
          bookingDate: selectedDate.toISOString(),
          price: group.totalPrice,
          note: note,
          status: "confirmed",
        });
      });

      await Promise.all(bookingPromises);

      toast.success(
        `Đã tạo thành công ${groupedSlots.length} booking cho khách vãn lai!`
      );
      setSelectedSlots([]);
      setShowBookingDialog(false);
      setCustomerInfo({ name: "", phone: "", note: "" });
      refetch();
    } catch (error) {
      console.error("Error creating walk-in booking:", error);
      toast.error("Có lỗi xảy ra khi đặt sân. Vui lòng thử lại!");
    }
  };

  const handleCloseDialog = () => {
    setShowBookingDialog(false);
    setCustomerInfo({ name: "", phone: "", note: "" });
  };

  const goToPreviousDay = () => {
    const previousDay = new Date(selectedDate);
    previousDay.setDate(previousDay.getDate() - 1);
    setSelectedDate(previousDay);
    setSelectedSlots([]);
  };

  const goToNextDay = () => {
    const nextDay = new Date(selectedDate);
    nextDay.setDate(nextDay.getDate() + 1);
    setSelectedDate(nextDay);
    setSelectedSlots([]);
  };

  const goToToday = () => {
    setSelectedDate(new Date());
    setSelectedSlots([]);
  };

  const getStatusCounts = () => {
    const counts = {
      available: 0,
      booked: 0,
      "walk-in": 0,
      busy: 0,
      closed: 0,
    };

    processedData.overview.forEach((courtData) => {
      courtData.slots.forEach((slot) => {
        counts[slot.status] = (counts[slot.status] || 0) + 1;
      });
    });

    return counts;
  };

  useEffect(() => {
    if (!socket) return;

    // Xử lý các sự kiện booking mới hoặc cập nhật
    const handleBookingUpdate = () => {
      // Refetch data khi có thay đổi
      refetch();

      // Hiển thị thông báo
      toast.info("Có cập nhật mới về đặt sân!", {
        description: "Dữ liệu đã được cập nhật",
        duration: 3000,
      });
    };

    socket.on("booking_notification", handleBookingUpdate);
    socket.on("booking_updated", handleBookingUpdate);
    socket.on("booking_cancelled", handleBookingUpdate);
    socket.on("booking_completed", handleBookingUpdate);
    socket.on("booking_commented", handleBookingUpdate);

    return () => {
      socket.off("booking_notification", handleBookingUpdate);
      socket.off("booking_updated", handleBookingUpdate);
      socket.off("booking_cancelled", handleBookingUpdate);
      socket.off("booking_completed", handleBookingUpdate);
      socket.off("booking_commented", handleBookingUpdate);
    };
  }, [socket, refetch]);

  if (!user) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconUserPlus size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Chưa đăng nhập
          </h3>
          <p className="text-gray-600 mb-4">
            Vui lòng đăng nhập để sử dụng tính năng này
          </p>
        </div>
      </div>
    );
  }

  if (!sportCenterId) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconSoccerField size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không tìm thấy trung tâm thể thao
          </h3>
          <p className="text-gray-600 mb-4">
            Tài khoản của bạn chưa được gán vào trung tâm thể thao nào
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    console.error("API Error:", error);
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconCalendarEvent size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu tổng quan sân
          </h3>
          <p className="text-gray-600 mb-4">
            {error?.response?.data?.message ||
              error?.message ||
              "Đã xảy ra lỗi khi tải dữ liệu"}
          </p>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">
              Sport Center ID: {sportCenterId}
            </p>
            <p className="text-sm text-gray-500">
              Date: {formatDateForAPI(selectedDate)}
            </p>
          </div>
          <Button
            onClick={() => refetch()}
            className="flex items-center gap-2 mt-4"
          >
            <IconRefresh size={16} />
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  const { timeSlots, overview } = processedData;
  const statusCounts = getStatusCounts();
  const totalPrice = selectedSlots.reduce((sum, slot) => sum + slot.price, 0);
  const groupedBookings = groupConsecutiveSlots(selectedSlots);
  const currentTimePosition = getCurrentTimePosition(timeSlots);

  return (
    <div className="w-full h-full p-4">
      <div className="h-full flex flex-col">
        <div className="flex-shrink-0 mb-6">
          <Card className="shadow-xl">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToPreviousDay}
                    className="flex items-center gap-1"
                  >
                    <IconChevronLeft size={16} />
                    Hôm qua
                  </Button>

                  <div className="flex items-center gap-2">
                    <IconCalendarEvent size={20} className="text-gray-500" />
                    <span className="font-medium text-lg">
                      {formatDate(selectedDate)}
                    </span>
                    {isToday && (
                      <div className="flex items-center border gap-2 ml-4 px-3 py-1 bg-purple-100 border-purple-200 text-black rounded-lg text-sm">
                        <IconClock size={16} />
                        <span>Hiện tại: {formatTime(currentTime)}</span>
                      </div>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToNextDay}
                    className="flex items-center gap-1"
                  >
                    Ngày mai
                    <IconChevronRight size={16} />
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={goToToday}>
                    Hôm nay
                  </Button>

                  <DatePicker
                    value={selectedDate}
                    onValueChange={(date) => {
                      setSelectedDate(date);
                      setSelectedSlots([]);
                    }}
                    placeholder="Chọn ngày"
                    className="w-48 [&>button]:h-9"
                  />

                  <Button
                    variant="outline"
                    onClick={() => refetch()}
                    className="flex items-center gap-2"
                  >
                    <IconRefresh size={16} />
                    Làm mới
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex-shrink-0 mb-4">
          <div className="flex items-center h-10 rounded-xl px-4 justify-between">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-gray-100 border border-gray-200 rounded"></div>
                <span>Trống ({statusCounts.available})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-100 border border-green-200 rounded"></div>
                <span>Đã đặt ({statusCounts.booked})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-purple-100 border border-purple-200 rounded"></div>
                <span>Khách vãn lai ({statusCounts["walk-in"]})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-100 border border-red-200 rounded"></div>
                <span>Bận/Bảo trì ({statusCounts.busy})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-orange-100 border border-orange-200 rounded"></div>
                <span>Đóng cửa ({statusCounts.closed})</span>
              </div>
            </div>

            {selectedSlots.length > 0 && (
              <div className="flex items-center gap-4">
                <div className="text-sm">
                  <div className="flex items-center gap-3 text-black">
                    <IconUserPlus size={16} className="text-black" />
                    <span className="font-medium">
                      Đã chọn {selectedSlots.length} slot
                    </span>
                    <span>(Tổng: {formatCurrency(totalPrice)})</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedSlots([])}
                  >
                    Hủy chọn
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setShowBookingDialog(true)}
                    className="bg-black hover:bg-gray-800"
                  >
                    Đặt sân
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {overview.length === 0 ? (
            <Card className="shadow-xl">
              <CardContent className="p-8 text-center">
                <IconSoccerField
                  size={48}
                  className="mx-auto text-gray-400 mb-4"
                />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Chưa có sân nào
                </h3>
                <p className="text-gray-600">
                  Trung tâm thể thao này chưa có sân nào được tạo.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="border rounded-lg overflow-hidden bg-white shadow-xl relative h-[calc(100vh-270px)]">
              <div className="overflow-auto scrollbar-hide relative h-full">
                <div className="relative">
                  <table className="w-full relative">
                    <thead className="bg-gray-50 sticky top-0 z-40">
                      <tr>
                        <th className="sticky left-0 bg-gray-50 px-3 py-2 text-left text-sm font-medium text-gray-900 border-r min-w-[140px]">
                          Sân
                        </th>
                        {timeSlots.map((slot) => (
                          <th
                            key={slot.startTime}
                            className="px-1 py-2 text-center text-xs font-medium text-gray-900 border-r w-[60px] min-w-[60px] max-w-[60px] bg-gray-50"
                          >
                            <div className="flex flex-col">
                              <span className="font-semibold text-xs">
                                {slot.startTime}
                              </span>
                              <span className="text-gray-400 text-xs">-</span>
                              <span className="font-semibold text-xs">
                                {slot.endTime}
                              </span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {overview.map((courtData) => (
                        <tr
                          key={courtData.court._id}
                          className="hover:bg-gray-50"
                        >
                          <td className="sticky left-0 bg-white px-3 py-2 border-r z-30 w-[140px] min-w-[140px] max-w-[140px]">
                            <div className="flex flex-col">
                              <span className="font-medium text-gray-900 text-sm">
                                {courtData.court.name}
                              </span>
                              <span className="text-xs text-gray-500">
                                {courtData.court.openTime} -{" "}
                                {courtData.court.closeTime}
                              </span>
                            </div>
                          </td>
                          {courtData.slots.map((slot) => {
                            const isSelected = isSlotSelected(slot);
                            return (
                              <td
                                key={slot.time}
                                className="px-0.5 py-1 border-r relative w-[60px] min-w-[60px] max-w-[60px] z-10"
                              >
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div
                                        className={`
                                          h-12 w-full rounded border transition-all duration-200
                                          flex flex-col items-center justify-center text-xs
                                          ${
                                            slot.status === "available" &&
                                            !slot.isPast
                                              ? "cursor-pointer"
                                              : "cursor-not-allowed"
                                          }
                                          ${getSlotStatusColor(
                                            slot.status,
                                            isSelected,
                                            slot.isPast
                                          )}
                                        `}
                                        onClick={() => handleSlotClick(slot)}
                                      >
                                        <div className="flex flex-col items-center">
                                          {getSlotIcon(
                                            slot.status,
                                            isSelected,
                                            slot.isPast
                                          )}
                                        </div>
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">
                                      <div className="p-3 max-w-xs">
                                        <div className="font-medium mb-2 text-white">
                                          {courtData.court.name}
                                        </div>
                                        <div className="font-medium mb-2">
                                          {slot.time} - {slot.endTime}
                                        </div>

                                        {slot.isPast &&
                                          slot.status === "available" && (
                                            <div className="text-red-200 text-xs mb-2">
                                              ⏰ Thời gian đã qua
                                            </div>
                                          )}

                                        {slot.status === "available" &&
                                          !slot.isPast && (
                                            <div className="space-y-1">
                                              <div>
                                                Giá:{" "}
                                                {formatCurrency(slot.price)}
                                              </div>
                                              {isSelected && (
                                                <div className="text-blue-200">
                                                  ✓ Đã chọn - Click để bỏ chọn
                                                </div>
                                              )}
                                              {!isSelected && (
                                                <div className="text-gray-200">
                                                  Click để chọn đặt sân
                                                </div>
                                              )}
                                            </div>
                                          )}

                                        {(slot.status === "booked" ||
                                          slot.status === "walk-in") &&
                                          slot.info && (
                                            <div className="space-y-1">
                                              {slot.info.isWalkIn ? (
                                                <>
                                                  <div className="text-white text-xs font-medium">
                                                    Khách vãn lai
                                                  </div>
                                                  <div>
                                                    Tên:{" "}
                                                    <span className="font-medium">
                                                      {slot.info.customer}
                                                    </span>
                                                  </div>
                                                  {slot.info.walkInPhone && (
                                                    <div>
                                                      SĐT:{" "}
                                                      <span className="font-medium">
                                                        {slot.info.walkInPhone}
                                                      </span>
                                                    </div>
                                                  )}
                                                  {slot.info.note && (
                                                    <div>
                                                      Ghi chú:{" "}
                                                      <span className="font-medium">
                                                        {slot.info.note}
                                                      </span>
                                                    </div>
                                                  )}
                                                  {/* Hiển thị thời gian gốc nếu khác với thời gian làm tròn */}
                                                  {(slot.info
                                                    .originalStartTime !==
                                                    slot.info
                                                      .roundedStartTime ||
                                                    slot.info
                                                      .originalEndTime !==
                                                      slot.info
                                                        .roundedEndTime) && (
                                                    <div className="text-xs text-gray-300">
                                                      Thời gian thực:{" "}
                                                      {
                                                        slot.info
                                                          .originalStartTime
                                                      }{" "}
                                                      -{" "}
                                                      {
                                                        slot.info
                                                          .originalEndTime
                                                      }
                                                    </div>
                                                  )}
                                                  <div>
                                                    Giá:{" "}
                                                    <span className="font-medium">
                                                      {formatCurrency(
                                                        slot.info.price
                                                      )}
                                                    </span>
                                                  </div>
                                                </>
                                              ) : (
                                                <>
                                                  <div>
                                                    Khách hàng:{" "}
                                                    <span className="font-medium">
                                                      {slot.info.customer}
                                                    </span>
                                                  </div>
                                                  <div>
                                                    SĐT:{" "}
                                                    <span className="font-medium">
                                                      {slot.info.phone}
                                                    </span>
                                                  </div>
                                                  {/* Hiển thị trạng thái booking */}
                                                  <div>
                                                    Trạng thái:{" "}
                                                    <span className="font-medium">
                                                      {slot.info.status ===
                                                      "commented"
                                                        ? "Đã đánh giá"
                                                        : slot.info.status ===
                                                          "completed"
                                                        ? "Đã hoàn thành"
                                                        : slot.info.status ===
                                                          "paid"
                                                        ? "Đã thanh toán"
                                                        : slot.info.status ===
                                                          "confirmed"
                                                        ? "Đã xác nhận"
                                                        : slot.info.status ===
                                                          "pending"
                                                        ? "Chờ xác nhận"
                                                        : slot.info.status}
                                                    </span>
                                                  </div>
                                                  {/* Hiển thị thời gian gốc nếu khác với thời gian làm tròn */}
                                                  {(slot.info
                                                    .originalStartTime !==
                                                    slot.info
                                                      .roundedStartTime ||
                                                    slot.info
                                                      .originalEndTime !==
                                                      slot.info
                                                        .roundedEndTime) && (
                                                    <div className="text-xs text-gray-300">
                                                      Thời gian thực:{" "}
                                                      {
                                                        slot.info
                                                          .originalStartTime
                                                      }{" "}
                                                      -{" "}
                                                      {
                                                        slot.info
                                                          .originalEndTime
                                                      }
                                                    </div>
                                                  )}
                                                  <div>
                                                    Giá:{" "}
                                                    <span className="font-medium">
                                                      {formatCurrency(
                                                        slot.info.price
                                                      )}
                                                    </span>
                                                  </div>
                                                </>
                                              )}
                                            </div>
                                          )}

                                        {slot.status === "busy" &&
                                          slot.info && (
                                            <div className="space-y-1">
                                              <div>
                                                Lý do: {slot.info.reason}
                                              </div>
                                            </div>
                                          )}

                                        {slot.status === "closed" &&
                                          slot.info && (
                                            <div className="space-y-1">
                                              <div>
                                                Lý do: {slot.info.reason}
                                              </div>
                                            </div>
                                          )}
                                      </div>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {currentTimePosition && (
                    <>
                      <div
                        className="absolute bg-black bg-opacity-20 z-20 pointer-events-none"
                        style={{
                          left: `140px`,
                          width: `${currentTimePosition}px`,
                          top: 0,
                          bottom: 0,
                          height: "100%",
                        }}
                      />
                      <div
                        className="absolute w-0.5 bg-black z-30 pointer-events-none"
                        style={{
                          left: `${140 + currentTimePosition}px`,
                          top: 0,
                          bottom: 0,
                          height: "100%",
                        }}
                      >
                        <div className="sticky top-0 z-20">
                          <div className="absolute -top-1 -left-1.5 w-3 h-3 bg-black rounded-full mt-16"></div>
                          <div className="absolute -top-7 -left-6 bg-black text-white text-xs px-1.5 py-0.5 rounded whitespace-nowrap text-center min-w-[48px]">
                            {formatTime(currentTime)}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <Dialog open={showBookingDialog} onOpenChange={handleCloseDialog}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Đặt sân cho khách vãn lai</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">
                  Sẽ tạo {groupedBookings.length} booking từ{" "}
                  {selectedSlots.length} slot đã chọn
                </Label>
                <div className="mt-2 space-y-2 max-h-32 overflow-y-auto">
                  {groupedBookings.map((group, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded border"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm">
                          {group.courtName}
                        </div>
                        <div className="text-xs text-gray-600">
                          {group.startTime} - {group.endTime} ({group.slotCount}{" "}
                          slot) • {formatCurrency(group.totalPrice)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {selectedSlots.length > 0 && (
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-medium">
                      Tổng tiền: {formatCurrency(totalPrice)}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedSlots([])}
                    >
                      Xóa tất cả
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="name" className="text-sm font-medium">
                    Tên khách hàng *
                  </Label>
                  <Input
                    id="name"
                    value={customerInfo.name}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, name: e.target.value })
                    }
                    placeholder="Nhập tên khách hàng"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="phone" className="text-sm font-medium">
                    Số điện thoại *
                  </Label>
                  <Input
                    id="phone"
                    value={customerInfo.phone}
                    onChange={(e) =>
                      setCustomerInfo({
                        ...customerInfo,
                        phone: e.target.value,
                      })
                    }
                    placeholder="Nhập số điện thoại"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="note" className="text-sm font-medium">
                    Ghi chú thêm
                  </Label>
                  <Textarea
                    id="note"
                    value={customerInfo.note}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, note: e.target.value })
                    }
                    placeholder="Ghi chú thêm (tùy chọn)"
                    className="mt-1"
                    rows={3}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleCloseDialog}>
                Hủy
              </Button>
              <Button
                onClick={handleConfirmBooking}
                disabled={
                  !customerInfo.name.trim() ||
                  !customerInfo.phone.trim() ||
                  selectedSlots.length === 0 ||
                  createBookingMutation.isPending
                }
              >
                {createBookingMutation.isPending
                  ? "Đang đặt..."
                  : `Tạo ${groupedBookings.length} booking`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
