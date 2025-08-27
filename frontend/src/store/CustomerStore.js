import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import Cookies from "js-cookie";
import { toast } from "sonner";
import axiosInstance from "@/utils/AxiosInstance";

const customStorage = {
  ...createJSONStorage(() => localStorage),
  getItem: async (name) => {
    const token = Cookies.get("customerToken");
    const persistedData = JSON.parse(localStorage.getItem(name) || "{}");

    if (token && persistedData?.state?.user?._id) {
      try {
        const response = await axiosInstance.get(
          `/customers/${persistedData.state.user._id}`
        );
        const updatedUser = response.data.data;

        const newData = {
          ...persistedData,
          state: {
            ...persistedData.state,
            user: updatedUser,
          },
        };
        localStorage.setItem(name, JSON.stringify(newData));
        return newData;
      } catch (error) {
        console.error("Error fetching updated user data:", error);
        localStorage.removeItem(name);
        Cookies.remove("customerToken");
        return {};
      }
    }
    return persistedData;
  },
};

export const useCustomerStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (userData) => {
        if (userData.data?.trustPoint < 75 || userData?.trustPoint < 75) {
          toast.error(
            "Tài khoản của bạn đã bị khóa tạm thời do điểm tin cậy dưới 75 vì nhiều lần không đến sau khi đặt sân. Nếu có nhầm lẫn, vui lòng liên hệ hỗ trợ để được xem xét."
          );
          Cookies.remove("customerToken");
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          });
          return;
        }

        set({
          user: userData.data || userData,
          isAuthenticated: true,
          isLoading: false,
        });
      },

      logout: () => {
        localStorage.removeItem("customer-storage");
        Cookies.remove("customerToken");
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },

      setLoading: (loading) => {
        set({ isLoading: loading });
      },

      updateUser: (userData) => {
        if (userData?.trustPoint < 75) {
          toast.error(
            "Tài khoản của bạn đã bị khóa tạm thời do điểm tin cậy dưới 75 vì nhiều lần không đến sau khi đặt sân. Nếu có nhầm lẫn, vui lòng liên hệ hỗ trợ để được xem xét."
          );
          get().logout();
          return;
        }
        set({ user: userData });
      },

      checkAuth: async () => {
        const token = Cookies.get("customerToken");
        if (!token) {
          get().logout();
          return false;
        }

        try {
          const currentUser = get().user;
          if (currentUser?._id) {
            const response = await axiosInstance.get(
              `/customers/${currentUser._id}`
            );
            const updatedUser = response.data.data;

            if (updatedUser.trustPoint < 75) {
              toast.error(
                "Tài khoản của bạn đã bị khóa tạm thời do điểm tin cậy dưới 75 vì nhiều lần không đến sau khi đặt sân. Nếu có nhầm lẫn, vui lòng liên hệ hỗ trợ để được xem xét."
              );
              get().logout();
              return false;
            }

            set({
              user: updatedUser,
              isAuthenticated: true,
            });
            localStorage.setItem(
              "customer-storage",
              JSON.stringify({
                state: {
                  user: updatedUser,
                  isAuthenticated: true,
                },
                version: 0,
              })
            );

            return true;
          }
          return false;
        } catch (error) {
          console.error("Error checking auth:", error);
          get().logout();
          return false;
        }
      },

      getCurrentUser: () => {
        return get().user;
      },

      getIsAuthenticated: () => {
        return get().isAuthenticated;
      },
    }),
    {
      name: "customer-storage",
      storage: customStorage,
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
