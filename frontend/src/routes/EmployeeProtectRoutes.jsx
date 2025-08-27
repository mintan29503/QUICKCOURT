import { Navigate } from "react-router-dom";
import { useEmployeeStore } from "@/store/EmployeeStore";
import Cookies from "js-cookie";

export default function EmployeeProtectedRoute({ children }) {
  const { isAuthenticated } = useEmployeeStore();

  const token = Cookies.get("employeeToken");

  if (!token) {
    return <Navigate to="/employee/login" replace />;
  }

  return children;
}
