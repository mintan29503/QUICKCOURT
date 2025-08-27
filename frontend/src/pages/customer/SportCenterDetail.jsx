import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSportCenterById } from "@/hooks/useSportCenter";
import {
  Loader2,
  MapPin,
  Phone,
  Mail,
  Check,
  X,
  Calendar,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Star,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import { IconLocationPin } from "@tabler/icons-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CourtListDetail from "@/components/customer/CourtListDetail";
import { useCreateBooking } from "@/hooks/useBooking";
import { useCustomerStore } from "@/store/CustomerStore";
import { format, isSameDay, parseISO, addMinutes, isToday } from "date-fns";
import { vi } from "date-fns/locale";
import { toast } from "sonner";
import CommentSection from "@/components/customer/CommentSection";
import { useSocket } from "@/store/SocketContext";
import { useQueryClient } from "@tanstack/react-query";

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const getAmenityBadgeColor = (index) => {
  const colors = [
    "bg-blue-100/70 text-blue-700",
    "bg-green-100/70 text-green-700",
    "bg-amber-100/70 text-amber-700",
    "bg-purple-100/70 text-purple-700",
    "bg-pink-100/70 text-pink-700",
    "bg-indigo-100/70 text-indigo-700",
    "bg-rose-100/70 text-rose-700",
  ];

  return colors[index % colors.length];
};

const convertTimeToMinutes = (timeString) => {
  const [hours, minutes] = timeString.split(":").map(Number);
  return hours * 60 + minutes;
};

const groupTimeSlots = (slots) => {
  const sortedSlots = [...slots].sort((a, b) => {
    if (a.courtId !== b.courtId) return a.courtId.localeCompare(b.courtId);
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    if (dateA.getTime() !== dateB.getTime())
      return dateA.getTime() - dateB.getTime();
    const timeA = convertTimeToMinutes(a.time);
    const timeB = convertTimeToMinutes(b.time);
    return timeA - timeB;
  });

  const groupedBookings = [];
  let currentGroup = null;

  for (const slot of sortedSlots) {
    if (!currentGroup) {
      currentGroup = {
        courtId: slot.courtId,
        courtName: slot.courtName,
        date: slot.date,
        startTime: slot.time,
        endTime: slot.endTime,
        totalPrice: slot.price,
        slots: [slot],
      };
    } else if (
      currentGroup.courtId === slot.courtId &&
      format(new Date(currentGroup.date), "yyyy-MM-dd") ===
        format(new Date(slot.date), "yyyy-MM-dd") &&
      currentGroup.endTime === slot.time
    ) {
      currentGroup.endTime = slot.endTime;
      currentGroup.totalPrice += slot.price;
      currentGroup.slots.push(slot);
    } else {
      groupedBookings.push(currentGroup);
      currentGroup = {
        courtId: slot.courtId,
        courtName: slot.courtName,
        date: slot.date,
        startTime: slot.time,
        endTime: slot.endTime,
        totalPrice: slot.price,
        slots: [slot],
      };
    }
  }

  if (currentGroup) {
    groupedBookings.push(currentGroup);
  }

  return groupedBookings;
};

export default function SportCenterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useSportCenterById(id);
  const [sportCenter, setSportCenter] = useState(null);
  const bookingCardRef = useRef(null);
  const columnRef = useRef(null);
  const [isSticky, setIsSticky] = useState(false);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const [isBookingLoading, setIsBookingLoading] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const { user, isAuthenticated } = useCustomerStore();
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const [socketConnected, setSocketConnected] = useState(false);
  const [roomJoined, setRoomJoined] = useState(false);
  const [activeTab, setActiveTab] = useState("booking");

  const [galleryImages, setGalleryImages] = useState([]);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");

  const createBookingMutation = useCreateBooking();

  useEffect(() => {
    if (data?.success && data.data) {
      setSportCenter(data.data);

      const images = [];

      if (data.data.bigImage) {
        images.push(data.data.bigImage);
      }

      if (data.data.courtImage && Array.isArray(data.data.courtImage)) {
        images.push(...data.data.courtImage);
      }

      setGalleryImages(images);
    }
  }, [data]);

  useEffect(() => {
    if (isAuthenticated && user) {
      setCustomerName(user.name || "");
      setCustomerPhone(user.phone || "");
      setCustomerEmail(user.email || "");
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!bookingCardRef.current || !columnRef.current) return;

    const handleScroll = () => {
      const columnTop = columnRef.current.getBoundingClientRect().top;
      const headerHeight = 78;
      const gap = 20;

      setIsSticky(columnTop <= headerHeight + gap);

      if (bookingCardRef.current) {
        bookingCardRef.current.style.width = `${columnRef.current.offsetWidth}px`;
      }
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [sportCenter]);

  const handleSelectTimeSlot = (timeSlot) => {
    setSelectedTimeSlots((prev) => {
      const existingIndex = prev.findIndex(
        (ts) =>
          ts.courtId === timeSlot.courtId &&
          ts.time === timeSlot.time &&
          format(new Date(ts.date), "yyyy-MM-dd") ===
            format(new Date(timeSlot.date), "yyyy-MM-dd")
      );

      if (existingIndex !== -1) {
        return prev.filter((_, index) => index !== existingIndex);
      }

      return [...prev, timeSlot];
    });
  };

  const removeTimeSlot = (index) => {
    setSelectedTimeSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const totalPrice = selectedTimeSlots.reduce(
    (sum, slot) => sum + slot.price,
    0
  );

  const groupedTimeSlots = selectedTimeSlots.reduce((acc, slot) => {
    const dateKey = format(new Date(slot.date), "yyyy-MM-dd");
    const courtKey = slot.courtId;

    if (!acc[dateKey]) {
      acc[dateKey] = {};
    }

    if (!acc[dateKey][courtKey]) {
      acc[dateKey][courtKey] = {
        courtName: slot.courtName,
        slots: [],
      };
    }

    acc[dateKey][courtKey].slots.push(slot);
    return acc;
  }, {});

  const [lastRefreshTime, setLastRefreshTime] = useState(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pollingInterval, setPollingInterval] = useState(null);

  const [unavailableSelectedSlots, setUnavailableSelectedSlots] = useState([]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (activeTab === "booking") {
        handleRefreshData(false);
      }
    }, 30000);

    setPollingInterval(intervalId);

    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [activeTab]);

  useEffect(() => {
    if (!socket || !id) return;

    console.log("🔌 Setting up WebSocket for SportCenter:", id);

    setSocketConnected(socket.connected);

    const handleConnect = () => {
      console.log("✅ Socket connected");
      setSocketConnected(true);
      socket.emit("joinPublicRoom", { sportCenterId: id });
    };

    const handleDisconnect = () => {
      console.log("❌ Socket disconnected");
      setSocketConnected(false);
      setRoomJoined(false);
    };

    const handleJoinedRoom = (data) => {
      console.log("✅ Joined public room successfully:", data);
      setRoomJoined(true);
    };

    const handleLeftRoom = (data) => {
      console.log("👋 Left public room:", data);
      setRoomJoined(false);
    };

    const handleBookingCreated = (data) => {
      console.log("📅 New booking created:", data);
      setEventsReceived((prev) => prev + 1);
      setLastEventTime(Date.now());

      if (data?.sportCenterId === id) {
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
        }

        updateTimeoutRef.current = setTimeout(() => {
          debouncedRefresh(false);
          updateTimeoutRef.current = null;
        }, 100);
      }
    };

    const handleBookingUpdated = (data) => {
      console.log("🔄 Booking updated:", data);
      setEventsReceived((prev) => prev + 1);
      setLastEventTime(Date.now());

      if (data?.sportCenterId === id) {
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
        }

        updateTimeoutRef.current = setTimeout(() => {
          debouncedRefresh(false);
          updateTimeoutRef.current = null;
        }, 100);
      }
    };

    const handleBookingCancelled = (data) => {
      console.log("❌ Booking cancelled:", data);
      setEventsReceived((prev) => prev + 1);
      setLastEventTime(Date.now());

      if (data?.sportCenterId === id) {
        debouncedRefresh(false);

        toast.info("Booking đã bị hủy", {
          description: "Thông tin sân đã được cập nhật",
          duration: 3000,
        });
      }
    };

    const handleTestResponse = (data) => {
      console.log("🧪 Test response:", data);
    };

    const handleTestBroadcast = (data) => {
      console.log("📢 Test broadcast received:", data);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("joinedPublicRoom", handleJoinedRoom);
    socket.on("leftPublicRoom", handleLeftRoom);
    socket.on("public_booking_created", handleBookingCreated);
    socket.on("public_booking_updated", handleBookingUpdated);
    socket.on("public_booking_cancelled", handleBookingCancelled);
    socket.on("test_public_response", handleTestResponse);
    socket.on("test_public_broadcast", handleTestBroadcast);

    if (socket.connected) {
      console.log("🚀 Socket already connected, joining room...");
      socket.emit("joinPublicRoom", { sportCenterId: id });
    }

    return () => {
      console.log("🧹 Cleaning up WebSocket listeners for SportCenter:", id);

      if (socket.connected) {
        socket.emit("leavePublicRoom", { sportCenterId: id });
      }

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("joinedPublicRoom", handleJoinedRoom);
      socket.off("leftPublicRoom", handleLeftRoom);
      socket.off("public_booking_created", handleBookingCreated);
      socket.off("public_booking_updated", handleBookingUpdated);
      socket.off("public_booking_cancelled", handleBookingCancelled);
      socket.off("test_public_response", handleTestResponse);
      socket.off("test_public_broadcast", handleTestBroadcast);
    };
  }, [socket, id]);

  const handleRefreshData = async (showToast = true) => {
    try {
      setIsRefreshing(true);

      await refetch();

      if (sportCenter && selectedTimeSlots.length > 0) {
        checkSelectedSlotsAvailability();
      }

      setLastRefreshTime(new Date());

      if (showToast) {
        toast.success("Đã cập nhật thông tin sân", {
          description: "Dữ liệu đã được làm mới thành công",
        });
      }
    } catch (error) {
      console.error("Error refreshing data:", error);
      if (showToast) {
        toast.error("Không thể cập nhật thông tin sân");
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const checkSelectedSlotsAvailability = () => {
    if (!sportCenter || !sportCenter.courts || selectedTimeSlots.length === 0)
      return;

    const unavailableSlots = [];

    selectedTimeSlots.forEach((slot) => {
      const court = sportCenter.courts.find((c) => c._id === slot.courtId);
      if (!court) return;

      const isBooked =
        court.bookings &&
        court.bookings.some((booking) => {
          if (!isSameDay(new Date(booking.bookingDate), new Date(slot.date)))
            return false;

          if (booking.status === "cancelled" || booking.status === "no-show")
            return false;

          const bookingStartMinutes = convertTimeToMinutes(booking.startTime);
          const bookingEndMinutes = convertTimeToMinutes(booking.endTime);
          const slotStartMinutes = convertTimeToMinutes(slot.time);
          const slotEndMinutes = convertTimeToMinutes(slot.endTime);

          return (
            (slotStartMinutes >= bookingStartMinutes &&
              slotStartMinutes < bookingEndMinutes) ||
            (slotEndMinutes > bookingStartMinutes &&
              slotEndMinutes <= bookingEndMinutes) ||
            (slotStartMinutes <= bookingStartMinutes &&
              slotEndMinutes >= bookingEndMinutes)
          );
        });

      if (isBooked) {
        unavailableSlots.push(slot);
      }
    });

    if (unavailableSlots.length > 0) {
      setUnavailableSelectedSlots(unavailableSlots);
    }
  };

  useEffect(() => {
    if (unavailableSelectedSlots.length > 0) {
      setSelectedTimeSlots((prev) =>
        prev.filter(
          (slot) =>
            !unavailableSelectedSlots.some(
              (unavail) =>
                unavail.courtId === slot.courtId &&
                unavail.time === slot.time &&
                isSameDay(new Date(unavail.date), new Date(slot.date))
            )
        )
      );

      setUnavailableSelectedSlots([]);
    }
  }, [unavailableSelectedSlots]);

  const [forceRefresh, setForceRefresh] = useState(0);

  const handleBookNow = useCallback(async () => {
    if (!isAuthenticated) {
      setShowLoginPrompt(true);
      return;
    }

    if (selectedTimeSlots.length === 0) {
      toast.error("Vui lòng chọn ít nhất một khung giờ");
      return;
    }

    if (!customerName || !customerPhone) {
      toast.error("Thông tin không đầy đủ");
      return;
    }

    try {
      setIsBookingLoading(true);

      checkSelectedSlotsAvailability();
      if (unavailableSelectedSlots.length > 0) {
        return;
      }

      const groupedBookings = groupTimeSlots(selectedTimeSlots);
      const createdBookings = [];

      const bookingPromises = groupedBookings.map((group) =>
        createBookingMutation.mutateAsync({
          customerId: user._id,
          sportCenterId: id,
          courtId: group.courtId,
          bookingDate: format(new Date(group.date), "yyyy-MM-dd"),
          startTime: group.startTime,
          endTime: group.endTime,
          price: group.totalPrice,
          customerName,
          customerPhone,
          customerEmail,
          notes,
        })
      );

      const results = await Promise.allSettled(bookingPromises);

      results.forEach((result) => {
        if (result.status === "fulfilled" && result.value?.data) {
          createdBookings.push(result.value.data);
        }
      });

      if (createdBookings.length === 0) {
        throw new Error("Không thể tạo booking nào");
      }

      if (sportCenter && createdBookings.length > 0) {
        const updatedCourts = sportCenter.courts.map((court) => {
          const newBookingsForCourt = createdBookings.filter(
            (booking) => booking.courtId === court._id
          );

          if (newBookingsForCourt.length > 0) {
            return {
              ...court,
              bookings: [...(court.bookings || []), ...newBookingsForCourt],
            };
          }

          return court;
        });

        setSportCenter((prev) => ({ ...prev, courts: updatedCourts }));
      }

      setForceRefresh((prev) => prev + 1);
      setSelectedTimeSlots([]);

      if (socket && socket.connected && createdBookings.length > 0) {
        socket.emit("booking_created", {
          sportCenterId: id,
          bookings: createdBookings,
        });
      }

      setTimeout(() => {
        queryClient.invalidateQueries(["sportCenter", id]);
      }, 100);

      toast.success(`Đặt sân thành công!`, {
        description: `Đã tạo ${createdBookings.length} booking`,
        duration: 3000,
      });
    } catch (error) {
      console.error("Booking error:", error);
      toast.error("Đặt sân thất bại", {
        description: error.response?.data?.message || "Đã có lỗi xảy ra",
      });
    } finally {
      setIsBookingLoading(false);
    }
  }, [
    isAuthenticated,
    selectedTimeSlots,
    customerName,
    customerPhone,
    unavailableSelectedSlots,
    user,
    id,
    customerEmail,
    notes,
    sportCenter,
    socket,
    queryClient,
    createBookingMutation,
  ]);

  const handleLoginRedirect = () => {
    localStorage.setItem(
      "pendingBooking",
      JSON.stringify({
        sportCenterId: id,
        selectedTimeSlots,
        notes,
      })
    );

    navigate("/login", { state: { from: `/sport-centers/${id}` } });
  };

  const testWebSocketConnection = () => {
    if (!socket || !socket.connected) {
      toast.error("WebSocket chưa kết nối");
      return;
    }

    console.log("🧪 Testing WebSocket connection...");
    socket.emit("test_public_event", {
      sportCenterId: id,
      message: `Test from SportCenter ${id} at ${new Date().toISOString()}`,
    });

    toast.info("Đã gửi test message", {
      description: "Kiểm tra console để xem kết quả",
    });
  };

  const [connectionLatency, setConnectionLatency] = useState(null);
  const [lastEventTime, setLastEventTime] = useState(null);
  const [eventsReceived, setEventsReceived] = useState(0);

  const lastUpdateRef = useRef(Date.now());
  const updateTimeoutRef = useRef(null);
  const heartbeatIntervalRef = useRef(null);

  const debouncedRefresh = useCallback(
    debounce(async (showToast = false) => {
      try {
        setIsRefreshing(true);
        await refetch();

        if (sportCenter && selectedTimeSlots.length > 0) {
          checkSelectedSlotsAvailability();
        }

        setLastRefreshTime(new Date());
        lastUpdateRef.current = Date.now();

        if (showToast) {
          toast.success("Dữ liệu đã được cập nhật", {
            description: "Thông tin sân đã được làm mới",
            duration: 2000,
          });
        }
      } catch (error) {
        console.error("Error refreshing data:", error);
        if (showToast) {
          toast.error("Không thể cập nhật dữ liệu");
        }
      } finally {
        setIsRefreshing(false);
      }
    }, 200),
    [refetch, sportCenter, selectedTimeSlots]
  );

  const handleBookingCreated = useCallback(
    (data) => {
      console.log("📅 New booking created:", data);
      setEventsReceived((prev) => prev + 1);
      setLastEventTime(Date.now());

      if (data?.sportCenterId === id) {
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
        }

        updateTimeoutRef.current = setTimeout(() => {
          debouncedRefresh(false);
          updateTimeoutRef.current = null;
        }, 100);
      }
    },
    [id, debouncedRefresh]
  );

  const handleBookingUpdated = useCallback(
    (data) => {
      console.log("🔄 Booking updated:", data);
      setEventsReceived((prev) => prev + 1);
      setLastEventTime(Date.now());

      if (data?.sportCenterId === id) {
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
        }

        updateTimeoutRef.current = setTimeout(() => {
          debouncedRefresh(false);
          updateTimeoutRef.current = null;
        }, 100);
      }
    },
    [id, debouncedRefresh]
  );

  const handleBookingCancelled = useCallback(
    (data) => {
      console.log("❌ Booking cancelled:", data);
      setEventsReceived((prev) => prev + 1);
      setLastEventTime(Date.now());

      if (data?.sportCenterId === id) {
        debouncedRefresh(false);

        toast.info("Booking đã bị hủy", {
          description: "Thông tin sân đã được cập nhật",
          duration: 3000,
        });
      }
    },
    [id, debouncedRefresh]
  );

  useEffect(() => {
    if (!socket || !socket.connected) return;

    const heartbeat = () => {
      const startTime = Date.now();
      socket.emit("ping");

      const handlePong = (data) => {
        const latency = Date.now() - startTime;
        setConnectionLatency(latency);
        socket.off("pong", handlePong);
      };

      socket.on("pong", handlePong);
    };

    heartbeatIntervalRef.current = setInterval(heartbeat, 30000);

    heartbeat();

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
    };
  }, [socket]);

  useEffect(() => {
    if (!socket || !id) return;

    console.log("🔌 Setting up optimized WebSocket for SportCenter:", id);
    setSocketConnected(socket.connected);

    const handleConnect = () => {
      console.log("✅ Socket connected");
      setSocketConnected(true);
      socket.emit("joinPublicRoom", { sportCenterId: id });
    };

    const handleDisconnect = () => {
      console.log("❌ Socket disconnected");
      setSocketConnected(false);
      setRoomJoined(false);
      setConnectionLatency(null);
    };

    const handleJoinedRoom = (data) => {
      console.log("✅ Joined public room successfully:", data);
      setRoomJoined(true);
    };

    const handleLeftRoom = (data) => {
      console.log("👋 Left public room:", data);
      setRoomJoined(false);
    };

    const eventOptions = { passive: true };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("joinedPublicRoom", handleJoinedRoom);
    socket.on("leftPublicRoom", handleLeftRoom);
    socket.on("public_booking_created", handleBookingCreated);
    socket.on("public_booking_updated", handleBookingUpdated);
    socket.on("public_booking_cancelled", handleBookingCancelled);

    if (socket.connected) {
      console.log("🚀 Socket already connected, joining room...");
      socket.emit("joinPublicRoom", { sportCenterId: id });
    }

    return () => {
      console.log(
        "🧹 Cleaning up optimized WebSocket listeners for SportCenter:",
        id
      );

      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }

      if (socket.connected) {
        socket.emit("leavePublicRoom", { sportCenterId: id });
      }

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("joinedPublicRoom", handleJoinedRoom);
      socket.off("leftPublicRoom", handleLeftRoom);
      socket.off("public_booking_created", handleBookingCreated);
      socket.off("public_booking_updated", handleBookingUpdated);
      socket.off("public_booking_cancelled", handleBookingCancelled);
    };
  }, [
    socket,
    id,
    handleBookingCreated,
    handleBookingUpdated,
    handleBookingCancelled,
  ]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isError || !sportCenter) {
    return <div className="flex justify-center items-center h-screen"></div>;
  }

  return (
    <div className="w-full p-0 m-0">
      {/* Header với ảnh Swiper - giữ nguyên */}
      <div className="relative w-full h-[100vh] overflow-hidden">
        {galleryImages.length > 0 ? (
          <Swiper
            modules={[Navigation, Pagination, Autoplay]}
            spaceBetween={0}
            slidesPerView={1}
            navigation={false}
            pagination={false}
            loop={true}
            autoplay={{
              delay: 2000,
              disableOnInteraction: false,
            }}
            speed={500}
            className="w-full h-full"
          >
            {galleryImages.map((image, index) => (
              <SwiperSlide key={index} className="w-full h-full">
                <img
                  src={image}
                  alt={`${sportCenter.name} - ảnh ${index + 1}`}
                  className="w-full h-full object-cover"
                />
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <img
            src={"/placeholders/sport-center-bg.jpg"}
            alt={sportCenter.name}
            className="w-full h-full object-cover"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/60 to-black/85"></div>

        {/* Thông tin sân - giữ nguyên */}
        <div className="absolute bottom-0 left-0 right-0 z-10">
          <div className="container mx-auto px-4 py-6">
            <div className="inline-block bg-black/20 backdrop-blur-md border border-white/30 shadow-2xl rounded-lg p-4 mb-4">
              <div className="flex items-center gap-4 mb-3">
                <div className="w-16 h-16 rounded-md border-2 border-white overflow-hidden bg-white flex items-center justify-center shadow-lg">
                  <img
                    src={
                      sportCenter.avatarImage ||
                      "/placeholders/sport-center-avatar.jpg"
                    }
                    alt={`${sportCenter.name} logo`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-white mb-1 drop-shadow-2xl whitespace-nowrap">
                    {sportCenter.name}
                  </h1>
                  <div className="flex items-center gap-1 text-gray-100 mb-2">
                    <IconLocationPin className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm drop-shadow-lg font-medium">
                      {sportCenter.address?.street &&
                        `${sportCenter.address.street}, `}
                      {sportCenter.address?.ward &&
                        `${sportCenter.address.ward}, `}

                      {sportCenter.address?.province}
                    </span>
                  </div>
                </div>
              </div>

              {sportCenter.ownerId && (
                <div className="flex flex-wrap gap-4 text-white">
                  <div className="flex gap-2 items-center text-sm whitespace-nowrap">
                    <Mail className="w-4 h-4 flex-shrink-0" />
                    <span className="drop-shadow-lg font-medium">
                      {sportCenter.ownerId.email}
                    </span>
                  </div>
                  <div className="flex gap-2 items-center text-sm whitespace-nowrap">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <span className="drop-shadow-lg font-medium">
                      {sportCenter.ownerId.phone}
                    </span>
                  </div>
                  {sportCenter.latitude && sportCenter.longitude && (
                    <a
                      href={`https://www.google.com/maps?q=${sportCenter.latitude},${sportCenter.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex gap-2 items-center text-white cursor-pointer hover:text-blue-200 transition-colors text-sm whitespace-nowrap"
                    >
                      <MapPin className="w-4 h-4 flex-shrink-0" />
                      <span className="drop-shadow-lg font-medium">
                        Xem vị trí
                      </span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Amenities */}
            {sportCenter.amenities && sportCenter.amenities.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-0">
                {sportCenter.amenities.slice(0, 6).map((amenity, index) => (
                  <div
                    key={index}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs ${getAmenityBadgeColor(
                      index
                    )} backdrop-blur-sm shadow-lg border border-white/20`}
                  >
                    <Check size={10} />
                    <span className="font-medium">{amenity}</span>
                  </div>
                ))}
                {sportCenter.amenities.length > 6 && (
                  <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs bg-gray-100/80 text-gray-700 backdrop-blur-sm shadow-lg border border-white/20">
                    <span className="font-medium">
                      +{sportCenter.amenities.length - 6} tiện ích khác
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main content với grid layout - giữ nguyên */}
      <div
        className="w-full py-6 px-4"
        style={{ minHeight: "100vh", overflowY: "visible" }}
      >
        <div className="grid grid-cols-12 gap-3">
          {/* Left column - Content với tab */}
          <div className="col-span-12 lg:col-span-9">
            <Card className="p-5 shadow-lg relative">
              {/* Thêm chỉ báo thời gian cập nhật */}
              <div className="absolute top-3 right-3 text-xs text-gray-500 flex items-center gap-2">
                <span>
                  Cập nhật:{" "}
                  {lastRefreshTime.toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => handleRefreshData(true)}
                  disabled={isRefreshing}
                >
                  <RefreshCw
                    className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`}
                  />
                </Button>
              </div>

              {/* Tab Navigation - chỉ ở đây */}
              <div className="flex mb-6 border-b border-gray-200">
                <button
                  onClick={() => setActiveTab("booking")}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === "booking"
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  Đặt sân
                </button>
                <button
                  onClick={() => setActiveTab("reviews")}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === "reviews"
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  Đánh giá
                </button>
              </div>

              {/* Tab Content */}
              {activeTab === "booking" && (
                <CourtListDetail
                  courts={sportCenter.courts || []}
                  onSelectTimeSlot={handleSelectTimeSlot}
                  selectedTimeSlots={selectedTimeSlots}
                  currentUserId={user?._id}
                  forceRefresh={forceRefresh} // Truyền forceRefresh xuống component con
                />
              )}

              {activeTab === "reviews" && (
                <CommentSection sportCenterId={sportCenter._id} />
              )}
            </Card>
          </div>

          {/* Right column - Booking Card - giữ nguyên hoàn toàn */}
          <div className="col-span-12 lg:col-span-3" ref={columnRef}>
            <div
              ref={bookingCardRef}
              style={{
                position: isSticky ? "fixed" : "relative",
                top: isSticky ? "98px" : "auto",
                width: isSticky
                  ? columnRef.current?.offsetWidth + "px"
                  : "100%",
                zIndex: 40,
              }}
            >
              <Card className="p-6 shadow-lg bg-white">
                {selectedTimeSlots.length > 0 ? (
                  <div className="flex flex-col h-full">
                    <div className="text-center">
                      <h2 className="text-4xl font-bold">
                        {totalPrice.toLocaleString()}đ
                      </h2>
                      <p className="text-sm text-gray-700 mt-1 mb-3">
                        {selectedTimeSlots.length} Khung giờ đã chọn
                      </p>
                    </div>

                    <div className="flex-1 overflow-auto mb-3 max-h-[430px] overflow-y-auto">
                      {Object.entries(groupedTimeSlots).map(
                        ([dateKey, courts]) => (
                          <div
                            key={dateKey}
                            className="pb-2 rounded-md w-full text-left"
                          >
                            <div className="font-medium text-gray-800">
                              {format(new Date(dateKey), "EEEE, dd/MM/yyyy", {
                                locale: vi,
                              })}
                            </div>

                            {Object.values(courts).map((court, courtIdx) => (
                              <div key={courtIdx} className="mb-0 last:mb-0">
                                <div className="text-sm font-medium text-black mt-2">
                                  {court.courtName}
                                </div>
                                <div className="flex flex-col gap-1 mt-1">
                                  {court.slots.map((slot, slotIdx) => {
                                    const originalIndex =
                                      selectedTimeSlots.findIndex(
                                        (s) =>
                                          s.courtId === slot.courtId &&
                                          s.time === slot.time &&
                                          format(
                                            new Date(s.date),
                                            "yyyy-MM-dd"
                                          ) === dateKey
                                      );

                                    return (
                                      <div
                                        key={slotIdx}
                                        className="bg-pink-100 text-black w-full px-2 py-1 rounded flex items-center justify-between gap-1 text-[16px] font-semibold"
                                      >
                                        <span>{`${slot.time} - ${slot.endTime}`}</span>
                                        <span>
                                          {slot.price.toLocaleString()}đ
                                        </span>
                                        <button
                                          onClick={() =>
                                            removeTimeSlot(originalIndex)
                                          }
                                          className="ml-1 text-gray-700 hover:text-gray-600"
                                        >
                                          <X size={20} />
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>

                    <button
                      className={`w-full py-3 mt-3 rounded-md font-medium transition-colors text-white ${
                        isBookingLoading
                          ? "bg-gray-500 cursor-not-allowed"
                          : "bg-[#C10230] hover:bg-[#A0012A]"
                      }`}
                      onClick={handleBookNow}
                      disabled={isBookingLoading}
                    >
                      {isBookingLoading ? "Đang xử lý..." : "Đặt sân ngay"}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col h-full">
                    <div className="flex-1 flex flex-col items-center justify-center">
                      <div className="w-36 h-36 text-gray-300">
                        <Calendar className="w-full h-full" strokeWidth={2} />
                      </div>
                      <h3 className="text-xl font-medium text-gray-800 my-3">
                        Chưa chọn khung giờ
                      </h3>
                    </div>

                    <button
                      className="w-full py-3 mt-3 rounded-md font-medium transition-colors bg-[#FEABBF] text-white cursor-not-allowed"
                      disabled
                    >
                      Đặt sân ngay
                    </button>
                  </div>
                )}
              </Card>
            </div>

            {isSticky && (
              <div
                style={{
                  height: bookingCardRef.current?.offsetHeight + "px",
                }}
              ></div>
            )}
          </div>
        </div>
      </div>

      {/* Dialog đăng nhập - giữ nguyên */}
      {showLoginPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-center mb-4">
              <AlertCircle className="h-12 w-12 text-orange-500" />
            </div>
            <h3 className="text-xl font-bold text-center mb-2">
              Yêu cầu đăng nhập
            </h3>
            <p className="text-gray-600 text-center mb-6">
              Bạn cần đăng nhập để tiếp tục đặt sân. Đăng nhập ngay để hoàn tất
              quá trình đặt sân.
            </p>
            <div className="flex gap-3">
              <button
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 px-4 rounded-md"
                onClick={() => setShowLoginPrompt(false)}
              >
                Để sau
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// THÊM: Utility function cho debouncing
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
