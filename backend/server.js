const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./src/config/dataBase");
const colors = require("colors");
const http = require("http");
const socketIo = require("socket.io");

dotenv.config();
connectDB();

const app = require("./app");

const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:5000",
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  upgradeTimeout: 30000,
  maxHttpBufferSize: 1e6,
  transports: ["websocket", "polling"],
  allowEIO3: true,
});

const connections = {
  employees: new Map(),
  sportCenters: new Map(),
  publicRooms: new Map(),
};

const eventRateLimit = new Map();
const RATE_LIMIT_WINDOW = 1000;
const MAX_EVENTS_PER_WINDOW = 10;

const checkRateLimit = (socketId, eventType) => {
  const key = `${socketId}:${eventType}`;
  const now = Date.now();

  if (!eventRateLimit.has(key)) {
    eventRateLimit.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }

  const limit = eventRateLimit.get(key);
  if (now > limit.resetTime) {
    limit.count = 1;
    limit.resetTime = now + RATE_LIMIT_WINDOW;
    return true;
  }

  if (limit.count >= MAX_EVENTS_PER_WINDOW) {
    return false;
  }

  limit.count++;
  return true;
};

const eventDebounce = new Map();
const DEBOUNCE_DELAY = 100;

const debounceEvent = (key, callback, delay = DEBOUNCE_DELAY) => {
  if (eventDebounce.has(key)) {
    clearTimeout(eventDebounce.get(key));
  }

  eventDebounce.set(
    key,
    setTimeout(() => {
      callback();
      eventDebounce.delete(key);
    }, delay)
  );
};

