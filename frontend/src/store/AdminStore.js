import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";

export const useAdminStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      login: (userData) => {
        set({
          user: userData.data || userData,
          isAuthenticated: true,
          isLoading: false,
        });
      },

      logout: () => {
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
        set({ user: userData });
      },

      checkAuth: () => {
        const token = Cookies.get("adminToken");
        if (token) {
          set({ isAuthenticated: true });
          return true;
        } else {
          set({ isAuthenticated: false });
          return false;
        }
      },
    }),
    {
      name: "admin-storage",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
