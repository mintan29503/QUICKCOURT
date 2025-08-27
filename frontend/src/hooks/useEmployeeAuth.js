import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { employeeService } from "@/services/employee.service";
import { useEmployeeStore } from "@/store/EmployeeStore";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Cookies from "js-cookie";

export const useEmployeeLogin = () => {
  const { login } = useEmployeeStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: employeeService.login,
    onSuccess: (data) => {
      if (data.success) {
        login(data);
        toast.success(data.message || "Đăng nhập thành công!");
        navigate("/employee/managebooking");
      } else {
        toast.error(data.message || "Đăng nhập thất bại");
      }
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Đăng nhập thất bại";
      toast.error(message);
      console.error("Employee login error:", error);
    },
  });
};

export const useEmployeeLogout = () => {
  const { logout } = useEmployeeStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: employeeService.logout,
    onSuccess: () => {
      logout();
      queryClient.clear();
      toast.success("Đăng xuất thành công!");
      navigate("/employee/login");
    },
    onError: (error) => {
      logout();
      queryClient.clear();
      navigate("/employee/login");
      console.error("Employee logout error:", error);
    },
  });
};

export const useEmployeeProfile = () => {
  const { updateUser } = useEmployeeStore();
  const token = Cookies.get("employeeToken");

  return useQuery({
    queryKey: ["employeeProfile"],
    queryFn: async () => {
      const response = await employeeService.getProfile();
      if (response.success && response.data) {
        updateUser(response.data);
      }
      return response;
    },
    enabled: !!token,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });
};

export const useEmployeeUpdateProfile = () => {
  const queryClient = useQueryClient();
  const { updateUser } = useEmployeeStore();

  return useMutation({
    mutationFn: employeeService.updateProfile,
    onSuccess: (data) => {
      if (data.success) {
        updateUser(data.data);
        queryClient.invalidateQueries({ queryKey: ["employeeProfile"] });
        toast.success(data.message || "Cập nhật thông tin thành công!");
      }
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Cập nhật thất bại";
      toast.error(message);
      console.error("Employee update profile error:", error);
    },
  });
};

export const useEmployeeChangePassword = () => {
  return useMutation({
    mutationFn: employeeService.changePassword,
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.message || "Đổi mật khẩu thành công!");
      }
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Đổi mật khẩu thất bại";
      toast.error(message);
      console.error("Employee change password error:", error);
    },
  });
};
