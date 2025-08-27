import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useEmployeeLogin } from "@/hooks/useEmployeeAuth";
import { useEmployeeStore } from "@/store/EmployeeStore";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Loading from "@/components/Loading";

export default function EmployeeLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();
  const loginMutation = useEmployeeLogin();
  const { isAuthenticated, isLoading, checkAuth } = useEmployeeStore();

  useEffect(() => {
    if (checkAuth()) {
      navigate("/employee/managebooking");
    }
  }, [checkAuth, navigate]);

  const handleLogin = (e) => {
    e.preventDefault();

    if (!email || !password) {
      toast.warning("Vui lòng nhập đầy đủ thông tin");
      return;
    }

    loginMutation.mutate({
      email: email.trim(),
      password,
    });
  };

  return (
    <div className="relative min-h-screen w-full bg-[#f8fafc]">
      <div className="absolute flex justify-center items-center bottom-0 left-0 right-0 top-0 bg-[linear-gradient(to_right,#0000001a_1px,transparent_1px),linear-gradient(to_bottom,#0000001a_1px,transparent_1px)] bg-[size:20px_20px]">
        <div className="bg-white w-96 h-96 rounded-2xl flex flex-col p-7 justify-between shadow-2xl">
          <h2 className="text-4xl font-extrabold w-4/5 text-gray-800">
            Đăng nhập dành cho nhân viên
          </h2>

          <form
            onSubmit={handleLogin}
            className="flex flex-col gap-5 w-full flex-1 justify-center"
          >
            <Input
              className="h-10"
              type="email"
              placeholder="Tài khoản"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading || loginMutation.isPending}
            />
            <Input
              className="h-10"
              type="password"
              placeholder="Mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading || loginMutation.isPending}
            />
            <Button
              className="h-10"
              type="submit"
              disabled={isLoading || loginMutation.isPending}
            >
              {isLoading || loginMutation.isPending ? <Loading /> : "Đăng nhập"}
            </Button>
            <div className="text-center mt-2">
              <Button
                type="button"
                variant="link"
                className="text-sm"
                onClick={() => navigate("/employee/forgot-password")}
              >
                Quên mật khẩu?
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
