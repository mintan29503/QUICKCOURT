import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format số thành chuỗi tiền tệ VND
 * @param {number} amount - Số tiền cần format
 * @returns {string} Chuỗi tiền tệ đã được format
 */
export function formatCurrency(amount) {
  // Đảm bảo amount là số
  if (amount === null || amount === undefined) {
    return "0 ₫";
  }

  // Chuyển đổi thành số nếu là chuỗi
  const numericAmount = typeof amount === "string" ? parseFloat(amount) : amount;

  // Format theo định dạng tiền tệ Việt Nam
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(numericAmount);
}

/**
 * Format ngày giờ
 * @param {Date|string} dateTimeStr - Đối tượng Date hoặc chuỗi ngày giờ
 * @returns {string} Ngày giờ đã được format
 */
export function formatDateTime(dateTimeStr) {
  if (!dateTimeStr) return "";

  const date = new Date(dateTimeStr);

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format chỉ ngày
 * @param {Date|string} dateStr - Đối tượng Date hoặc chuỗi ngày
 * @returns {string} Ngày đã được format
 */
export function formatDate(dateStr) {
  if (!dateStr) return "";

  const date = new Date(dateStr);

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
