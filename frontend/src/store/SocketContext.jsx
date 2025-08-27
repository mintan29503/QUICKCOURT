import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import Cookies from "js-cookie";
import { useEmployeeStore } from "@/store/EmployeeStore";
import { useOwnerStore } from "@/store/OwnerStore";
import { jwtDecode } from "jwt-decode";

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const { user: employeeUser } = useEmployeeStore();
  const { user: ownerUser } = useOwnerStore();

  useEffect(() => {
    const SOCKET_URL =
      import.meta.env.VITE_BACKEND_URL?.replace("/api", "") ||
      "http://localhost:3000";

    const newSocket = io(SOCKET_URL, {
      autoConnect: true,
      withCredentials: true,
    });

    newSocket.on("connect", () => {
      console.log("Connected to WebSocket server");

      authenticateSocket(newSocket);
    });

    newSocket.on("booking_notification", (data) => {
      console.log("Booking notification received:", data);
      handleNewNotification(data);
    });

    newSocket.on("connect_error", (err) => {
      console.error("Socket connection error:", err);
    });

    setSocket(newSocket);

    return () => {
      if (newSocket) {
        newSocket.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    if (socket && (employeeUser || ownerUser)) {
      authenticateSocket(socket);
    }
  }, [socket, employeeUser, ownerUser]);

  const authenticateSocket = (socketInstance) => {
    if (!socketInstance) return;

    let currentUser = null;
    let currentRole = null;
    let token = null;

    if (employeeUser) {
      currentUser = employeeUser;
      currentRole = "Employee";
      token = Cookies.get("employeeToken");
    } else if (ownerUser) {
      currentUser = ownerUser;
      currentRole = "Owner";
      token = Cookies.get("ownerToken");
    }

    if (currentUser && token) {
      try {
        const decodedToken = jwtDecode(token);

        socketInstance.emit("auth", {
          userId: currentUser._id,
          role: currentRole,
          sportCenterId:
            currentUser.sportCenterId?._id || currentUser.sportCenterId,
          token: token,
        });

        console.log("Socket authenticated:", {
          userId: currentUser._id,
          role: currentRole,
        });
      } catch (error) {
        console.error("Socket authentication error:", error);
      }
    }
  };

  const handleNewNotification = (notification) => {
    setNotifications((prev) => [notification, ...prev]);

    if (window.Notification && Notification.permission === "granted") {
      new Notification(notification.title, {
        body: notification.message,
        icon: "/logo.png",
      });
    }
  };

  const markAsRead = (notificationId) => {
    setNotifications((prev) =>
      prev.map((notif) =>
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    );
  };

  const removeNotification = (notificationId) => {
    setNotifications((prev) =>
      prev.filter((notif) => notif.id !== notificationId)
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const joinPublicRoom = (sportCenterId) => {
    if (!socket || !sportCenterId) return;

    console.log(`Joining public room for sportCenter: ${sportCenterId}`);
    socket.emit("joinPublicRoom", { sportCenterId });
  };

  const value = {
    socket,
    notifications,
    setNotifications,
    markAsRead,
    handleNewNotification,
    joinPublicRoom,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
};
