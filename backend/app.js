const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const colors = require("colors");

const app = express();
app.use(
  cors({
    origin: "http://localhost:5000",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

morgan.token("colorStatus", (req, res) => {
  const status = res.statusCode;
  if (status >= 200 && status < 300) return colors.green(status);
  if (status >= 300 && status < 400) return colors.cyan(status);
  if (status >= 400 && status < 500) return colors.yellow(status);
  if (status >= 500) return colors.red(status);
  return status;
});

morgan.token("colorMethod", (req, res) => {
  const method = req.method;
  switch (method) {
    case "GET":
      return colors.green(method);
    case "POST":
      return colors.yellow(method);
    case "PUT":
      return colors.blue(method);
    case "PATCH":
      return colors.magenta(method);
    case "DELETE":
      return colors.red(method);
    default:
      return colors.cyan(method);
  }
});

morgan.token("colorUrl", (req, res) => {
  return colors.cyan(req.originalUrl);
});

morgan.token("timestamp", () => {
  return colors.gray(new Date().toISOString());
});

app.use(
  morgan(
    ":timestamp 🚀 :colorMethod :colorUrl :colorStatus :res[content-length] bytes - :response-time ms"
  )
);

app.use((req, res, next) => {
  if (
    ["POST", "PUT", "PATCH"].includes(req.method) &&
    req.body &&
    Object.keys(req.body).length > 0
  ) {
    console.log(
      colors.yellow("📝 Request Body:"),
      JSON.stringify(req.body, null, 2)
    );
  }

  if (Object.keys(req.query).length > 0) {
    console.log(colors.blue("🔍 Query Params:"), req.query);
  }

  next();
});

const customerRoutes = require("./src/routes/customer.route");
const ownerRoutes = require("./src/routes/owner.route");
const adminRoutes = require("./src/routes/admin.route");
const employeeRoutes = require("./src/routes/employee.route");
const courtTypeRoutes = require("./src/routes/courtType.route");
const serviceCategoryRoutes = require("./src/routes/serviceCategory.route");
const sportCenterRoutes = require("./src/routes/sportCenter.route");
const courtRoutes = require("./src/routes/court.route");
const serviceRoutes = require("./src/routes/service.route");
const bookingRoutes = require("./src/routes/booking.route");
const invoiceRoutes = require("./src/routes/invoice.route");
const commentRoutes = require("./src/routes/comment.route");
const timeSlotPolicyRoutes = require("./src/routes/timeSlotPolicy.route");
const dashboardRoutes = require("./src/routes/dashboard.route");
const addressRoutes = require("./src/routes/address.route");
const reportRoutes = require("./src/routes/report.route");
const authRoutes = require("./src/routes/auth.routes");
const recommendationRoutes = require("./src/routes/recommendation.routes");

app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/owners", ownerRoutes);
app.use("/api/admins", adminRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/courttypes", courtTypeRoutes);
app.use("/api/servicecategories", serviceCategoryRoutes);
app.use("/api/sportcenters", sportCenterRoutes);
app.use("/api/courts", courtRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/timeslotpolicies", timeSlotPolicyRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/recommendations", recommendationRoutes);

app.get("/", (req, res) => {
  res.send("Server is running!");
});

module.exports = app;
