import { Routes, Route } from "react-router-dom";
import AdminLayout from "@/layouts/AdminLayout";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashBoard";
import NotFound from "@/pages/NotFound";
import AdminProtectedRoute from "./AdminProtectRoutes";
import AdminManageCourtType from "@/pages/admin/AdminManageCourtType";
import AdminManageOwner from "@/pages/admin/AdminManageOwner";
import AdminManageCustomer from "@/pages/admin/AdminManageCustomer";
import AdminManageComment from "@/pages/admin/AdminManageComment";
import ModelManagement from "@/pages/ModelManagement";

// Owner
import OwnerLayout from "@/layouts/OwnerLayout";
import ManageEmployee from "@/pages/owner/ManageEmployee";
import OwnerDashboard from "@/pages/owner/OwnerDashBoard";
import OwnerLogin from "@/pages/owner/OwnerLogin";
import ManageCourt from "@/pages/owner/ManageCourt";
import ManageService from "@/pages/owner/ManageService";
import SportsCenterInfo from "@/pages/owner/SportsCenterInfo";
import RevenueForecast from "@/pages/owner/RevenueForecast";
import OwnerProtectedRoute from "./OwnerProtectRoutes";
import OwnerInfo from "@/pages/owner/Infomation";
import OwnerForgotPassword from "@/pages/owner/OwnerForgotPassword";

// Employee
import EmployeeLayout from "@/layouts/EmployeeLayout";
import EmployeeLogin from "@/pages/employee/EmployeeLogin";
import EmployeeManageCourt from "@/pages/employee/EmployeeManageCourt";
import EmployeeManageInvoice from "@/pages/employee/EmployeeManageInvoice";
import EmployeeManageBooking from "@/pages/employee/EmployeeManageBooking";
import EmployeeProtectedRoute from "./EmployeeProtectRoutes";
import EmployeeForgotPassword from "@/pages/employee/EmployeeForgotPassword";

// Customer
import CustomerLayout from "@/layouts/CustomerLayout";
import CustomerHome from "@/pages/customer/CustomerHome";
import SportCenterDetail from "@/pages/customer/SportCenterDetail";
import Map from "@/pages/customer/Map";
import VerifyEmail from "@/pages/VerifyEmail";
import ResetPassword from "@/pages/ResetPassword";
import ForgotPassword from "@/pages/ForgotPassword";
import TestRecommendation from "@/pages/TestRecommendation";
import Contact from "@/pages/customer/Contact";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Auth Routes */}
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/employee/forgot-password"
        element={<EmployeeForgotPassword />}
      />
      <Route path="/owner/forgot-password" element={<OwnerForgotPassword />} />

      {/* ADMIN */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        element={
          <AdminProtectedRoute>
            <AdminLayout />
          </AdminProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route
          path="/admin/managecourttype"
          element={<AdminManageCourtType />}
        />
        <Route path="/admin/manageowner" element={<AdminManageOwner />} />
        <Route path="/admin/managecustomer" element={<AdminManageCustomer />} />
        <Route path="/admin/managecomment" element={<AdminManageComment />} />
        <Route path="/admin/modelmanagement" element={<ModelManagement />} />
      </Route>

      {/* OWNER */}
      <Route path="/owner/login" element={<OwnerLogin />} />
      <Route
        element={
          <OwnerProtectedRoute>
            <OwnerLayout />
          </OwnerProtectedRoute>
        }
      >
        <Route path="/owner/profile" element={<OwnerInfo />} />
        <Route path="/owner/dashboard" element={<OwnerDashboard />} />
        <Route path="/owner/manageemployee" element={<ManageEmployee />} />
        <Route path="/owner/managecourt" element={<ManageCourt />} />
        <Route path="/owner/manageservice" element={<ManageService />} />
        <Route path="/owner/sportscenterinfo" element={<SportsCenterInfo />} />
        <Route path="/owner/revenueforecast" element={<RevenueForecast />} />
      </Route>

      {/* EMPLOYEE */}
      <Route path="/employee/login" element={<EmployeeLogin />} />
      <Route
        element={
          <EmployeeProtectedRoute>
            <EmployeeLayout />
          </EmployeeProtectedRoute>
        }
      >
        <Route path="/employee/managecourt" element={<EmployeeManageCourt />} />
        <Route
          path="/employee/managebooking"
          element={<EmployeeManageBooking />}
        />
        <Route
          path="/employee/manageinvoice"
          element={<EmployeeManageInvoice />}
        />
      </Route>

      {/* CUSTOMER */}
      <Route element={<CustomerLayout />}>
        <Route
          path="/customer/test-recommendation"
          element={<TestRecommendation />}
        />
        <Route path="/customer/home" element={<CustomerHome />} />
        <Route
          path="/customer/sportcenterdetail/:id"
          element={<SportCenterDetail />}
        />
        <Route path="/customer/map" element={<Map />} />
        <Route path="/customer/contact" element={<Contact />} />
      </Route>

      {/* Not Found */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
