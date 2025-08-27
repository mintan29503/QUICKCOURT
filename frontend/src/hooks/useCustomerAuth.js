import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react"; // ✅ Thêm import này
import { useCustomerStore } from "@/store/CustomerStore";
import axiosInstance from "@/utils/AxiosInstance";
import { toast } from "sonner";
import Cookies from "js-cookie";

const authAPI = {
  login: async (credentials) => {
    const response = await axiosInstance.post("/customers/login", credentials);
    return response.data;
  },

  register: async (userData) => {
    const response = await axiosInstance.post("/auth/register", userData);
    return response.data;
  },

  verifyEmail: async (token) => {
    try {
      const response = await axiosInstance.get(
        `/auth/verify-email?token=${token}`
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  forgotPassword: async (email) => {
    const response = await axiosInstance.post("/auth/forgot-password", {
      email,
    });
    return response.data;
  },

  resetPassword: async (token, newPassword) => {
    const response = await axiosInstance.post("/auth/reset-password", {
      token,
      newPassword,
    });
    return response.data;
  },

  getCurrentUser: async () => {
    const user = useCustomerStore.getState().user;
    if (!user?._id) {
      throw new Error("Không tìm thấy thông tin người dùng");
    }

    const response = await axiosInstance.get(`/customers/${user._id}`);
    return response.data;
  },

  updateProfile: async (userData) => {
    const user = useCustomerStore.getState().user;
    if (!user?._id) {
      throw new Error("Không tìm thấy thông tin người dùng");
    }

    const response = await axiosInstance.put(
      `/customers/${user._id}`,
      userData
    );
    return response.data;
  },

  logout: async () => {
    const response = await axiosInstance.post("/customers/logout");
    return response.data;
  },

  changePassword: async (passwordData) => {
    const response = await axiosInstance.post(
      "/customers/change-password",
      passwordData
    );
    return response.data;
  },
};

export const useCustomerAuth = () => {
  const {
    user,
    isAuthenticated,
    login: storeLogin,
    logout: storeLogout,
    setLoading,
    updateUser,
    checkAuth,
  } = useCustomerStore();

  const queryClient = useQueryClient();

  const {
    data: currentUser,
    isLoading: isLoadingUser,
    refetch: refetchUser,
  } = useQuery({
    queryKey: ["currentCustomer"],
    queryFn: authAPI.getCurrentUser,
    enabled: isAuthenticated,
    staleTime: 0,
    cacheTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    onSuccess: (data) => {
      if (data?.data) {
        updateUser(data.data);
      }
    },
    onError: (error) => {
      if (error.response?.status === 401) {
        storeLogout();
      }
    },
  });

  useEffect(() => {
    const token = Cookies.get("customerToken");
    if (token && !user) {
      checkAuth();
      refetchUser();
    }
  }, [checkAuth, refetchUser, user]);

  const loginMutation = useMutation({
    mutationFn: authAPI.login,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: (response) => {
      const { token, user } = response.data;

      Cookies.set("customerToken", token, {
        expires: 7,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      });

      storeLogin(user);

      queryClient.invalidateQueries({ queryKey: ["currentCustomer"] });
    },
    onError: (error) => {
      setLoading(false);
      const message = error.response?.data?.message || "Đăng nhập thất bại";
      toast.error(message);
    },
  });

  const registerMutation = useMutation({
    mutationFn: authAPI.register,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: (response) => {
      toast.success(
        response.message ||
          "Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản."
      );
      setLoading(false);
    },
    onError: (error) => {
      setLoading(false);
      const message = error.response?.data?.message || "Đăng ký thất bại";
      toast.error(message);
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: authAPI.verifyEmail,
  });

  const logoutMutation = useMutation({
    mutationFn: authAPI.logout,
    onSuccess: (response) => {
      Cookies.remove("customerToken");

      storeLogout();

      queryClient.clear();

      toast.success(response.message || "Đăng xuất thành công!");
    },
    onError: (error) => {
      Cookies.remove("customerToken");
      storeLogout();
      queryClient.clear();

      const message = error.response?.data?.message || "Đăng xuất thành công!";
      toast.success(message);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: authAPI.updateProfile,
    onSuccess: (response) => {
      updateUser(response.data);

      queryClient.invalidateQueries({ queryKey: ["currentCustomer"] });

      toast.success(response.message || "Cập nhật thông tin thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Cập nhật thông tin thất bại";
      toast.error(message);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: authAPI.changePassword,
    onSuccess: (response) => {
      toast.success(response.message || "Đổi mật khẩu thành công!");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Đổi mật khẩu thất bại";
      toast.error(message);
    },
  });

  return {
    user: currentUser?.data || user,
    isAuthenticated,
    isLoading: isLoadingUser,
    login: loginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    updateProfile: updateProfileMutation.mutateAsync,
    isLoginPending: loginMutation.isPending,
    isRegisterPending: registerMutation.isPending,
    isUpdateProfilePending: updateProfileMutation.isPending,
    refetchUser,
    verifyEmail: verifyEmailMutation.mutateAsync,
  };
};

export default useCustomerAuth;
