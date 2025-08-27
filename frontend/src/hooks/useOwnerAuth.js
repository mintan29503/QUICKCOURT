import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ownerService } from "@/services/owner.service";
import { useOwnerStore } from "@/store/OwnerStore";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Cookies from "js-cookie";

export const useOwnerLogin = () => {
  const navigate = useNavigate();
  const { login, setLoading } = useOwnerStore();

  return useMutation({
    mutationFn: ownerService.login,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: (data) => {
      if (data.success) {
        login(data);
        toast.success(data.message || "Đăng nhập thành công!");
        navigate("/owner/dashboard");
      }
    },
    onError: (error) => {
      setLoading(false);
      const message = error.response?.data?.message || "Đăng nhập thất bại";
      toast.error(message);
      console.error("Owner login failed:", error);
    },
    onSettled: () => {
      setLoading(false);
    },
  });
};

export const useOwnerLogout = () => {
  const navigate = useNavigate();
  const { logout, setLoading } = useOwnerStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ownerService.logout,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: () => {
      logout();
      queryClient.clear();
      toast.success("Đăng xuất thành công!");
      navigate("/owner/login");
    },
    onError: (error) => {
      logout();
      queryClient.clear();
      navigate("/owner/login");
      console.error("Owner logout error:", error);
    },
    onSettled: () => {
      setLoading(false);
    },
  });
};

export const useOwnerRegister = () => {
  const navigate = useNavigate();
  const { setLoading } = useOwnerStore();

  return useMutation({
    mutationFn: ownerService.register,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: (data) => {
      toast.success("Đăng ký thành công! Vui lòng đăng nhập.");
      navigate("/owner/login");
    },
    onError: (error) => {
      setLoading(false);
      const message = error.response?.data?.message || "Đăng ký thất bại";
      toast.error(message);
      console.error("Owner register failed:", error);
    },
    onSettled: () => {
      setLoading(false);
    },
  });
};

export const useOwnerProfile = () => {
  const { updateUser } = useOwnerStore();
  const token = Cookies.get("ownerToken");

  return useQuery({
    queryKey: ["ownerProfile"],
    queryFn: async () => {
      const response = await ownerService.getProfile();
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

export const useOwnerUpdateProfile = () => {
  const queryClient = useQueryClient();
  const { updateUser } = useOwnerStore();

  return useMutation({
    mutationFn: ownerService.updateProfile,
    onSuccess: (data) => {
      if (data.success) {
        updateUser(data.data);
        queryClient.invalidateQueries({ queryKey: ["ownerProfile"] });
        toast.success(data.message || "Cập nhật thông tin thành công!");
      }
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Cập nhật thất bại";
      toast.error(message);
      console.error("Owner update profile error:", error);
    },
  });
};

export const useOwnerChangePassword = () => {
  return useMutation({
    mutationFn: ownerService.changePassword,
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.message || "Đổi mật khẩu thành công!");
      }
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Đổi mật khẩu thất bại";
      toast.error(message);
      console.error("Owner change password error:", error);
    },
  });
};
