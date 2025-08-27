import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@/services/admin.service";
import { useAdminStore } from "@/store/AdminStore";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Cookies from "js-cookie";

export const useAdminLogin = () => {
  const navigate = useNavigate();
  const { login, setLoading } = useAdminStore();

  return useMutation({
    mutationFn: adminService.login,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: (data) => {
      if (data.success) {
        login(data);
        toast.success(data.message || "Đăng nhập thành công!");
        navigate("/admin/dashboard");
      }
    },
    onError: (error) => {
      setLoading(false);
      const message = error.response?.data?.message || "Đăng nhập thất bại";
      toast.error(message);
      console.error("Admin login failed:", error);
    },
    onSettled: () => {
      setLoading(false);
    },
  });
};

export const useAdminLogout = () => {
  const navigate = useNavigate();
  const { logout, setLoading } = useAdminStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adminService.logout,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: () => {
      logout();
      queryClient.clear();
      toast.success("Đăng xuất thành công!");
      navigate("/admin/login");
    },
    onError: (error) => {
      logout();
      queryClient.clear();
      navigate("/admin/login");
      console.error("Admin logout error:", error);
    },
    onSettled: () => {
      setLoading(false);
    },
  });
};

export const useAdminProfile = () => {
  const { updateUser } = useAdminStore();
  const token = Cookies.get("adminToken");

  return useQuery({
    queryKey: ["adminProfile"],
    queryFn: async () => {
      const response = await adminService.getProfile();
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

export const useAdminUpdateProfile = () => {
  const queryClient = useQueryClient();
  const { updateUser } = useAdminStore();

  return useMutation({
    mutationFn: adminService.updateProfile,
    onSuccess: (data) => {
      if (data.success) {
        updateUser(data.data);
        queryClient.invalidateQueries({ queryKey: ["adminProfile"] });
        toast.success(data.message || "Cập nhật thông tin thành công!");
      }
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Cập nhật thất bại";
      toast.error(message);
      console.error("Admin update profile error:", error);
    },
  });
};

export const useAdminChangePassword = () => {
  return useMutation({
    mutationFn: adminService.changePassword,
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.message || "Đổi mật khẩu thành công!");
      }
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Đổi mật khẩu thất bại";
      toast.error(message);
      console.error("Admin change password error:", error);
    },
  });
};
