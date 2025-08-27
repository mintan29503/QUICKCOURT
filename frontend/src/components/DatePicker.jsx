import React, { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

const DatePicker = ({
  value,
  onValueChange,
  placeholder = "Chọn ngày",
  className = "",
  disabled = false,
  minDate,
  maxDate,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(
    value ? new Date(value) : new Date()
  );
  const containerRef = useRef(null);

  const months = [
    "Tháng 1",
    "Tháng 2",
    "Tháng 3",
    "Tháng 4",
    "Tháng 5",
    "Tháng 6",
    "Tháng 7",
    "Tháng 8",
    "Tháng 9",
    "Tháng 10",
    "Tháng 11",
    "Tháng 12",
  ];

  const weekDays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

  const displayValue = value ? value.toLocaleDateString("vi-VN") : "";

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Generate calendar days
  const generateCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const firstDayWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const days = [];

    // Previous month's trailing days
    for (let i = firstDayWeek - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      days.push({
        date,
        isCurrentMonth: false,
        isToday: isToday(date),
        isSelected: value && isSameDay(date, value),
        isDisabled: isDateDisabled(date),
      });
    }

    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      days.push({
        date,
        isCurrentMonth: true,
        isToday: isToday(date),
        isSelected: value && isSameDay(date, value),
        isDisabled: isDateDisabled(date),
      });
    }

    // Next month's leading days
    const remainingDays = 42 - days.length; // 6 rows * 7 days
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(year, month + 1, day);
      days.push({
        date,
        isCurrentMonth: false,
        isToday: isToday(date),
        isSelected: value && isSameDay(date, value),
        isDisabled: isDateDisabled(date),
      });
    }

    return days;
  };

  const isToday = (date) => {
    const today = new Date();
    return isSameDay(date, today);
  };

  const isSameDay = (date1, date2) => {
    return (
      date1.getDate() === date2.getDate() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getFullYear() === date2.getFullYear()
    );
  };

  const isDateDisabled = (date) => {
    if (minDate) {
      // So sánh chỉ ngày tháng năm, bỏ qua giờ phút giây
      const minYear = minDate.getFullYear();
      const minMonth = minDate.getMonth();
      const minDay = minDate.getDate();
      
      const dateYear = date.getFullYear();
      const dateMonth = date.getMonth();
      const dateDay = date.getDate();
      
      // Nếu năm nhỏ hơn hoặc năm bằng nhưng tháng nhỏ hơn hoặc năm/tháng bằng nhưng ngày nhỏ hơn
      if (dateYear < minYear || 
          (dateYear === minYear && dateMonth < minMonth) ||
          (dateYear === minYear && dateMonth === minMonth && dateDay < minDay)) {
        return true;
      }
    }
    
    if (maxDate) {
      // Tương tự cho maxDate
      const maxYear = maxDate.getFullYear();
      const maxMonth = maxDate.getMonth();
      const maxDay = maxDate.getDate();
      
      const dateYear = date.getFullYear();
      const dateMonth = date.getMonth();
      const dateDay = date.getDate();
      
      if (dateYear > maxYear || 
          (dateYear === maxYear && dateMonth > maxMonth) ||
          (dateYear === maxYear && dateMonth === maxMonth && dateDay > maxDay)) {
        return true;
      }
    }
    
    return false;
  };

  const handleDateSelect = (date) => {
    if (isDateDisabled(date)) return;
    onValueChange?.(date);
    setIsOpen(false);
  };

  const handlePrevMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1)
    );
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentMonth(today);
    handleDateSelect(today);
  };

  const calendarDays = generateCalendarDays();

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
          "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "hover:bg-accent hover:text-accent-foreground",
          "transition-colors duration-200"
        )}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={placeholder}
      >
        <div className="flex items-center gap-2">
          <svg
            className="h-4 w-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span
            className={
              displayValue ? "text-foreground" : "text-muted-foreground"
            }
          >
            {displayValue || placeholder}
          </span>
        </div>
        <svg
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform duration-200",
            isOpen && "rotate-180"
          )}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <polyline points="6,9 12,15 18,9" />
        </svg>
      </button>

      {/* Calendar Dropdown */}
      {isOpen && (
        <div className="absolute top-full z-50 mt-1 rounded-md border bg-popover text-popover-foreground shadow-lg">
          <div className="p-3 w-[260px]">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1 hover:bg-accent rounded-md transition-colors"
                aria-label="Tháng trước"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <polyline points="15,18 9,12 15,6" />
                </svg>
              </button>

              <div className="font-medium text-sm">
                {months[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1 hover:bg-accent rounded-md transition-colors"
                aria-label="Tháng sau"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <polyline points="9,18 15,12 9,6" />
                </svg>
              </button>
            </div>

            {/* Week Days Header */}
            <div className="grid grid-cols-7 mb-2">
              {weekDays.map((day) => (
                <div
                  key={day}
                  className="h-7 w-7 flex items-center justify-center text-xs font-medium text-muted-foreground"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 mb-3">
              {calendarDays.map((day, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleDateSelect(day.date)}
                  disabled={day.isDisabled}
                  className={cn(
                    "h-7 w-7 flex items-center justify-center text-xs rounded-md transition-colors",
                    "hover:bg-accent hover:text-accent-foreground",
                    "disabled:cursor-not-allowed disabled:opacity-30",
                    !day.isCurrentMonth && "text-muted-foreground/50",
                    day.isToday && "bg-accent font-medium",
                    day.isSelected &&
                      "bg-primary text-primary-foreground font-medium hover:bg-primary"
                  )}
                >
                  {day.date.getDate()}
                </button>
              ))}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center pt-2 border-t">
              <button
                type="button"
                onClick={handleToday}
                className="text-xs text-primary hover:underline"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
