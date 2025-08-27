import { useState, useMemo, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  IconReceipt,
  IconPlus,
  IconMinus,
  IconTrash,
  IconClock,
  IconSoccerField,
  IconSearch,
  IconPrinter,
  IconCalendarEvent,
  IconRefresh,
  IconCheck,
  IconUser,
  IconPhone,
  IconPackage,
  IconCategory,
  IconList,
  IconPlayerPlay,
  IconPlayerStop,
  IconEye,
  IconTrophy,
  IconBallBasketball,
  IconBallTennis,
  IconBallVolleyball,
  IconCurrencyDong,
} from "@tabler/icons-react";
import { useEmployeeStore } from "@/store/EmployeeStore";
import { useCourtOverviewData } from "@/hooks/useCourt";
import { useServiceCategoriesBySportCenter } from "@/hooks/useServiceCategory";
import { useServices } from "@/hooks/useService";
import {
  useCreateInvoice,
  usePrintInvoice,
  useCreateServiceInvoice,
} from "@/hooks/useInvoice";
import { invoiceService } from "@/services/invoice.service";
import DatePicker from "@/components/DatePicker";
import { toast } from "sonner";
import Loading from "@/components/Loading";
import { useReactToPrint } from "react-to-print";
import InvoicePrintTemplate from "@/components/InvoicePrintTemplate";
import InvoiceHistoryDialog from "@/components/employee/InvoiceHistoryDialog";
import {
  useUpdateBookingStatus,
  useCreateWalkInBooking,
  useUpdateBooking,
} from "@/hooks/useBooking";

