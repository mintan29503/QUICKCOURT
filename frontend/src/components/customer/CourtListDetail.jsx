import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Clock, Calendar, BadgeCheck, DollarSign } from "lucide-react";
import DatePicker from "@/components/DatePicker";
import { IconRosetteDiscountCheckFilled } from "@tabler/icons-react";
import {
  addDays,
  format,
  isWithinInterval,
  isToday,
  isSameDay,
  addMinutes,
  parseISO,
} from "date-fns";
import { vi } from "date-fns/locale";

const convertTimeToMinutes = (timeString) => {
  const [hours, minutes] = timeString.split(":").map(Number);
  return hours * 60 + minutes;
};

const getCourtTypeBadgeColor = (name) => {
  let hashCode = 0;
  for (let i = 0; i < name?.length || 0; i++) {
    hashCode = name.charCodeAt(i) + ((hashCode << 5) - hashCode);
  }

  const colors = [
    "bg-blue-100/70 text-blue-700",
    "bg-green-100/70 text-green-700",
    "bg-amber-100/70 text-amber-700",
    "bg-purple-100/70 text-purple-700",
    "bg-pink-100/70 text-pink-700",
    "bg-indigo-100/70 text-indigo-700",
    "bg-rose-100/70 text-rose-700",
  ];

  const index = Math.abs(hashCode) % colors.length;
  return colors[index];
};

