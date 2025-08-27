import React, { useState, useEffect } from "react";
import { useSocket } from "@/store/SocketContext";
import { Bell } from "lucide-react";
import { IconBell } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { cn } from "@/lib/utils";

const NotificationBell = () => {
  const { socket, notifications, markAsRead, clearNotifications } = useSocket();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const [isConnected, setIsConnected] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!socket) return;

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    setIsConnected(socket.connected);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket]);

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);
    setOpen(false);

    if (notification.type === "NEW_BOOKING") {
      navigate("/employee/managebooking");
    }
  };

  const requestNotificationPermission = async () => {
    if (window.Notification) {
      if (
        Notification.permission !== "granted" &&
        Notification.permission !== "denied"
      ) {
        await Notification.requestPermission();
      }
    }
  };

  React.useEffect(() => {
    requestNotificationPermission();
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative">
          <IconBell size={30} color="black" stroke={1} strokeLinejoin="miter" />

          <div
            className={cn(
              "absolute top-0 w-2 h-2 rounded-full",
              isConnected ? "bg-green-500" : "bg-red-500"
            )}
          />

          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none transform rounded-full bg-red-600 text-white min-w-[18px] min-h-[18px]">
              {unreadCount}
            </span>
          )}
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold">Thông báo</h4>
            <div
              className={cn(
                "w-2 h-2 rounded-full",
                isConnected ? "bg-green-500" : "bg-red-500"
              )}
            />
            <span className="text-xs text-gray-500">
              {isConnected ? "Đã kết nối" : "Mất kết nối"}
            </span>
          </div>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length > 0 ? (
            notifications.map((notification, index) => (
              <div
                key={index}
                className={cn(
                  "p-4 border-b cursor-pointer hover:bg-gray-50",
                  !notification.read && "bg-blue-50"
                )}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex justify-between items-start">
                  <h5 className="font-medium text-sm">{notification.title}</h5>
                  <span className="text-xs text-gray-500">
                    {notification.createdAt &&
                      formatDistanceToNow(new Date(notification.createdAt), {
                        addSuffix: true,
                        locale: vi,
                      })}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {notification.message}
                </p>
                {notification.data?.bookingDate && (
                  <div className="mt-1 text-xs text-gray-500">
                    Ngày:{" "}
                    {new Date(notification.data.bookingDate).toLocaleDateString(
                      "vi-VN"
                    )}
                    <br />
                    Giờ: {notification.data.startTime} -{" "}
                    {notification.data.endTime}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-8">
              <Bell size={24} className="text-gray-400" />
              <p className="text-gray-500 mt-2">Không có thông báo</p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