export default function EmployeeManageInvoice() {
  const { user } = useEmployeeStore();
  const createInvoiceMutation = useCreateInvoice();
  const printInvoiceMutation = usePrintInvoice();
  const createServiceInvoiceMutation = useCreateServiceInvoice();
  const updateBookingStatusMutation = useUpdateBookingStatus();
  const createWalkInBookingMutation = useCreateWalkInBooking();
  const updateBookingMutation = useUpdateBooking();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("court-invoice");
  const [currentTime, setCurrentTime] = useState(new Date());

  const [showServiceSelector, setShowServiceSelector] = useState(false);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [createdInvoiceId, setCreatedInvoiceId] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const [showInvoiceHistory, setShowInvoiceHistory] = useState(false);
  const [showNoShowDialog, setShowNoShowDialog] = useState(false);

  const [showReservationDialog, setShowReservationDialog] = useState(false);
  const [reservationDuration, setReservationDuration] = useState(30); // Mặc định 30 phút

  const printRef = useRef();

  const [invoicesByCourtId, setInvoicesByCourtId] = useState(() => {
    const saved = localStorage.getItem("employee-invoices");
    return saved ? JSON.parse(saved) : {};
  });

  const [currentInvoice, setCurrentInvoice] = useState({
    type: "booking",
    bookingId: null,
    customerId: null,
    customerInfo: {
      name: "",
      phone: "",
      email: "",
    },
    courtId: null,
    services: [],
    startTime: null,
    endTime: null,
    checkInTime: null,
    checkOutTime: null,
    totalAmount: 0,
    note: "",
  });

  useEffect(() => {
    localStorage.setItem(
      "employee-invoices",
      JSON.stringify(invoicesByCourtId)
    );
  }, [invoicesByCourtId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      const handleBeforeUnload = () => {
        const now = Date.now();
        localStorage.setItem("invoice-timestamp", now.toString());
      };

      window.addEventListener("beforeunload", handleBeforeUnload);
      return () =>
        window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Hóa đơn thanh toán",
    onAfterPrint: () => {
      setInvoiceData(null);
    },
  });

  const sportCenterId = user?.sportCenterId?._id || user?.sportCenterId;

  function formatDateForAPI(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const {
    data: overviewData,
    isLoading: overviewLoading,
    error: overviewError,
    refetch: refetchOverview,
  } = useCourtOverviewData(sportCenterId, formatDateForAPI(selectedDate), {
    enabled: !!sportCenterId,
  });

  const {
    data: categoriesResponse,
    isLoading: categoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useServiceCategoriesBySportCenter(sportCenterId, {
    enabled: !!sportCenterId,
  });

  const {
    data: allServicesResponse,
    isLoading: allServicesLoading,
    error: allServicesError,
    refetch: refetchServices,
  } = useServices({
    enabled: !!sportCenterId,
  });

  const courts = overviewData?.data?.courts || [];
  const bookings = overviewData?.data?.bookings || [];
  const categories = categoriesResponse?.data || [];
  const allServices = allServicesResponse?.data || [];

  const getInvoiceForCourt = (courtId) => {
    return invoicesByCourtId[courtId] || null;
  };

  const updateInvoiceForCourt = (courtId, updates) => {
    setInvoicesByCourtId((prev) => ({
      ...prev,
      [courtId]: {
        ...prev[courtId],
        ...updates,
      },
    }));
  };

  const createInvoiceForCourt = (courtId, invoiceData) => {
    setInvoicesByCourtId((prev) => ({
      ...prev,
      [courtId]: invoiceData,
    }));
  };

  const removeInvoiceForCourt = (courtId) => {
    setInvoicesByCourtId((prev) => {
      const newState = { ...prev };
      delete newState[courtId];
      return newState;
    });
  };

  const services = useMemo(() => {
    if (!sportCenterId || !categories.length || !allServices.length) return [];

    let filtered = allServices.filter((service) => {
      return (
        service.serviceCategoryId?.sportCenterId?._id === sportCenterId ||
        categories.some((cat) => cat._id === service.serviceCategoryId?._id)
      );
    });

    if (searchTerm) {
      filtered = filtered.filter((service) =>
        service.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter(
        (service) => service.serviceCategoryId?._id === selectedCategory
      );
    }

    return filtered;
  }, [allServices, categories, sportCenterId, searchTerm, selectedCategory]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatTime = (date) => {
    if (!date) return "--:--";

    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return "--:--";

    return dateObj.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date) => {
    if (!date) return "--/--/----";

    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return "--/--/----";

    return dateObj.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getCurrentPrice = (court) => {
    const now = currentTime;
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;

    if (court.timeSlotPolicy && court.timeSlotPolicy.length > 0) {
      const applicablePolicy = court.timeSlotPolicy.find((policy) => {
        if (!policy.isActive) return false;

        const [startHour, startMin] = policy.startTime.split(":").map(Number);
        const [endHour, endMin] = policy.endTime.split(":").map(Number);

        const policyStartInMinutes = startHour * 60 + startMin;
        const policyEndInMinutes = endHour * 60 + endMin;

        return (
          currentTimeInMinutes >= policyStartInMinutes &&
          currentTimeInMinutes < policyEndInMinutes
        );
      });

      if (applicablePolicy) {
        return applicablePolicy.price;
      }
    }

    return court.defaultPrice;
  };

  const getCourtIcon = (court) => {
    const imageIcon = court.courtTypeId?.imageIcon;

    if (imageIcon) {
      return (
        <img
          src={imageIcon}
          alt={court.courtTypeId?.name || court.name}
          className="w-5 h-5 object-contain"
        />
      );
    }

    const sportType =
      court.courtTypeId?.name?.toLowerCase() ||
      court.sportType?.toLowerCase() ||
      "";
    if (sportType.includes("bóng đá") || sportType.includes("football")) {
      return <IconSoccerField size={20} className="text-green-600" />;
    } else if (
      sportType.includes("bóng rổ") ||
      sportType.includes("basketball")
    ) {
      return <IconBallBasketball size={20} className="text-orange-600" />;
    } else if (sportType.includes("tennis")) {
      return <IconBallTennis size={20} className="text-yellow-600" />;
    } else if (
      sportType.includes("bóng chuyền") ||
      sportType.includes("volleyball")
    ) {
      return <IconBallVolleyball size={20} className="text-blue-600" />;
    } else {
      return <IconTrophy size={20} className="text-purple-600" />;
    }
  };

  const getCurrentBooking = (courtId) => {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    return bookings.find((booking) => {
      if (booking.courtId !== courtId && booking.courtId?._id !== courtId)
        return false;
      if (booking.status === "no-show") return false;
      if (booking.status === "paid") return false;
      if (booking.status === "cancelled") return false;

      const [startHour, startMin] = booking.startTime.split(":").map(Number);
      const [endHour, endMin] = booking.endTime.split(":").map(Number);
      const startTime = startHour * 60 + startMin;
      const endTime = endHour * 60 + endMin;

      return currentTime >= startTime && currentTime <= endTime;
    });
  };

  const calculateWalkInPrice = (courtId, checkInTime, checkOutTime) => {
    if (!checkInTime || !checkOutTime) return 0;

    const court = courts.find((c) => c._id === courtId);
    if (!court) return 0;

    const checkIn = new Date(checkInTime);
    const checkOut = new Date(checkOutTime);

    const durationMs = checkOut - checkIn;
    const durationMinutes = Math.ceil(durationMs / (1000 * 60));

    if (durationMinutes <= 0) return 0;

    let totalPrice = 0;
    let currentTime = new Date(checkIn);

    for (let minute = 0; minute < durationMinutes; minute++) {
      const currentHour = currentTime.getHours();
      const currentMinute = currentTime.getMinutes();
      const currentTimeInMinutes = currentHour * 60 + currentMinute;

      let hourlyRate = court.defaultPrice;

      if (court.timeSlotPolicy && court.timeSlotPolicy.length > 0) {
        const applicablePolicy = court.timeSlotPolicy.find((policy) => {
          if (!policy.isActive) return false;

          const [startHour, startMin] = policy.startTime.split(":").map(Number);
          const [endHour, endMin] = policy.endTime.split(":").map(Number);

          const policyStartInMinutes = startHour * 60 + startMin;
          const policyEndInMinutes = endHour * 60 + endMin;

          return (
            currentTimeInMinutes >= policyStartInMinutes &&
            currentTimeInMinutes < policyEndInMinutes
          );
        });

        if (applicablePolicy) {
          hourlyRate = applicablePolicy.price;
        }
      }

      totalPrice += hourlyRate / 30;
      currentTime.setMinutes(currentTime.getMinutes() + 1);
    }

    return Math.round(totalPrice);
  };

  const calculateWalkInDetails = (courtId, checkInTime, checkOutTime) => {
    if (!checkInTime || !checkOutTime) return { total: 0, details: "" };

    const court = courts.find((c) => c._id === courtId);
    if (!court) return { total: 0, details: "" };

    const checkIn = new Date(checkInTime);
    const checkOut = new Date(checkOutTime);

    const durationMs = checkOut - checkIn;
    const durationMinutes = Math.ceil(durationMs / (1000 * 60));

    if (durationMinutes <= 0) return { total: 0, details: "" };

    let totalPrice = 0;
    let details = [];
    let currentTime = new Date(checkIn);
    let currentSlot = 1;

    const SLOT_DURATION = 30;

    while (currentTime < checkOut) {
      const slotStartMinute =
        Math.floor(currentTime.getMinutes() / SLOT_DURATION) * SLOT_DURATION;
      const slotStart = new Date(currentTime);
      slotStart.setMinutes(slotStartMinute, 0, 0);

      const slotEnd = new Date(slotStart);
      slotEnd.setMinutes(slotStart.getMinutes() + SLOT_DURATION);

      if (currentTime >= slotEnd) {
        currentTime = new Date(slotEnd);
        continue;
      }

      const actualStart = currentTime > slotStart ? currentTime : slotStart;
      const actualEnd = checkOut < slotEnd ? checkOut : slotEnd;

      const actualDurationMs = actualEnd - actualStart;
      const actualDurationMinutes = Math.ceil(actualDurationMs / (1000 * 60));

      if (actualDurationMinutes <= 0) {
        currentTime = new Date(slotEnd);
        continue;
      }

      const slotHour = slotStart.getHours();
      const slotMinute = slotStart.getMinutes();
      const slotTimeInMinutes = slotHour * 60 + slotMinute;

      let slotPrice = court.defaultPrice; // Giá mặc định cho 1 slot (30 phút)

      if (court.timeSlotPolicy && court.timeSlotPolicy.length > 0) {
        const applicablePolicy = court.timeSlotPolicy.find((policy) => {
          if (!policy.isActive) return false;

          const [startHour, startMin] = policy.startTime.split(":").map(Number);
          const [endHour, endMin] = policy.endTime.split(":").map(Number);

          const policyStartInMinutes = startHour * 60 + startMin;
          const policyEndInMinutes = endHour * 60 + endMin;

          return (
            slotTimeInMinutes >= policyStartInMinutes &&
            slotTimeInMinutes < policyEndInMinutes
          );
        });

        if (applicablePolicy) {
          slotPrice = applicablePolicy.price;
        }
      }

      const actualSlotPrice =
        (slotPrice * actualDurationMinutes) / SLOT_DURATION;

      totalPrice += actualSlotPrice;

      const slotStartStr = slotStart.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const slotEndStr = slotEnd.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });

      const actualStartStr = actualStart.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const actualEndStr = actualEnd.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });

      details.push(
        `Slot ${currentSlot}: ${slotStartStr}-${slotEndStr} (${formatCurrency(
          slotPrice
        )}/30') - Sử dụng: ${actualStartStr}-${actualEndStr} (${actualDurationMinutes}') = ${Math.round(
          actualSlotPrice
        ).toLocaleString()}đ`
      );

      currentTime = new Date(slotEnd);
      currentSlot++;
    }

    return {
      total: Math.round(totalPrice),
      details: details.join("; "),
    };
  };

  const calculateInvoiceTotal = () => {
    if (activeTab === "service-invoice") {
      let total = 0;
      currentInvoice.services.forEach((service) => {
        total += service.price * service.quantity;
      });
      return total;
    }

    if (!selectedCourt) return 0;

    const invoice = getInvoiceForCourt(selectedCourt._id) || currentInvoice;
    let total = 0;

    if (invoice.type === "booking" && invoice.bookingId) {
      // Trường hợp 3: Hóa đơn booking - LUÔN tính theo giá booking cố định
      const booking = bookings.find((b) => b._id === invoice.bookingId);
      total = booking?.price || 0;

      // KHÔNG tính lại theo check-in/check-out cho booking
    } else if (invoice.type === "walk-in") {
      // Trường hợp 2: Hóa đơn walk-in - tính theo thời gian thực tế
      if (invoice.checkInTime && invoice.checkOutTime) {
        const walkInPrice = calculateWalkInPrice(
          invoice.courtId,
          invoice.checkInTime,
          invoice.checkOutTime
        );
        total = walkInPrice;
      }
    }

    // Cộng thêm giá dịch vụ cho cả booking và walk-in
    invoice.services.forEach((service) => {
      total += service.price * service.quantity;
    });

    return total;
  };

  const handleCourtClick = (court) => {
    setSelectedCourt(court);

    let existingInvoice = getInvoiceForCourt(court._id);
    const currentBooking = getCurrentBooking(court._id);

    if (!existingInvoice) {
      // Tạo invoice mới - giữ nguyên logic cũ
      const newInvoice = currentBooking
        ? {
            type: "booking",
            bookingId: currentBooking._id,
            customerId: currentBooking.customerId?._id,
            customerInfo: {
              name: currentBooking.customerId?.name || "",
              phone: currentBooking.customerId?.phone || "",
              email: currentBooking.customerId?.email || "",
            },
            courtId: court._id,
            services: [],
            startTime: currentBooking.startTime,
            endTime: currentBooking.endTime,
            checkInTime: null,
            checkOutTime: null,
            totalAmount: currentBooking.price || 0,
            note: "",
          }
        : {
            type: "walk-in",
            bookingId: null,
            customerId: null,
            customerInfo: {
              name: "",
              phone: "",
              email: "",
            },
            courtId: court._id,
            services: [],
            startTime: null,
            endTime: null,
            checkInTime: null,
            checkOutTime: null,
            totalAmount: 0,
            note: "",
          };

      createInvoiceForCourt(court._id, newInvoice);
      existingInvoice = newInvoice;
    } else {
      // ✅ SỬA LOGIC CẬP NHẬT - BẢO TOÀN DỮ LIỆU QUAN TRỌNG
      const hasCheckedIn = existingInvoice.checkInTime;
      const hasCheckedOut = existingInvoice.checkOutTime;

      console.log("🔍 Existing invoice state:", {
        type: existingInvoice.type,
        hasCheckedIn: !!hasCheckedIn,
        hasCheckedOut: !!hasCheckedOut,
        bookingId: existingInvoice.bookingId,
      });

      // Nếu đã check-in, KHÔNG thay đổi type và bảo toàn dữ liệu
      if (hasCheckedIn) {
        console.log("✅ Đã check-in - Bảo toàn trạng thái hiện tại");
        // Chỉ cập nhật thông tin khách hàng nếu có booking mới
        if (currentBooking && existingInvoice.type === "booking") {
          const updatedInvoice = {
            ...existingInvoice, // Giữ nguyên tất cả dữ liệu cũ
            customerInfo: {
              name:
                currentBooking.customerId?.name ||
                existingInvoice.customerInfo.name,
              phone:
                currentBooking.customerId?.phone ||
                existingInvoice.customerInfo.phone,
              email:
                currentBooking.customerId?.email ||
                existingInvoice.customerInfo.email,
            },
            // Không thay đổi checkInTime, checkOutTime, type
          };
          updateInvoiceForCourt(court._id, updatedInvoice);
          existingInvoice = updatedInvoice;
        }
      } else {
        // Chưa check-in - có thể cập nhật type dựa trên booking
        if (currentBooking) {
          // Có booking - cập nhật thành booking type
          const updatedInvoice = {
            ...existingInvoice,
            type: "booking",
            bookingId: currentBooking._id,
            customerId: currentBooking.customerId?._id,
            customerInfo: {
              name: currentBooking.customerId?.name || "",
              phone: currentBooking.customerId?.phone || "",
              email: currentBooking.customerId?.email || "",
            },
            startTime: currentBooking.startTime,
            endTime: currentBooking.endTime,
            totalAmount: currentBooking.price || 0,
          };

          updateInvoiceForCourt(court._id, updatedInvoice);
          existingInvoice = updatedInvoice;
        } else {
          // Không có booking - cập nhật thành walk-in type
          const updatedInvoice = {
            ...existingInvoice,
            type: "walk-in",
            bookingId: null,
            customerId: null,
            startTime: null,
            endTime: null,
            totalAmount: 0,
          };

          updateInvoiceForCourt(court._id, updatedInvoice);
          existingInvoice = updatedInvoice;
        }
      }
    }

    console.log("🔍 Final invoice after click:", {
      type: existingInvoice.type,
      checkInTime: existingInvoice.checkInTime,
      checkOutTime: existingInvoice.checkOutTime,
      bookingId: existingInvoice.bookingId,
    });

    setCurrentInvoice({ ...existingInvoice });
    setActiveTab("court-invoice");
  };

  const handleCustomerInfoChange = (field, value) => {
    if (!selectedCourt) return;

    const updates = {
      customerInfo: {
        ...getInvoiceForCourt(selectedCourt._id)?.customerInfo,
        [field]: value,
      },
    };

    updateInvoiceForCourt(selectedCourt._id, updates);
    setCurrentInvoice((prev) => ({
      ...prev,
      customerInfo: {
        ...prev.customerInfo,
        [field]: value,
      },
    }));
  };

  const handleAddService = (service) => {
    if (activeTab === "service-invoice") {
      const existingService = currentInvoice.services.find(
        (s) => s._id === service._id
      );

      const updatedServices = existingService
        ? currentInvoice.services.map((s) =>
            s._id === service._id ? { ...s, quantity: s.quantity + 1 } : s
          )
        : [...currentInvoice.services, { ...service, quantity: 1 }];

      setCurrentInvoice((prev) => ({
        ...prev,
        services: updatedServices,
      }));
      return;
    }

    if (!selectedCourt) return;

    const currentInvoiceData = getInvoiceForCourt(selectedCourt._id);
    if (!currentInvoiceData) return;

    const existingService = currentInvoiceData.services.find(
      (s) => s._id === service._id
    );

    const updatedServices = existingService
      ? currentInvoiceData.services.map((s) =>
          s._id === service._id ? { ...s, quantity: s.quantity + 1 } : s
        )
      : [...currentInvoiceData.services, { ...service, quantity: 1 }];

    const updatedInvoice = {
      ...currentInvoiceData,
      services: updatedServices,
    };

    updateInvoiceForCourt(selectedCourt._id, { services: updatedServices });
    setCurrentInvoice(updatedInvoice);
  };

  const handleUpdateServiceQuantity = (serviceId, quantity) => {
    if (activeTab === "service-invoice") {
      if (quantity <= 0) {
        const updatedServices = currentInvoice.services.filter(
          (s) => s._id !== serviceId
        );
        setCurrentInvoice((prev) => ({ ...prev, services: updatedServices }));
        return;
      }

      const updatedServices = currentInvoice.services.map((s) =>
        s._id === serviceId ? { ...s, quantity } : s
      );
      setCurrentInvoice((prev) => ({ ...prev, services: updatedServices }));
      return;
    }

    if (!selectedCourt) return;

    if (quantity <= 0) {
      handleRemoveService(serviceId);
      return;
    }

    const currentInvoiceData = getInvoiceForCourt(selectedCourt._id);
    if (!currentInvoiceData) return;

    const updatedServices = currentInvoiceData.services.map((s) =>
      s._id === serviceId ? { ...s, quantity } : s
    );

    updateInvoiceForCourt(selectedCourt._id, { services: updatedServices });
    setCurrentInvoice((prev) => ({ ...prev, services: updatedServices }));
  };

  const handleRemoveService = (serviceId) => {
    if (activeTab === "service-invoice") {
      const updatedServices = currentInvoice.services.filter(
        (s) => s._id !== serviceId
      );
      setCurrentInvoice((prev) => ({ ...prev, services: updatedServices }));
      return;
    }

    if (!selectedCourt) return;

    const currentInvoiceData = getInvoiceForCourt(selectedCourt._id);
    if (!currentInvoiceData) return;

    const updatedServices = currentInvoiceData.services.filter(
      (s) => s._id !== serviceId
    );

    updateInvoiceForCourt(selectedCourt._id, { services: updatedServices });
    setCurrentInvoice((prev) => ({ ...prev, services: updatedServices }));
  };

  // Thay đổi hàm handleCheckIn - chỉ mở dialog cho walk-in
  const handleCheckIn = async () => {
    if (!selectedCourt) return;
    const now = new Date();

    if (currentInvoice.type === "walk-in") {
      // ✅ CHỈ MỞ DIALOG - KHÔNG TẠO BOOKING
      setShowReservationDialog(true);
    } else {
      // Booking bình thường - giữ nguyên logic cũ
      const updates = { checkInTime: now };
      updateInvoiceForCourt(selectedCourt._id, updates);
      setCurrentInvoice((prev) => ({ ...prev, ...updates }));
    }
  };

  // ✅ THÊM HÀM MỚI - XỬ LÝ SAU KHI CHỌN THỜI GIAN
  const handleConfirmReservation = async () => {
    if (!selectedCourt) return;

    try {
      const now = new Date();

      // Tính endTime dựa trên thời gian giữ chỗ đã chọn
      const endTime = new Date(now.getTime() + reservationDuration * 60 * 1000);

      const bookingData = {
        customerId: "684694a0f7a3889835811fa1", // ID khách vãng lai cố định
        courtId: selectedCourt._id,
        startTime: now.toTimeString().slice(0, 5),
        endTime: endTime.toTimeString().slice(0, 5), // ✅ THÊM endTime từ thời gian giữ chỗ
        bookingDate: formatDateForAPI(now),
        price: 0,
        note: `Walk-in booking - ${
          currentInvoice.customerInfo.name || "Khách vãng lai"
        } - ${
          currentInvoice.customerInfo.phone || ""
        } - Giữ chỗ: ${reservationDuration}phút`,
        status: "confirmed",
      };

      const response = await createWalkInBookingMutation.mutateAsync(
        bookingData
      );
      const createdBooking = response.data;

      const updates = {
        checkInTime: now,
        bookingId: createdBooking._id,
      };

      updateInvoiceForCourt(selectedCourt._id, updates);
      setCurrentInvoice((prev) => ({ ...prev, ...updates }));

      await refetchOverview();

      // ✅ ĐÓNG DIALOG VÀ RESET
      setShowReservationDialog(false);
      setReservationDuration(30);

      toast.success("Đã tạo booking và check-in thành công!");
    } catch (error) {
      console.error("Error creating walk-in booking:", error);
      // toast.error("Có lỗi xảy ra khi tạo booking!");
    }
  };

  const handleCheckOut = async () => {
    if (!selectedCourt) return;

    const currentInvoiceData = getInvoiceForCourt(selectedCourt._id);
    if (!currentInvoiceData) {
      toast.error("Không tìm thấy dữ liệu hóa đơn!");
      return;
    }

    // ✅ KIỂM TRA TÍNH HỢP LỆ CỦA DỮ LIỆU
    if (!currentInvoiceData.checkInTime) {
      toast.error("Chưa có thời gian check-in!");
      return;
    }

    if (currentInvoiceData.checkOutTime) {
      toast.warning("Đã check-out rồi!");
      return;
    }

    const now = new Date();

    try {
      console.log("🔍 [handleCheckOut] Processing checkout:", {
        type: currentInvoiceData.type,
        bookingId: currentInvoiceData.bookingId,
        checkInTime: currentInvoiceData.checkInTime,
        courtId: currentInvoiceData.courtId,
      });

      if (currentInvoiceData.bookingId) {
        if (currentInvoiceData.type === "walk-in") {
          // Walk-in: tính lại giá theo thời gian thực tế
          const walkInDetails = calculateWalkInDetails(
            currentInvoiceData.courtId,
            currentInvoiceData.checkInTime,
            now
          );

          const bookingUpdateData = {
            endTime: now.toTimeString().slice(0, 5),
            price: walkInDetails.total,
            status: "completed",
          };

          console.log("🔍 [handleCheckOut] Walk-in update:", bookingUpdateData);

          await updateBookingMutation.mutateAsync({
            id: currentInvoiceData.bookingId,
            ...bookingUpdateData,
          });
        } else if (currentInvoiceData.type === "booking") {
          // Booking: chỉ cập nhật status
          const bookingUpdateData = {
            status: "completed",
          };

          console.log("🔍 [handleCheckOut] Booking update:", bookingUpdateData);

          await updateBookingMutation.mutateAsync({
            id: currentInvoiceData.bookingId,
            ...bookingUpdateData,
          });
        }
      }

      // ✅ CẬP NHẬT DỮ LIỆU LOCAL VỚI VALIDATION
      const updates = {
        checkOutTime: now,
      };

      updateInvoiceForCourt(selectedCourt._id, updates);

      // ✅ ĐỒNG BỘ VỚI STATE HIỆN TẠI
      const updatedInvoice = {
        ...currentInvoiceData,
        ...updates,
      };

      setCurrentInvoice(updatedInvoice);

      await refetchOverview();
      toast.success("Check-out thành công!");

      console.log("✅ [handleCheckOut] Completed:", {
        checkInTime: updatedInvoice.checkInTime,
        checkOutTime: updatedInvoice.checkOutTime,
        type: updatedInvoice.type,
      });
    } catch (error) {
      console.error("❌ [handleCheckOut] Error:", error);
      toast.error("Có lỗi xảy ra khi check-out!");
    }
  };

  const handleSaveInvoice = async () => {
    try {
      let createdInvoice;
      const invoiceToSave = selectedCourt
        ? getInvoiceForCourt(selectedCourt._id)
        : currentInvoice;
      console.log("🔍 [handleSaveInvoice] Starting save with invoice:", {
        type: invoiceToSave.type,
        bookingId: invoiceToSave.bookingId,
        checkInTime: invoiceToSave.checkInTime,
        checkOutTime: invoiceToSave.checkOutTime,
        courtId: invoiceToSave.courtId,
      });
      if (invoiceToSave.type === "service") {
        // Trường hợp 1: Hóa đơn dịch vụ thuần túy
        const serviceInvoiceData = {
          customerInfo: invoiceToSave.customerInfo,
          services: invoiceToSave.services,
          sportCenterId: sportCenterId,
          note: invoiceToSave.note,
          paymentMethod: "cash",
          employeeId: user._id,
        };

        createdInvoice = await createServiceInvoiceMutation.mutateAsync(
          serviceInvoiceData
        );
      } else {
        // Trường hợp 2 & 3: Hóa đơn sân (booking hoặc walk-in)
        let noteContent = invoiceToSave.note || "";
        let totalAmount = 0;
        let allServices = [...invoiceToSave.services];

        if (invoiceToSave.type === "booking" && invoiceToSave.bookingId) {
          // Trường hợp 3: Hóa đơn booking - LUÔN tính theo giá booking cố định
          const booking = bookings.find(
            (b) => b._id === invoiceToSave.bookingId
          );
          if (booking) {
            totalAmount = booking.price; // Giá cố định từ booking

            // Thêm thông tin booking vào note
            noteContent = noteContent
              ? `${noteContent}\nBooking: ${booking.startTime} - ${
                  booking.endTime
                } (${formatCurrency(booking.price)})`
              : `Booking: ${booking.startTime} - ${
                  booking.endTime
                } (${formatCurrency(booking.price)})`;

            // Nếu có check-in/check-out, chỉ ghi nhận thời gian thực tế vào note, KHÔNG tính lại giá
            if (invoiceToSave.checkInTime && invoiceToSave.checkOutTime) {
              const actualStartTime = formatTime(invoiceToSave.checkInTime);
              const actualEndTime = formatTime(invoiceToSave.checkOutTime);
              noteContent += `\nThời gian thực tế: ${actualStartTime} - ${actualEndTime}`;
            }
          }
        } else if (invoiceToSave.type === "walk-in") {
          // Trường hợp 2: Hóa đơn walk-in - tính theo thời gian thực tế
          if (invoiceToSave.checkInTime && invoiceToSave.checkOutTime) {
            const walkInDetails = calculateWalkInDetails(
              invoiceToSave.courtId,
              invoiceToSave.checkInTime,
              invoiceToSave.checkOutTime
            );

            totalAmount = walkInDetails.total;

            if (walkInDetails.details) {
              noteContent = noteContent
                ? `${noteContent}\nChi tiết walk-in: ${walkInDetails.details}`
                : `Chi tiết walk-in: ${walkInDetails.details}`;
            }
          }
        }

        // Cộng thêm giá dịch vụ cho cả booking và walk-in
        invoiceToSave.services.forEach((service) => {
          totalAmount += service.price * service.quantity;
        });

        if (totalAmount <= 0) {
          totalAmount = 1000;
        }

        const invoiceData = {
          type: invoiceToSave.type,
          bookingId: invoiceToSave.bookingId,
          customerId: invoiceToSave.customerId,
          customerInfo: invoiceToSave.customerInfo,
          courtId: invoiceToSave.courtId,
          services: allServices,
          startTime: invoiceToSave.startTime,
          endTime: invoiceToSave.endTime,
          checkInTime: invoiceToSave.checkInTime,
          checkOutTime: invoiceToSave.checkOutTime,
          totalAmount: totalAmount,
          note: noteContent,
          sportCenterId: sportCenterId,
          employeeId: user._id,
          paymentMethod: "cash",
        };

        createdInvoice = await createInvoiceMutation.mutateAsync(invoiceData);
      }

      await refetchServices();
      await refetchOverview();

      console.log("Created invoice:", createdInvoice);
      const invoiceId =
        createdInvoice?._id || createdInvoice?.id || createdInvoice?.data._id;

      setCreatedInvoiceId(invoiceId);
      setShowPrintDialog(true);

      if (selectedCourt) {
        removeInvoiceForCourt(selectedCourt._id);
        setSelectedCourt(null);
      }

      setCurrentInvoice({
        type: "booking",
        bookingId: null,
        customerId: null,
        customerInfo: { name: "", phone: "", email: "" },
        courtId: null,
        services: [],
        startTime: null,
        endTime: null,
        checkInTime: null,
        checkOutTime: null,
        totalAmount: 0,
        note: "",
      });
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast.error("Có lỗi xảy ra khi tạo hóa đơn!");
    }
  };

  const handlePrintConfirm = async () => {
    try {
      const response = await invoiceService.getById(createdInvoiceId);

      // Nếu có bookingId, tìm thông tin booking từ danh sách hiện tại
      if (response.bookingId) {
        // Tìm booking trong danh sách bookings hiện tại
        const booking = bookings.find(
          (b) =>
            b._id === response.bookingId || b._id === response.bookingId._id
        );

        if (booking) {
          // Gắn thông tin booking vào response
          response.bookingDetails = booking;

          // Đảm bảo có thông tin court
          if (booking.courtId) {
            const court = courts.find(
              (c) => c._id === (booking.courtId._id || booking.courtId)
            );
            if (court) {
              response.courtDetails = court;
            }
          }
        }
      }

      // Nếu có courtId nhưng chưa có court details
      if (response.courtId && !response.courtDetails) {
        const court = courts.find(
          (c) => c._id === (response.courtId._id || response.courtId)
        );
        if (court) {
          response.courtDetails = court;
        }
      }

      console.log("Invoice data with booking details:", response);
      setInvoiceData(response);
      setShowPrintDialog(false);

      setTimeout(() => {
        if (printRef.current) {
          handlePrint();
        }
        setCreatedInvoiceId(null);
      }, 1000);
    } catch (error) {
      console.error("Error printing invoice:", error);
      toast.error("Không thể in hóa đơn!");
    }
  };

  const handlePrintCancel = () => {
    setShowPrintDialog(false);
    setCreatedInvoiceId(null);
  };

  const handleNoShow = async () => {
    try {
      await updateBookingStatusMutation.mutateAsync({
        id: currentInvoice.bookingId,
        status: "no-show",
      });

      await refetchOverview();
      setShowNoShowDialog(false);

      if (selectedCourt) {
        removeInvoiceForCourt(selectedCourt._id);
        setSelectedCourt(null);
      }

      setCurrentInvoice({
        type: "booking",
        bookingId: null,
        customerId: null,
        customerInfo: { name: "", phone: "", email: "" },
        courtId: null,
        services: [],
        startTime: null,
        endTime: null,
        checkInTime: null,
        checkOutTime: null,
        totalAmount: 0,
        note: "",
      });

      toast.success("Đã đánh dấu khách không đến");
    } catch (error) {
      console.error("Error updating booking status:", error);
      toast.error("Có lỗi xảy ra khi cập nhật trạng thái booking!");
    }
  };

  const resetInvoice = () => {
    setInvoicesByCourtId({});
    setCurrentInvoice({
      type: "service",
      bookingId: null,
      customerId: null,
      customerInfo: { name: "", phone: "", email: "" },
      courtId: null,
      services: [],
      startTime: null,
      endTime: null,
      checkInTime: null,
      checkOutTime: null,
      totalAmount: 0,
      note: "",
    });
    setSelectedCourt(null);
  };

  const initServiceInvoice = () => {
    setCurrentInvoice({
      type: "service",
      bookingId: null,
      customerId: null,
      customerInfo: {
        name: "",
        phone: "",
        email: "",
      },
      courtId: null,
      services: [],
      startTime: null,
      endTime: null,
      checkInTime: null,
      checkOutTime: null,
      totalAmount: 0,
      note: "",
    });
    setSelectedCourt(null);
  };

  // Debug version với console.log
  // Sửa lại hàm getCourtStatus để đọc đúng trường operatingHour
  const getCourtStatus = (court) => {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, ...
    const currentDate = formatDateForAPI(now);

    console.log("🔍 Checking court status:", {
      courtName: court.name,
      currentTime: `${Math.floor(currentTime / 60)}:${String(
        currentTime % 60
      ).padStart(2, "0")}`,
      currentDay,
      operatingHour: court.operatingHour, // Đổi từ operatingHours thành operatingHour
    });

    // Kiểm tra giờ hoạt động trước - SỬA TÊN TRƯỜNG
    let operatingHours = null;
    if (court.operatingHour && Array.isArray(court.operatingHour)) {
      // Đổi thành operatingHour và kiểm tra array
      operatingHours = court.operatingHour.find(
        (h) => h.dayOfWeek === currentDay
      );
      console.log("🔍 Operating hours for today:", operatingHours);
    }

    // Nếu có giờ hoạt động, kiểm tra sân có mở không
    if (operatingHours) {
      const [openHour, openMin] = operatingHours.open.split(":").map(Number);
      const [closeHour, closeMin] = operatingHours.close.split(":").map(Number);
      const openTime = openHour * 60 + openMin;
      const closeTime = closeHour * 60 + closeMin;

      console.log("🔍 Operating times:", {
        open: `${openHour}:${String(openMin).padStart(2, "0")}`,
        close: `${closeHour}:${String(closeMin).padStart(2, "0")}`,
        currentInRange: currentTime >= openTime && currentTime <= closeTime,
      });

      // Nếu ngoài giờ hoạt động
      if (currentTime < openTime || currentTime > closeTime) {
        console.log("🔍 Court CLOSED - outside operating hours");
        return "CLOSED";
      }
    }

    // Nếu trong giờ hoạt động, kiểm tra policies
    const policies = overviewData?.data?.policies || [];
    console.log(
      "🔍 Checking policies:",
      policies.filter((p) => p.courtId === court._id)
    );

    // Tìm policy áp dụng cho sân này
    const applicablePolicy = policies.find((policy) => {
      if (policy.courtId !== court._id || !policy.isActive) return false;

      console.log("🔍 Checking policy:", {
        policyId: policy._id,
        ruleType: policy.ruleType,
        status: policy.status,
        date: policy.date,
        dayOfWeek: policy.dayOfWeek,
        startTime: policy.startTime,
        endTime: policy.endTime,
      });

      if (policy.ruleType === "SPECIAL_DATE_BUSY") {
        // Kiểm tra policy theo ngày cụ thể
        if (policy.date === currentDate) {
          const [startHour, startMin] = policy.startTime.split(":").map(Number);
          const [endHour, endMin] = policy.endTime.split(":").map(Number);
          const policyStartTime = startHour * 60 + startMin;
          const policyEndTime = endHour * 60 + endMin;

          return currentTime >= policyStartTime && currentTime <= policyEndTime;
        }
      } else if (policy.ruleType === "WEEKLY_BUSY_SLOT") {
        // Kiểm tra policy theo ngày trong tuần
        if (policy.dayOfWeek.includes(currentDay)) {
          const [startHour, startMin] = policy.startTime.split(":").map(Number);
          const [endHour, endMin] = policy.endTime.split(":").map(Number);
          const policyStartTime = startHour * 60 + startMin;
          const policyEndTime = endHour * 60 + endMin;

          return currentTime >= policyStartTime && currentTime <= policyEndTime;
        }
      } else if (policy.ruleType === "SPECIAL_DATE_CLOSED") {
        // Kiểm tra policy đóng cửa theo ngày cụ thể
        if (policy.date === currentDate) {
          const [startHour, startMin] = policy.startTime.split(":").map(Number);
          const [endHour, endMin] = policy.endTime.split(":").map(Number);
          const policyStartTime = startHour * 60 + startMin;
          const policyEndTime = endHour * 60 + endMin;

          return currentTime >= policyStartTime && currentTime <= policyEndTime;
        }
      } else if (policy.ruleType === "WEEKLY_CLOSED_SLOT") {
        // Kiểm tra policy đóng cửa theo ngày trong tuần
        if (policy.dayOfWeek.includes(currentDay)) {
          const [startHour, startMin] = policy.startTime.split(":").map(Number);
          const [endHour, endMin] = policy.endTime.split(":").map(Number);
          const policyStartTime = startHour * 60 + startMin;
          const policyEndTime = endHour * 60 + endMin;

          return currentTime >= policyStartTime && currentTime <= policyEndTime;
        }
      }

      return false;
    });

    const status = applicablePolicy ? applicablePolicy.status : "AVAILABLE";
    console.log("🔍 Final status for court", court.name, ":", status);

    return status;
  };

  if (!user) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconUser size={48} className="mx-auto" />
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

  if (overviewLoading || categoriesLoading || allServicesLoading) {
    return <Loading />;
  }

  if (overviewError || categoriesError || allServicesError) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconReceipt size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu
          </h3>
          <p className="text-gray-600 mb-4">
            Đã xảy ra lỗi khi tải dữ liệu hóa đơn
          </p>
          <Button
            onClick={() => {
              refetchOverview();
              refetchCategories();
              refetchServices();
            }}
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
        <div className="flex-1 overflow-hidden">
          <div className="grid grid-cols-10 gap-6 h-full p-4">
            <div className="col-span-3">
              <Card className="h-full flex flex-col">
                <CardHeader className="pb-4 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <IconSoccerField size={20} />
                      Danh sách sân ({courts.length})
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <IconClock size={16} className="text-gray-800" />
                      <div className="text-sm font-medium text-gray-800">
                        {formatTime(currentTime)}
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 overflow-hidden p-0">
                  <div className="h-[calc(100vh-150px)] overflow-y-auto scrollbar-hide p-4">
                    <div className="grid grid-cols-2 gap-3">
                      {courts.map((court) => {
                        const currentBooking = getCurrentBooking(court._id);
                        const currentPrice = getCurrentPrice(court);
                        const hasInvoice = !!getInvoiceForCourt(court._id);
                        const invoiceData = getInvoiceForCourt(court._id);
                        const isCheckedIn = invoiceData?.checkInTime;

                        // Kiểm tra trạng thái sân từ policies
                        const courtStatus = getCourtStatus(court);
                        const isCourtClosed = courtStatus === "CLOSED";
                        const isCourtBusy = courtStatus === "BUSY";
                        const isCourtDisabled = isCourtClosed || isCourtBusy;

                        return (
                          <Card
                            key={court._id}
                            className={`cursor-pointer transition-all duration-200 hover:shadow-lg border-2 ${
                              isCourtClosed
                                ? "border-purple-500 bg-purple-50 opacity-50 cursor-not-allowed"
                                : isCourtBusy
                                ? "border-red-500 bg-red-50 opacity-50 cursor-not-allowed"
                                : selectedCourt?._id === court._id
                                ? "border-blue-500 bg-blue-50"
                                : hasInvoice && isCheckedIn
                                ? "border-orange-500 bg-orange-50"
                                : currentBooking
                                ? "border-green-500 bg-green-50"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                            onClick={() =>
                              !isCourtDisabled && handleCourtClick(court)
                            }
                          >
                            <CardContent className="p-3">
                              <div className="space-y-2 text-center">
                                <div className="flex items-center justify-center">
                                  {getCourtIcon(court)}
                                </div>

                                <h3 className="font-semibold text-sm truncate">
                                  {court.name}
                                </h3>

                                <Badge
                                  variant={
                                    isCourtClosed
                                      ? "outline"
                                      : isCourtBusy
                                      ? "destructive"
                                      : currentBooking
                                      ? "default"
                                      : "secondary"
                                  }
                                  className={`text-xs ${
                                    isCourtClosed
                                      ? "bg-purple-100 text-purple-700 border-purple-200"
                                      : isCourtBusy
                                      ? "bg-red-100 text-red-700 border-red-200"
                                      : currentBooking
                                      ? "bg-green-600"
                                      : ""
                                  }`}
                                >
                                  {isCourtClosed
                                    ? "Đóng cửa"
                                    : isCourtBusy
                                    ? "Bận"
                                    : currentBooking
                                    ? "Đang chơi"
                                    : "Trống"}
                                </Badge>

                                <div className="flex items-center justify-center gap-1 text-xs">
                                  <IconCurrencyDong
                                    size={12}
                                    className="text-orange-600"
                                  />
                                  <span className="font-medium text-orange-600">
                                    {formatCurrency(currentPrice)}/ 30 phút
                                  </span>
                                </div>

                                {hasInvoice &&
                                  isCheckedIn &&
                                  !isCourtDisabled && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs bg-orange-100 text-orange-700"
                                    >
                                      Đã check-in
                                    </Badge>
                                  )}

                                {currentBooking && !isCourtDisabled && (
                                  <div className="text-xs text-gray-600">
                                    <p className="truncate font-medium">
                                      {currentBooking.customerId?.name}
                                    </p>
                                    <p>
                                      {currentBooking.startTime} -{" "}
                                      {currentBooking.endTime}
                                    </p>
                                  </div>
                                )}

                                {isCourtDisabled && (
                                  <div className="text-xs text-gray-500 italic">
                                    {isCourtClosed
                                      ? "Sân đã đóng cửa"
                                      : "Sân đang bận"}
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="col-span-7">
              <Card className="h-full flex flex-col space-y-0 gap-3">
                <CardHeader className="flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <IconReceipt size={20} />
                      Quản lý Hóa đơn
                    </CardTitle>
                    <Button
                      variant="outline"
                      onClick={() => setShowInvoiceHistory(true)}
                      className="flex items-center gap-2"
                    >
                      <IconCalendarEvent size={16} />
                      Lịch sử hóa đơn
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 overflow-hidden p-0">
                  <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="h-full flex flex-col"
                  >
                    <TabsList className="grid w-full grid-cols-2 mx-4 mb-4">
                      <TabsTrigger value="court-invoice">
                        Hóa đơn sân
                      </TabsTrigger>
                      <TabsTrigger
                        value="service-invoice"
                        onClick={initServiceInvoice}
                      >
                        Hóa đơn dịch vụ
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent
                      value="court-invoice"
                      className="flex-1 px-4 pb-4 overflow-auto scrollbar-hide"
                    >
                      {selectedCourt ? (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-4">
                            <Card>
                              <CardHeader className="pb-2">
                                <h4 className="font-medium text-sm">
                                  Thông tin khách hàng
                                </h4>
                              </CardHeader>
                              <CardContent className="pt-2 space-y-2">
                                <Input
                                  placeholder="Tên khách hàng"
                                  value={currentInvoice.customerInfo.name}
                                  onChange={(e) =>
                                    handleCustomerInfoChange(
                                      "name",
                                      e.target.value
                                    )
                                  }
                                  className="text-sm"
                                />
                                <Input
                                  placeholder="Số điện thoại"
                                  value={currentInvoice.customerInfo.phone}
                                  onChange={(e) =>
                                    handleCustomerInfoChange(
                                      "phone",
                                      e.target.value
                                    )
                                  }
                                  className="text-sm"
                                />
                              </CardContent>
                            </Card>

                            <Card>
                              <CardContent className="p-3">
                                {currentInvoice.type === "booking" && (
                                  <div className="space-y-2 mb-3">
                                    <div className="text-xs">
                                      <span className="font-medium">Sân: </span>
                                      {selectedCourt?.name}
                                    </div>
                                    <div className="text-xs">
                                      <span className="font-medium">
                                        Thời gian:{" "}
                                      </span>
                                      {currentInvoice.checkInTime &&
                                      currentInvoice.checkOutTime
                                        ? `${formatTime(
                                            currentInvoice.checkInTime
                                          )} - ${formatTime(
                                            currentInvoice.checkOutTime
                                          )}`
                                        : `${currentInvoice.startTime} - ${currentInvoice.endTime}`}
                                    </div>
                                    <div className="text-xs">
                                      <span className="font-medium">
                                        Giá sân:{" "}
                                      </span>
                                      {/* Hiển thị giá theo đúng logic */}
                                      {currentInvoice.type === "booking"
                                        ? formatCurrency(
                                            bookings.find(
                                              (b) =>
                                                b._id ===
                                                currentInvoice.bookingId
                                            )?.price || 0
                                          )
                                        : currentInvoice.checkInTime &&
                                          currentInvoice.checkOutTime
                                        ? formatCurrency(
                                            calculateWalkInPrice(
                                              currentInvoice.courtId,
                                              currentInvoice.checkInTime,
                                              currentInvoice.checkOutTime
                                            )
                                          )
                                        : "0đ"}
                                    </div>
                                    {currentInvoice.checkInTime && (
                                      <div className="text-xs">
                                        <span className="font-medium">
                                          Check-in:{" "}
                                        </span>
                                        {formatTime(currentInvoice.checkInTime)}
                                      </div>
                                    )}
                                    {currentInvoice.checkOutTime && (
                                      <div className="text-xs">
                                        <span className="font-medium">
                                          Check-out:{" "}
                                        </span>
                                        {formatTime(
                                          currentInvoice.checkOutTime
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {currentInvoice.type === "walk-in" && (
                                  <div className="space-y-2 mb-3">
                                    <div className="text-xs">
                                      <span className="font-medium">Sân: </span>
                                      {selectedCourt?.name}
                                    </div>
                                    <div className="text-xs">
                                      <span className="font-medium">
                                        Check-in:{" "}
                                      </span>
                                      {formatTime(currentInvoice.checkInTime)}
                                    </div>
                                    {currentInvoice.checkOutTime && (
                                      <div className="text-xs">
                                        <span className="font-medium">
                                          Check-out:{" "}
                                        </span>
                                        {formatTime(
                                          currentInvoice.checkOutTime
                                        )}
                                      </div>
                                    )}
                                    {currentInvoice.checkInTime &&
                                      currentInvoice.checkOutTime && (
                                        <div className="text-xs">
                                          <span className="font-medium">
                                            Giá sân:{" "}
                                          </span>
                                          {formatCurrency(
                                            calculateWalkInPrice(
                                              currentInvoice.courtId,
                                              currentInvoice.checkInTime,
                                              currentInvoice.checkOutTime
                                            )
                                          )}
                                        </div>
                                      )}
                                  </div>
                                )}

                                <div className="flex items-center justify-between mb-3">
                                  <span className="font-semibold">
                                    Tổng cộng:
                                  </span>
                                  <span className="font-semibold text-lg">
                                    {formatCurrency(calculateInvoiceTotal())}
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {currentInvoice.type === "booking" &&
                                    !currentInvoice.checkInTime && (
                                      <div className="flex gap-2">
                                        <Button
                                          onClick={handleCheckIn}
                                          className="flex-1"
                                        >
                                          <IconPlayerPlay
                                            size={16}
                                            className="mr-2"
                                          />
                                          Check-in
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            setShowNoShowDialog(true)
                                          }
                                          className="px-3"
                                        >
                                          Không đến
                                        </Button>
                                      </div>
                                    )}

                                  {currentInvoice.type === "booking" &&
                                    currentInvoice.checkInTime && (
                                      <div className="flex gap-2">
                                        {!currentInvoice.checkOutTime ? (
                                          <Button
                                            onClick={handleCheckOut}
                                            className="flex-1"
                                          >
                                            <IconPlayerStop
                                              size={16}
                                              className="mr-2"
                                            />
                                            Check-out
                                          </Button>
                                        ) : (
                                          <Button
                                            onClick={handleSaveInvoice}
                                            className="flex-1"
                                          >
                                            <IconCheck
                                              size={16}
                                              className="mr-2"
                                            />
                                            Tạo hóa đơn
                                          </Button>
                                        )}
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          disabled
                                          className="px-3 opacity-50 cursor-not-allowed"
                                        >
                                          Không đến
                                        </Button>
                                      </div>
                                    )}

                                  {currentInvoice.type === "walk-in" &&
                                    currentInvoice.checkInTime &&
                                    !currentInvoice.checkOutTime && (
                                      <Button
                                        onClick={handleCheckOut}
                                        className="w-full"
                                      >
                                        <IconPlayerStop
                                          size={16}
                                          className="mr-2"
                                        />
                                        Check-out
                                      </Button>
                                    )}

                                  {currentInvoice.type === "walk-in" &&
                                    currentInvoice.checkOutTime && (
                                      <Button
                                        onClick={handleSaveInvoice}
                                        className="w-full"
                                      >
                                        <IconCheck size={16} className="mr-2" />
                                        Tạo hóa đơn
                                      </Button>
                                    )}

                                  {currentInvoice.type === "walk-in" &&
                                    !currentInvoice.checkInTime && (
                                      <Button
                                        onClick={handleCheckIn}
                                        className="w-full"
                                      >
                                        <IconPlayerPlay
                                          size={16}
                                          className="mr-2"
                                        />
                                        Tạo hóa đơn chơi ngay
                                      </Button>
                                    )}
                                </div>
                              </CardContent>
                            </Card>
                          </div>

                          <Card>
                            <CardHeader className="pb-2">
                              <div className="flex items-center justify-between">
                                <h4 className="font-medium text-sm">Dịch vụ</h4>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setShowServiceSelector(true)}
                                >
                                  <IconPlus size={14} />
                                </Button>
                              </div>
                            </CardHeader>
                            <CardContent className="pt-2">
                              {currentInvoice.services.length > 0 ? (
                                <div className="max-h-[240px] overflow-y-auto scrollbar-hide">
                                  <div className="grid grid-cols-2 gap-2">
                                    {currentInvoice.services.map((service) => (
                                      <div
                                        key={service._id}
                                        className="flex items-center justify-between p-2 border rounded-lg border-gray-200"
                                      >
                                        <div className="flex items-center gap-2 flex-1">
                                          <div className="w-14 h-14 bg-white rounded flex items-center justify-center flex-shrink-0">
                                            {service.image ? (
                                              <img
                                                src={service.image}
                                                alt={service.name}
                                                className="w-12 h-12 object-contain"
                                              />
                                            ) : (
                                              <IconPackage
                                                size={24}
                                                className="text-gray-400"
                                              />
                                            )}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <p className="text-xs font-medium truncate">
                                              {service.name}
                                            </p>
                                            <p className="text-xs text-gray-600">
                                              {formatCurrency(service.price)} x{" "}
                                              {service.quantity}
                                            </p>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-6 w-6 p-0"
                                            onClick={() =>
                                              handleUpdateServiceQuantity(
                                                service._id,
                                                service.quantity - 1
                                              )
                                            }
                                          >
                                            <IconMinus size={10} />
                                          </Button>
                                          <span className="text-xs w-4 text-center">
                                            {service.quantity}
                                          </span>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-6 w-6 p-0"
                                            onClick={() =>
                                              handleUpdateServiceQuantity(
                                                service._id,
                                                service.quantity + 1
                                              )
                                            }
                                          >
                                            <IconPlus size={10} />
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm text-gray-500 text-center py-4">
                                  Chưa có dịch vụ nào
                                </p>
                              )}
                            </CardContent>
                          </Card>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <div className="text-center text-gray-500">
                            <IconSoccerField
                              size={48}
                              className="mx-auto mb-2 opacity-50"
                            />
                            <p>Chọn sân để tạo hóa đơn</p>
                          </div>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent
                      value="service-invoice"
                      className="flex-1 px-4 pb-4 overflow-auto scrollbar-hide"
                    >
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-4">
                          <Card>
                            <CardHeader className="pb-2">
                              <h4 className="font-medium text-sm">
                                Thông tin khách hàng
                              </h4>
                            </CardHeader>
                            <CardContent className="pt-2 space-y-2">
                              <Input
                                placeholder="Tên khách hàng"
                                value={currentInvoice.customerInfo.name}
                                onChange={(e) =>
                                  setCurrentInvoice((prev) => ({
                                    ...prev,
                                    customerInfo: {
                                      ...prev.customerInfo,
                                      name: e.target.value,
                                    },
                                  }))
                                }
                                className="text-sm"
                              />
                              <Input
                                placeholder="Số điện thoại"
                                value={currentInvoice.customerInfo.phone}
                                onChange={(e) =>
                                  setCurrentInvoice((prev) => ({
                                    ...prev,
                                    customerInfo: {
                                      ...prev.customerInfo,
                                      phone: e.target.value,
                                    },
                                  }))
                                }
                                className="text-sm"
                              />
                            </CardContent>
                          </Card>

                          <Card>
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between mb-3">
                                <span className="font-semibold">
                                  Tổng cộng:
                                </span>
                                <span className="font-semibold text-lg">
                                  {formatCurrency(calculateInvoiceTotal())}
                                </span>
                              </div>
                              <div className="space-y-2">
                                <Button
                                  onClick={handleSaveInvoice}
                                  className="w-full"
                                  disabled={
                                    currentInvoice.services.length === 0
                                  }
                                >
                                  <IconCheck size={16} className="mr-2" />
                                  Tạo hóa đơn
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        </div>

                        <Card>
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium text-sm">Dịch vụ</h4>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowServiceSelector(true)}
                              >
                                <IconPlus size={14} />
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-2">
                            {currentInvoice.services.length > 0 ? (
                              <div className="max-h-[240px] overflow-y-auto scrollbar-hide">
                                <div className="grid grid-cols-2 gap-2">
                                  {currentInvoice.services.map((service) => (
                                    <div
                                      key={service._id}
                                      className="flex items-center justify-between p-2 border rounded-lg border-gray-200"
                                    >
                                      <div className="flex items-center gap-2 flex-1">
                                        <div className="w-14 h-14 bg-white rounded flex items-center justify-center flex-shrink-0">
                                          {service.image ? (
                                            <img
                                              src={service.image}
                                              alt={service.name}
                                              className="w-12 h-12 object-contain"
                                            />
                                          ) : (
                                            <IconPackage
                                              size={24}
                                              className="text-gray-400"
                                            />
                                          )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-xs font-medium truncate">
                                            {service.name}
                                          </p>
                                          <p className="text-xs text-gray-600">
                                            {formatCurrency(service.price)} x{" "}
                                            {service.quantity}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-6 w-6 p-0"
                                          onClick={() =>
                                            handleUpdateServiceQuantity(
                                              service._id,
                                              service.quantity - 1
                                            )
                                          }
                                        >
                                          <IconMinus size={10} />
                                        </Button>
                                        <span className="text-xs w-4 text-center">
                                          {service.quantity}
                                        </span>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-6 w-6 p-0"
                                          onClick={() =>
                                            handleUpdateServiceQuantity(
                                              service._id,
                                              service.quantity + 1
                                            )
                                          }
                                        >
                                          <IconPlus size={10} />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-500 text-center py-4">
                                Chưa có dịch vụ nào
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
        <Dialog open={showPrintDialog} onOpenChange={setShowPrintDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <IconPrinter size={20} />
                In hóa đơn
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p className="text-center text-gray-600">
                Hóa đơn đã được tạo thành công!
                <br />
                Bạn có muốn in hóa đơn không?
              </p>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={handlePrintCancel}>
                Không
              </Button>
              <Button onClick={handlePrintConfirm}>
                <IconPrinter size={16} className="mr-2" />
                In hóa đơn
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog
          open={showServiceSelector}
          onOpenChange={setShowServiceSelector}
        >
          <DialogContent className="sm:max-w-7xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Chọn dịch vụ</DialogTitle>
            </DialogHeader>

            <div className="flex h-[70vh] gap-4">
              <div className="flex-1 space-y-4">
                <div className="relative">
                  <IconSearch
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                    size={16}
                  />
                  <Input
                    placeholder="Tìm dịch vụ..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 border-gray-400 bg-white shadow-xl"
                  />
                </div>

                <div className="flex h-full gap-4">
                  <div className="w-48 border-r">
                    <ScrollArea className="h-full">
                      <div className="space-y-1 pr-4">
                        <Button
                          variant={
                            selectedCategory === "all" ? "default" : "ghost"
                          }
                          className="w-full justify-start"
                          onClick={() => setSelectedCategory("all")}
                        >
                          <IconList size={16} className="mr-2" />
                          Tất cả
                        </Button>
                        {categories.map((category) => (
                          <Button
                            key={category._id}
                            variant={
                              selectedCategory === category._id
                                ? "default"
                                : "ghost"
                            }
                            className="w-full justify-start"
                            onClick={() => setSelectedCategory(category._id)}
                          >
                            <IconCategory size={16} className="mr-2" />
                            {category.name}
                          </Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  <div className="flex-1">
                    <ScrollArea className="h-full">
                      <div className="grid grid-cols-6 gap-2">
                        {services.map((service) => (
                          <Card
                            key={service._id}
                            className="p-3 hover:shadow-lg transition-all duration-200 hover:scale-[1.02] border-gray-200 overflow-hidden flex flex-col cursor-pointer"
                            style={{ minHeight: "160px" }}
                            onClick={() => {
                              handleAddService(service);
                              setShowServiceSelector(false);
                            }}
                          >
                            {/* Image section */}
                            <div
                              className="relative w-full mb-2"
                              style={{
                                minHeight: 80,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <div
                                className="w-full flex items-center justify-center"
                                style={{ minHeight: 60, height: 80 }}
                              >
                                {service.image ? (
                                  <img
                                    src={service.image}
                                    alt={service.name}
                                    className="max-h-[100px] object-contain mx-auto"
                                    style={{
                                      maxWidth: "100%",
                                      maxHeight: 90,
                                      minHeight: 40,
                                    }}
                                    onError={(e) => {
                                      e.target.style.display = "none";
                                      e.target.nextSibling.style.display =
                                        "flex";
                                    }}
                                  />
                                ) : null}
                                <div
                                  className={`w-full h-full bg-gradient-to-br from-green-100 to-green-200 flex items-center justify-center absolute top-0 left-0 ${
                                    service.image ? "hidden" : ""
                                  }`}
                                  style={{ minHeight: 60 }}
                                >
                                  <IconPackage
                                    size={24}
                                    className="text-green-600"
                                    stroke={1.5}
                                  />
                                </div>
                              </div>
                              {/* Quantity badge overlay - top right */}
                              <div className="absolute top-1 right-1">
                                <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                                  {service.quantity}
                                </div>
                              </div>
                            </div>

                            {/* Content section */}
                            <div className="flex flex-col flex-1 justify-center">
                              {/* Service name */}
                              <h3 className="text-sm font-medium truncate text-gray-900 mb-1">
                                {service.name}
                              </h3>
                              {/* Price */}
                              <div className="text-xs text-gray-800">
                                {new Intl.NumberFormat("vi-VN").format(
                                  service.price
                                )}{" "}
                                VNĐ /{" "}
                                {service.attribute && (
                                  <span className="text-gray-600 font-normal text-xs mt-1">
                                    {service.attribute}
                                  </span>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowServiceSelector(false)}
                className="border-gray-400"
              >
                Đóng
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Dialog open={showNoShowDialog} onOpenChange={setShowNoShowDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <IconUser size={20} />
                Xác nhận không đến
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p className="text-center text-gray-600">
                Bạn có chắc chắn muốn đánh dấu khách hàng không đến?
                <br />
                <span className="font-medium">
                  {currentInvoice.customerInfo.name || "Khách hàng"}
                </span>
                <br />
                Thời gian: {currentInvoice.startTime} - {currentInvoice.endTime}
              </p>
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setShowNoShowDialog(false)}
              >
                Hủy
              </Button>
              <Button
                onClick={handleNoShow}
                disabled={updateBookingStatusMutation.isPending}
              >
                {updateBookingStatusMutation.isPending
                  ? "Đang xử lý..."
                  : "Xác nhận"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={showReservationDialog}
          onOpenChange={setShowReservationDialog}
        >
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <IconClock size={20} />
                Chọn thời gian giữ chỗ
              </DialogTitle>
            </DialogHeader>
            <div className="py-6 space-y-6">
              {/* Điều chỉnh thời gian chi tiết */}
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-6">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() =>
                      setReservationDuration(
                        Math.max(30, reservationDuration - 1)
                      )
                    }
                    disabled={reservationDuration <= 30}
                    className="h-16 w-16 text-xl"
                  >
                    <IconMinus size={24} />
                  </Button>

                  <div className="text-center min-w-[160px]">
                    <div className="text-5xl font-bold text-black mb-2">
                      {Math.floor(reservationDuration / 60)}h{" "}
                      {reservationDuration % 60 > 0 &&
                        `${reservationDuration % 60}m`}
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() =>
                      setReservationDuration(
                        Math.min(240, reservationDuration + 1)
                      )
                    }
                    disabled={reservationDuration >= 240}
                    className="h-16 w-16 text-xl"
                  >
                    <IconPlus size={24} />
                  </Button>
                </div>
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-3">
                  {[
                    {
                      label: "-30'",
                      action: () =>
                        setReservationDuration(
                          Math.max(30, reservationDuration - 30)
                        ),
                    },
                    {
                      label: "-1h",
                      action: () =>
                        setReservationDuration(
                          Math.max(30, reservationDuration - 60)
                        ),
                    },
                    {
                      label: "+30'",
                      action: () =>
                        setReservationDuration(
                          Math.min(240, reservationDuration + 30)
                        ),
                    },
                    {
                      label: "+1h",
                      action: () =>
                        setReservationDuration(
                          Math.min(240, reservationDuration + 60)
                        ),
                    },
                  ].map((option, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="lg"
                      onClick={option.action}
                      disabled={
                        option.label === "-30'" || option.label === "-1h"
                          ? reservationDuration <= 30
                          : option.label === "+30'" || option.label === "+1h"
                          ? reservationDuration >= 240
                          : false
                      }
                      className="h-14 text-lg font-semibold"
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
              {/* Thông tin thời gian dự kiến */}
              <div className="bg-green-50 p-5 rounded-lg space-y-3">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <p className="text-gray-600 text-sm mb-1">Bắt đầu:</p>
                    <p className="font-bold text-green-700 text-xl">
                      {new Date().toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-gray-600 text-sm mb-1">
                      Kết thúc (dự kiến):
                    </p>
                    <p className="font-bold text-green-700 text-xl">
                      {new Date(
                        new Date().getTime() + reservationDuration * 60 * 1000
                      ).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-sm text-gray-500 text-center">
                Tối thiểu: 30 phút | Tối đa: 4 giờ
              </div>
            </div>
            <DialogFooter className="gap-3">
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  setShowReservationDialog(false);
                  setReservationDuration(30);
                }}
                className="px-8"
              >
                Hủy
              </Button>
              <Button
                onClick={handleConfirmReservation}
                size="lg"
                className="px-8"
              >
                <IconCheck size={18} className="mr-2" />
                Xác nhận
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <InvoiceHistoryDialog
          open={showInvoiceHistory}
          onOpenChange={setShowInvoiceHistory}
          sportCenterId={sportCenterId}
        />
        <div style={{ position: "absolute", left: "-9999px", top: "-9999px" }}>
          <div ref={printRef}>
            {invoiceData && <InvoicePrintTemplate invoiceData={invoiceData} />}
          </div>
        </div>
      </div>
    </div>
  );
}
