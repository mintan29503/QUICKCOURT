import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import axios from "@/utils/AxiosInstance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IconEye, IconEyeOff } from "@tabler/icons-react";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTokenValid, setIsTokenValid] = useState(true);
  const [isVerifying, setIsVerifying] = useState(true);

  const roleParam = searchParams.get("role");
  const role = roleParam || "customer";
  console.log("Role from search params:", role);

  useEffect(() => {
    const verifyToken = async () => {
      const token = searchParams.get("token");
      if (!token) {
        setIsTokenValid(false);
        setIsVerifying(false);
        toast.error("Token không hợp lệ hoặc đã hết hạn");
        return;
      }

      try {
        console.log("Verifying token:", token, "for role:", role);
        let apiPath;
        switch (role) {
          case "employee":
            apiPath = "/employees/verify-reset-token"; // Sửa từ employee thành employees
            break;
          case "owner":
            apiPath = "/owners/verify-reset-token"; // Sửa từ owner thành owners
            break;
          default:
            apiPath = "/auth/verify-reset-token";
        }

        const response = await axios.get(`${apiPath}?token=${token}`);
        console.log("Verify response:", response.data);
        setIsTokenValid(true);
      } catch (error) {
        console.error("Token verification error:", error);
        setIsTokenValid(false);
        toast.error(
          error.response?.data?.message || "Token không hợp lệ hoặc đã hết hạn"
        );
      } finally {
        setIsVerifying(false);
      }
    };

    verifyToken();
  }, [searchParams, role]); // Thêm role vào dependencies

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = searchParams.get("token");

    if (!token) {
      toast.error("Token không hợp lệ");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Mật khẩu phải có ít nhất 6 ký tự");
      return;
    }

    try {
      setIsSubmitting(true);
      console.log("Resetting password with token:", token, "for role:", role);

      let apiPath, redirectPath;
      switch (role) {
        case "employee":
          apiPath = "/employees/reset-password"; // Sửa từ employee thành employees
          redirectPath = "/employee/login";
          break;
        case "owner":
          apiPath = "/owners/reset-password"; // Sửa từ owner thành owners
          redirectPath = "/owner/login";
          break;
        default:
          apiPath = "/auth/reset-password";
          redirectPath = "/customer/home";
      }

      const response = await axios.post(apiPath, {
        token,
        newPassword: formData.password,
      });
      console.log("Reset response:", response.data);

      toast.success("Đặt lại mật khẩu thành công!");
      setTimeout(() => {
        navigate(redirectPath);
      }, 2000);
    } catch (error) {
      console.error("Reset password error:", error);
      toast.error(
        error.response?.data?.message || "Có lỗi xảy ra khi đặt lại mật khẩu"
      );
      if (error.response?.status === 400) {
        setIsTokenValid(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getForgotPasswordPath = () => {
    switch (role) {
      case "employee":
        return "/employee/forgot-password";
      case "owner":
        return "/owner/forgot-password";
      default:
        return "/forgot-password";
    }
  };

  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Đang xác thực...</h2>
          <p className="text-gray-500">Vui lòng đợi trong giây lát</p>
        </div>
      </div>
    );
  }

  if (!isTokenValid) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">
            Link đã hết hạn
          </h1>
          <p className="text-gray-500 mb-4">
            Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng thử
            lại.
          </p>
          <Button onClick={() => navigate(getForgotPasswordPath())}>
            Yêu cầu link mới
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold">
            Đặt lại mật khẩu{" "}
            {role === "employee"
              ? "nhân viên"
              : role === "owner"
              ? "chủ sân"
              : "khách hàng"}
          </h1>
          <p className="text-gray-500 text-sm">
            Nhập mật khẩu mới cho tài khoản của bạn
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu mới</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                placeholder="••••••••"
                required
                disabled={isSubmitting}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <IconEyeOff size={16} />
                ) : (
                  <IconEye size={16} />
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) =>
                setFormData({ ...formData, confirmPassword: e.target.value })
              }
              placeholder="••••••••"
              required
              disabled={isSubmitting}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Đang xử lý..." : "Đặt lại mật khẩu"}
          </Button>
        </form>
      </div>
    </div>
  );
}
