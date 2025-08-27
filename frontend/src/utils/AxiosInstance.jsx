import axios from "axios";
import Cookies from "js-cookie";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || "http://localhost:3000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const currentPath = window.location.pathname;
    let token = null;
    console.log("customertoken", Cookies.get("customerToken"));
    console.log("adminToken", Cookies.get("adminToken"));
    console.log("ownerToken", Cookies.get("ownerToken"));
    console.log("employeeToken", Cookies.get("employeeToken"));
    if (currentPath.includes("/admin")) {
      token = Cookies.get("adminToken");
    } else if (currentPath.includes("/owner")) {
      token = Cookies.get("ownerToken");
    } else if (currentPath.includes("/employee")) {
      token = Cookies.get("employeeToken");
    } else {
      token = Cookies.get("customerToken");

      if (!token) {
        const otherToken =
          Cookies.get("adminToken") ||
          Cookies.get("ownerToken") ||
          Cookies.get("employeeToken");
        if (otherToken) {
          console.warn(
            "WARNING: No customer token found, but other role tokens exist. This may cause authorization issues."
          );
        }
      }
    }

    console.log(
      "Path:",
      currentPath,
      "Selected token:",
      token ? "Found" : "None"
    );

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", {
      status: error.response?.status,
      url: error.config?.url,
      method: error.config?.method,
      headers: error.config?.headers,
      data: error.config?.data,
      response: error.response?.data,
    });

    if (error.response?.status === 401) {
      console.warn("Unauthorized access detected");
      const currentPath = window.location.pathname;
      if (error.config?.url?.includes("/logout")) {
        if (currentPath.includes("/admin")) {
          Cookies.remove("adminToken");
          window.location.href = "/admin/login";
        } else if (currentPath.includes("/owner")) {
          Cookies.remove("ownerToken");
          window.location.href = "/owner/login";
        } else if (currentPath.includes("/employee")) {
          Cookies.remove("employeeToken");
          window.location.href = "/employee/login";
        } else {
          Cookies.remove("customerToken");
          window.location.href = "/";
        }
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