io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);

  socket.on("auth", (userData) => {
    const { userId, role, sportCenterId } = userData;
    console.log("User authenticated via socket:", {
      userId,
      role,
      sportCenterId,
    });

    if (role === "Employee" && userId && sportCenterId) {
      connections.employees.set(userId, socket);

      if (!connections.sportCenters.has(sportCenterId)) {
        connections.sportCenters.set(sportCenterId, new Set());
      }
      connections.sportCenters.get(sportCenterId).add(socket);

      socket.join(`sportCenter-${sportCenterId}`);
      console.log(`Employee ${userId} joined sportCenter-${sportCenterId}`);
    }
  });

  socket.on("joinPublicRoom", (data) => {
    const { sportCenterId } = data;
    if (!sportCenterId) {
      socket.emit("joinedPublicRoom", {
        success: false,
        error: "Missing sportCenterId",
      });
      return;
    }

    if (!checkRateLimit(socket.id, "joinPublicRoom")) {
      socket.emit("joinedPublicRoom", {
        success: false,
        error: "Rate limit exceeded",
      });
      return;
    }

    console.log(
      `Socket ${socket.id} joining public room for sportCenter: ${sportCenterId}`
    );

    if (!connections.publicRooms.has(sportCenterId)) {
      connections.publicRooms.set(sportCenterId, new Set());
    }
    connections.publicRooms.get(sportCenterId).add(socket.id);

    socket.join(`public-sportCenter-${sportCenterId}`);
    socket.emit("joinedPublicRoom", {
      sportCenterId,
      success: true,
      timestamp: Date.now(),
    });
  });

  socket.on("leavePublicRoom", (data) => {
    const { sportCenterId } = data;
    if (!sportCenterId) return;

    console.log(
      `Socket ${socket.id} leaving public room for sportCenter: ${sportCenterId}`
    );

    if (connections.publicRooms.has(sportCenterId)) {
      connections.publicRooms.get(sportCenterId).delete(socket.id);
      if (connections.publicRooms.get(sportCenterId).size === 0) {
        connections.publicRooms.delete(sportCenterId);
      }
    }

    socket.leave(`public-sportCenter-${sportCenterId}`);
    socket.emit("leftPublicRoom", {
      sportCenterId,
      success: true,
      timestamp: Date.now(),
    });
  });

  socket.on("booking_created", (data) => {
    const { sportCenterId, bookings } = data;
    if (!sportCenterId || !bookings) return;

    if (!checkRateLimit(socket.id, "booking_created")) {
      console.log(`Rate limit exceeded for booking_created from ${socket.id}`);
      return;
    }

    const debounceKey = `booking_created_${sportCenterId}`;

    debounceEvent(
      debounceKey,
      () => {
        console.log(
          `Broadcasting booking_created to public room: public-sportCenter-${sportCenterId}`
        );

        const optimizedPayload = {
          sportCenterId,
          bookings: bookings.map((booking) => ({
            _id: booking._id,
            courtId: booking.courtId,
            customerId: booking.customerId,
            customerName: booking.customerName,
            bookingDate: booking.bookingDate,
            startTime: booking.startTime,
            endTime: booking.endTime,
            status: booking.status,
            price: booking.price,
          })),
          timestamp: Date.now(),
        };

        socket
          .to(`public-sportCenter-${sportCenterId}`)
          .emit("public_booking_created", optimizedPayload);

        socket.to(`sportCenter-${sportCenterId}`).emit("booking_notification", {
          type: "booking_created",
          message: `Có ${bookings.length} booking mới được tạo`,
          count: bookings.length,
          timestamp: Date.now(),
        });
      },
      50
    );
  });

  socket.on("booking_updated", (data) => {
    const { sportCenterId, booking } = data;
    if (!sportCenterId || !booking) return;

    if (!checkRateLimit(socket.id, "booking_updated")) return;

    const debounceKey = `booking_updated_${sportCenterId}`;

    debounceEvent(
      debounceKey,
      () => {
        console.log(
          `Broadcasting booking_updated to public room: public-sportCenter-${sportCenterId}`
        );

        const optimizedPayload = {
          sportCenterId,
          booking: {
            _id: booking._id,
            courtId: booking.courtId,
            status: booking.status,
            bookingDate: booking.bookingDate,
            startTime: booking.startTime,
            endTime: booking.endTime,
          },
          timestamp: Date.now(),
        };

        socket
          .to(`public-sportCenter-${sportCenterId}`)
          .emit("public_booking_updated", optimizedPayload);
        socket.to(`sportCenter-${sportCenterId}`).emit("booking_notification", {
          type: "booking_updated",
          message: `Booking đã được cập nhật`,
          bookingId: booking._id,
          timestamp: Date.now(),
        });
      },
      50
    );
  });

  socket.on("booking_cancelled", (data) => {
    const { sportCenterId, booking } = data;
    if (!sportCenterId || !booking) return;

    if (!checkRateLimit(socket.id, "booking_cancelled")) return;

    console.log(
      `Broadcasting booking_cancelled to public room: public-sportCenter-${sportCenterId}`
    );

    const optimizedPayload = {
      sportCenterId,
      booking: {
        _id: booking._id,
        courtId: booking.courtId,
        status: "cancelled",
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
      },
      timestamp: Date.now(),
    };

    socket
      .to(`public-sportCenter-${sportCenterId}`)
      .emit("public_booking_cancelled", optimizedPayload);
    socket.to(`sportCenter-${sportCenterId}`).emit("booking_notification", {
      type: "booking_cancelled",
      message: `Booking đã bị hủy`,
      bookingId: booking._id,
      timestamp: Date.now(),
    });
  });

  socket.on("ping", () => {
    socket.emit("pong", { timestamp: Date.now() });
  });

  socket.on("test_public_event", (data) => {
    if (!checkRateLimit(socket.id, "test_public_event")) return;

    const { sportCenterId, message } = data;
    console.log(
      `Test event received for sportCenter ${sportCenterId}: ${message}`
    );

    socket.emit("test_public_response", {
      sportCenterId,
      message: `Server received: ${message}`,
      timestamp: Date.now(),
    });

    socket
      .to(`public-sportCenter-${sportCenterId}`)
      .emit("test_public_broadcast", {
        sportCenterId,
        message: `Broadcast: ${message}`,
        from: socket.id,
        timestamp: Date.now(),
      });
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);

    for (const [userId, s] of connections.employees.entries()) {
      if (s.id === socket.id) {
        connections.employees.delete(userId);
        break;
      }
    }

    for (const [sportCenterId, sockets] of connections.sportCenters.entries()) {
      for (const s of sockets) {
        if (s.id === socket.id) {
          sockets.delete(s);
          if (sockets.size === 0) {
            connections.sportCenters.delete(sportCenterId);
          }
          break;
        }
      }
    }

    for (const [
      sportCenterId,
      socketIds,
    ] of connections.publicRooms.entries()) {
      socketIds.delete(socket.id);
      if (socketIds.size === 0) {
        connections.publicRooms.delete(sportCenterId);
      }
    }

    for (const [key, _] of eventRateLimit.entries()) {
      if (key.startsWith(socket.id)) {
        eventRateLimit.delete(key);
      }
    }
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [key, limit] of eventRateLimit.entries()) {
    if (now > limit.resetTime + 60000) {
      eventRateLimit.delete(key);
    }
  }
}, 30000);

app.set("io", io);
app.set("connections", connections);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(
    colors.green.bold(`🚀 Server running on http://localhost:${PORT}`)
  );
  console.log(colors.cyan("📡 API Routes:"));
  console.log(colors.yellow("   - Customers: /api/customers"));
  console.log(colors.yellow("   - Owners: /api/owners"));
  console.log(colors.yellow("   - Sport Centers: /api/sportcenters"));
  console.log(colors.yellow("   - Bookings: /api/bookings"));
  console.log(colors.gray("─".repeat(50)));
});
