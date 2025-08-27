import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import axios from "@/utils/AxiosInstance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function EmployeeForgotPassword() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error("Vui lòng nhập email");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Email không hợp lệ");
      return;
    }

    try {
      setIsSubmitting(true);
      await axios.post("/employees/forgot-password", { email });
      setIsEmailSent(true);
      toast.success("Hướng dẫn đặt lại mật khẩu đã được gửi đến email của bạn");
    } catch (error) {
      console.error("Employee forgot password error:", error);
      toast.error(
        error.response?.data?.message ||
          "Có lỗi xảy ra khi gửi yêu cầu đặt lại mật khẩu"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold">Quên mật khẩu nhân viên</h1>
          <p className="text-gray-500 text-sm">
            Nhập email của bạn để nhận hướng dẫn đặt lại mật khẩu
          </p>
        </div>

        {!isEmailSent ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                required
                disabled={isSubmitting}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Đang xử lý..." : "Gửi yêu cầu"}
            </Button>
          </form>
        ) : (
          <div className="space-y-4 text-center">
            <div className="p-4 bg-green-50 text-green-600 rounded-lg">
              <p>Email hướng dẫn đã được gửi!</p>
              <p className="text-sm mt-2">
                Vui lòng kiểm tra hộp thư của bạn và làm theo hướng dẫn để đặt
                lại mật khẩu.
              </p>
            </div>
          </div>
        )}

        <div className="text-center">
          <Link
            to="/employee/login"
            className="text-sm text-blue-600 hover:text-blue-500"
          >
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