const CourtListDetail = ({
  courts,
  onSelectTimeSlot,
  selectedTimeSlots,
  currentUserId,
  forceRefresh = 0,
}) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [availableTimeSlots, setAvailableTimeSlots] = useState({});
  const [selectedCourtId, setSelectedCourtId] = useState(null);

  const maxDate = addDays(new Date(), 7);

  useEffect(() => {
    if (courts && courts.length > 0 && !selectedCourtId) {
      setSelectedCourtId(courts[0]._id);
    }
  }, [courts, selectedCourtId]);

  const allTimeSlots = useMemo(() => {
    return [];
  }, []);

  useEffect(() => {
    if (!courts || courts.length === 0 || !selectedDate) return;

    const dayOfWeek = selectedDate.getDay();
    const selectedDateStr = format(selectedDate, "yyyy-MM-dd");
    const result = {};

    courts.forEach((court) => {
      const operatingHour = court.operatingHour?.find(
        (hour) => hour.dayOfWeek === dayOfWeek
      );

      if (!operatingHour) {
        result[court._id] = [];
        return;
      }

      const openTimeParts = operatingHour.open.split(":");
      const closeTimeParts = operatingHour.close.split(":");

      const openHour = parseInt(openTimeParts[0]);
      const openMinute = parseInt(openTimeParts[1]);
      const closeHour = parseInt(closeTimeParts[0]);
      const closeMinute = parseInt(closeTimeParts[1]);

      const courtTimeSlots = [];
      let currentTime = new Date();
      currentTime.setHours(openHour, openMinute, 0, 0);

      const endTime = new Date();
      endTime.setHours(closeHour, closeMinute, 0, 0);

      while (currentTime < endTime) {
        const startTime = format(currentTime, "HH:mm");
        const slotEnd = new Date(currentTime);
        slotEnd.setMinutes(slotEnd.getMinutes() + 30);
        const endTime = format(slotEnd, "HH:mm");

        const slot = {
          startTime,
          endTime,
          display: `${startTime} - ${endTime}`,
          available: true,
          price: court.defaultPrice,
          status: "AVAILABLE",
          reason: null,
          specialPriceInfo: null,
        };

        if (court.timeSlotPolicies && court.timeSlotPolicies.length > 0) {
          const specialDatePolicies = court.timeSlotPolicies
            .filter(
              (policy) =>
                policy.ruleType === "SPECIAL_DATE_BUSY" ||
                policy.ruleType === "SPECIAL_DATE_PRICE"
            )
            .filter((policy) => {
              if (!policy.date) return false;
              return isSameDay(new Date(policy.date), selectedDate);
            });

          const weeklyPolicies = court.timeSlotPolicies
            .filter(
              (policy) =>
                policy.ruleType === "FIXED_WEEKLY_PRICE" ||
                policy.ruleType === "WEEKLY_BUSY_SLOT"
            )
            .filter((policy) => {
              if (!policy.dayOfWeek || !Array.isArray(policy.dayOfWeek))
                return false;
              return policy.dayOfWeek.includes(dayOfWeek);
            });

          for (const policy of specialDatePolicies) {
            if (policy.isActive !== undefined && !policy.isActive) continue;

            const policyStartParts = policy.startTime.split(":");
            const policyEndParts = policy.endTime.split(":");

            const policyStart = new Date();
            policyStart.setHours(
              parseInt(policyStartParts[0]),
              parseInt(policyStartParts[1]),
              0,
              0
            );

            const policyEnd = new Date();
            policyEnd.setHours(
              parseInt(policyEndParts[0]),
              parseInt(policyEndParts[1]),
              0,
              0
            );

            const slotTime = new Date(currentTime);

            if (slotTime >= policyStart && slotTime < policyEnd) {
              if (policy.ruleType === "SPECIAL_DATE_BUSY") {
                slot.available = false;
                slot.reason = policy.reason || "Đang bận";
                slot.status = "BUSY";
              } else if (policy.ruleType === "SPECIAL_DATE_PRICE") {
                slot.price = policy.price;
                slot.specialPriceInfo = "Giá đặc biệt";
              }
            }
          }

          for (const policy of weeklyPolicies) {
            if (policy.isActive !== undefined && !policy.isActive) continue;

            if (policy.validFrom) {
              const validFrom = new Date(policy.validFrom);
              if (selectedDate < validFrom) continue;
            }

            if (policy.validTo) {
              const validTo = new Date(policy.validTo);
              if (selectedDate > validTo) continue;
            }

            const policyStartParts = policy.startTime.split(":");
            const policyEndParts = policy.endTime.split(":");

            const policyStart = new Date();
            policyStart.setHours(
              parseInt(policyStartParts[0]),
              parseInt(policyStartParts[1]),
              0,
              0
            );

            const policyEnd = new Date();
            policyEnd.setHours(
              parseInt(policyEndParts[0]),
              parseInt(policyEndParts[1]),
              0,
              0
            );

            const slotTime = new Date(currentTime);

            if (slotTime >= policyStart && slotTime < policyEnd) {
              if (policy.ruleType === "WEEKLY_BUSY_SLOT") {
                slot.available = false;
                slot.reason = policy.reason || "Sân bận";
                slot.status = "BUSY";
              } else if (policy.ruleType === "FIXED_WEEKLY_PRICE") {
                slot.price = policy.price;
                slot.specialPriceInfo = "Giá đặc biệt";
              }
            }
          }
        }

        if (isToday(selectedDate)) {
          const now = new Date();
          if (currentTime < now) {
            slot.available = false;
            slot.reason = "Đã qua";
            slot.status = "PAST";
          }
        }

        if (court.bookings && court.bookings.length > 0) {
          const isBooked = court.bookings.some((booking) => {
            const bookingDate = new Date(booking.bookingDate);
            const isSameBookingDate = isSameDay(bookingDate, selectedDate);

            if (!isSameBookingDate) return false;
            if (booking.status === "cancelled" || booking.status === "no-show")
              return false;

            const bookingStartMinutes = convertTimeToMinutes(booking.startTime);
            const bookingEndMinutes = convertTimeToMinutes(booking.endTime);
            const slotStartMinutes = convertTimeToMinutes(slot.startTime);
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
            slot.available = false;
            slot.reason = "Đã đặt";
            slot.status = "BOOKED";
          }
        }

        courtTimeSlots.push(slot);

        currentTime.setMinutes(currentTime.getMinutes() + 30);
      }

      result[court._id] = courtTimeSlots;
    });

    setAvailableTimeSlots(result);
  }, [courts, selectedDate, forceRefresh]);

  const handleTimeSlotClick = (court, timeSlot, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!timeSlot.available) return;

    onSelectTimeSlot({
      courtId: court._id,
      courtName: court.name,
      date: selectedDate,
      time: timeSlot.startTime,
      endTime: timeSlot.endTime,
      price: timeSlot.price,
    });
  };

  const isTimeSlotSelected = (courtId, startTime) => {
    return selectedTimeSlots.some(
      (ts) =>
        ts.courtId === courtId &&
        ts.time === startTime &&
        isSameDay(new Date(ts.date), selectedDate)
    );
  };

  const isTimeSlotInSelectedRange = (courtId, slotStartTime, slotDate) => {
    const formattedSlotDate = format(new Date(slotDate), "yyyy-MM-dd");

    for (const selectedSlot of selectedTimeSlots) {
      if (
        selectedSlot.courtId === courtId &&
        format(new Date(selectedSlot.date), "yyyy-MM-dd") === formattedSlotDate
      ) {
        const selectedStartTime = convertTimeToMinutes(selectedSlot.time);
        const selectedEndTime = convertTimeToMinutes(selectedSlot.endTime);
        const slotStartMinutes = convertTimeToMinutes(slotStartTime);
        const slotEndMinutes = convertTimeToMinutes(
          format(
            addMinutes(parseISO(`2000-01-01T${slotStartTime}`), 30),
            "HH:mm"
          )
        );

        if (
          (slotStartMinutes >= selectedStartTime &&
            slotStartMinutes < selectedEndTime) ||
          (slotEndMinutes > selectedStartTime &&
            slotEndMinutes <= selectedEndTime) ||
          (slotStartMinutes <= selectedStartTime &&
            slotEndMinutes >= selectedEndTime)
        ) {
          return true;
        }
      }
    }

    return false;
  };

  const isBookedByCurrentUser = (court, slotStartTime) => {
    if (!currentUserId || !court.bookings || court.bookings.length === 0)
      return false;

    return court.bookings.some((booking) => {
      const bookingDate = new Date(booking.bookingDate);
      const isSameBookingDate = isSameDay(bookingDate, selectedDate);
      if (
        !isSameBookingDate ||
        booking.status === "cancelled" ||
        booking.status === "no-show"
      )
        return false;

      const bookingStartMinutes = convertTimeToMinutes(booking.startTime);
      const bookingEndMinutes = convertTimeToMinutes(booking.endTime);
      const slotStartMinutes = convertTimeToMinutes(slotStartTime);
      const slotEndMinutes = convertTimeToMinutes(
        format(addMinutes(parseISO(`2000-01-01T${slotStartTime}`), 30), "HH:mm")
      );

      const isInTimeRange =
        (slotStartMinutes >= bookingStartMinutes &&
          slotStartMinutes < bookingEndMinutes) ||
        (slotEndMinutes > bookingStartMinutes &&
          slotEndMinutes <= bookingEndMinutes) ||
        (slotStartMinutes <= bookingStartMinutes &&
          slotEndMinutes >= bookingEndMinutes);

      const customerIdValue =
        booking.customerId && booking.customerId._id
          ? booking.customerId._id
          : booking.customerId;

      return isInTimeRange && customerIdValue === currentUserId;
    });
  };

  if (!courts || courts.length === 0) {
    return (
      <div className="text-center p-10 bg-gray-50 rounded-lg">
        <p className="text-gray-500">Không có sân nào được tìm thấy</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-medium mb-0 flex items-center gap-1.5">
        Chọn ngày
      </h2>
      <div>
        <DatePicker
          value={selectedDate}
          onValueChange={setSelectedDate}
          minDate={new Date()}
          maxDate={maxDate}
          className="w-full"
        />
        <p className="mt-2 text-sm text-gray-500 italic flex items-center gap-1.5">
          <Clock className="h-4 w-4" />
          Bạn chỉ có thể đặt sân trong vòng 7 ngày kể từ hiện tại
        </p>
      </div>

      <div>
        <h2 className="text-xl font-medium mb-4 flex items-center gap-1.5">
          Chọn sân
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-6">
          {courts.map((court) => (
            <div
              key={court._id}
              className={`relative p-3 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                selectedCourtId === court._id
                  ? "border-blue-500 bg-blue-50 shadow-sm"
                  : "border-gray-200 hover:border-blue-300"
              }`}
              onClick={() => setSelectedCourtId(court._id)}
            >
              {selectedCourtId === court._id && (
                <div className="bg-white absolute -top-3 rounded-full -right-2.5">
                  <IconRosetteDiscountCheckFilled
                    size={24}
                    className="text-blue-600 "
                  />
                </div>
              )}

              <div className="flex items-center gap-1 mb-1.5">
                {court.courtTypeId?.imageIcon && (
                  <img
                    src={court.courtTypeId.imageIcon}
                    alt={court.courtTypeId.name}
                    className={`w-7 h-7 object-contain p-0.5 rounded ${
                      selectedCourtId === court._id ? "bg-green-100" : ""
                    }`}
                  />
                )}
                <h3 className="font-medium ml-2 text-base truncate">
                  {court.name}
                </h3>
              </div>

              <div className="flex flex-col gap-1 text-sm">
                <div
                  className={`inline-flex items-center w-fit px-2 py-0.5 rounded-full text-[10px] ${getCourtTypeBadgeColor(
                    court.courtTypeId?.name
                  )}`}
                >
                  {court.courtTypeId?.name || "Không xác định"}
                </div>

                <div
                  className={`flex items-center gap-1 mt-0.5 ${
                    selectedCourtId === court._id
                      ? "text-blue-700"
                      : "text-gray-600"
                  }`}
                >
                  <DollarSign className="h-3.5 w-3.5" />
                  <span
                    className={
                      selectedCourtId === court._id ? "font-medium" : ""
                    }
                  >
                    {court.defaultPrice.toLocaleString()}đ/giờ
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-medium text-xl">Chọn khung giờ</h4>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 bg-green-50 border border-green-200 rounded"></div>
              <span>Trống</span>
            </div>

            <div className="flex items-center gap-1">
              <div className="w-5 h-5 bg-purple-50 border border-purple-200 rounded"></div>
              <span>Đã booking</span>
            </div>

            <div className="flex items-center gap-1">
              <div className="relative w-5 h-5 bg-purple-100 border border-purple-300 rounded">
                <div className="absolute -top-1.5 -right-1.5 bg-white rounded-full z-10">
                  <IconRosetteDiscountCheckFilled
                    size={14}
                    className="text-purple-600"
                  />
                </div>
              </div>
              <span>Booking của bạn</span>
            </div>

            <div className="flex items-center gap-1">
              <div className="w-5 h-5 bg-yellow-50 border border-yellow-200 rounded"></div>
              <span>Giá đặc biệt</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 bg-red-50 border border-red-200 rounded"></div>
              <span>Bận</span>
            </div>
          </div>
        </div>

        {selectedCourtId && (
          <CardContent>
            {courts
              .filter((court) => court._id === selectedCourtId)
              .map((court) => (
                <div key={court._id}>
                  {!availableTimeSlots[court._id] ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                      {availableTimeSlots[court._id].map((slot, idx) => (
                        <button
                          key={idx}
                          onClick={(e) => handleTimeSlotClick(court, slot, e)}
                          disabled={!slot.available}
                          className={`
                            relative py-2 px-3 rounded-md border text-sm transition-all
                            focus:outline-none 
                            ${
                              slot.available
                                ? isTimeSlotInSelectedRange(
                                    court._id,
                                    slot.startTime,
                                    selectedDate
                                  )
                                  ? "bg-green-100 border-green-500 shadow-sm ring-2 ring-green-400 ring-opacity-50"
                                  : slot.specialPriceInfo
                                  ? "bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-200"
                                  : "bg-green-50 text-green-800 hover:bg-green-100 border-green-200"
                                : isBookedByCurrentUser(court, slot.startTime)
                                ? "bg-purple-100 text-purple-700 border-purple-300 cursor-not-allowed" // Màu riêng cho booking của người dùng
                                : slot.status === "BOOKED"
                                ? "bg-purple-50 text-purple-700 border-purple-200 cursor-not-allowed"
                                : slot.status === "BUSY"
                                ? "bg-red-50 text-red-700 border-red-200 cursor-not-allowed"
                                : slot.status === "PAST"
                                ? "bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed"
                                : "bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed"
                            }
                          `}
                        >
                          <div
                            className={`font-medium ${
                              isTimeSlotInSelectedRange(
                                court._id,
                                slot.startTime,
                                selectedDate
                              )
                                ? "text-green-800"
                                : ""
                            }`}
                          >
                            {slot.display}
                          </div>

                          {slot.available && (
                            <div
                              className={`text-[11px] mt-1 ${
                                isTimeSlotInSelectedRange(
                                  court._id,
                                  slot.startTime,
                                  selectedDate
                                )
                                  ? "text-green-700 font-medium"
                                  : slot.specialPriceInfo
                                  ? "text-amber-600"
                                  : "text-green-600"
                              }`}
                            >
                              {slot.price.toLocaleString()}đ
                            </div>
                          )}

                          {slot.available && slot.specialPriceInfo && (
                            <div className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[10px] px-1 py-0.5 rounded-full">
                              {slot.specialPriceInfo}
                            </div>
                          )}

                          {!slot.available &&
                            slot.status === "BUSY" &&
                            slot.reason && (
                              <div className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] px-1 py-0.5 rounded-full">
                                {slot.reason}
                              </div>
                            )}

                          {isTimeSlotInSelectedRange(
                            court._id,
                            slot.startTime,
                            selectedDate
                          ) && (
                            <div className="bg-white absolute rounded-full -top-3 -right-2.5">
                              <IconRosetteDiscountCheckFilled
                                size={18}
                                className="text-green-600 "
                              />
                            </div>
                          )}

                          {!slot.available &&
                            slot.status === "BOOKED" &&
                            isBookedByCurrentUser(court, slot.startTime) && (
                              <div className="bg-white absolute rounded-full -top-3 -right-2.5">
                                <IconRosetteDiscountCheckFilled
                                  size={18}
                                  className="text-purple-600"
                                />
                              </div>
                            )}

                          {!slot.available && slot.reason && (
                            <div className="text-[10px] mt-1 text-gray-500 truncate">
                              {isBookedByCurrentUser(court, slot.startTime)
                                ? "Booking của bạn"
                                : slot.reason}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </CardContent>
        )}
      </div>
    </div>
  );
};

export default CourtListDetail;
