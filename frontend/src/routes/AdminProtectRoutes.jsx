import { Navigate } from "react-router-dom";
import { useAdminStore } from "@/store/AdminStore";
import Cookies from "js-cookie";

export default function AdminProtectedRoute({ children }) {
  const { isAuthenticated } = useAdminStore();

  const token = Cookies.get("adminToken");

  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}
