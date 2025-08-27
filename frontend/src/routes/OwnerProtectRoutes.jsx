import { Navigate } from "react-router-dom";
import { useOwnerStore } from "@/store/OwnerStore";
import Cookies from "js-cookie";

export default function OwnerProtectedRoute({ children }) {
  const { isAuthenticated } = useOwnerStore();

  const token = Cookies.get("ownerToken");

  if (!token) {
    return <Navigate to="/owner/login" replace />;
  }

  return children;
}
