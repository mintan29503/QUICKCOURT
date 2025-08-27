import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState({
    isLoading: true,
    isVerified: false,
    error: null,
  });

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const verifyToken = async () => {
      const token = searchParams.get("token");
      if (!token) {
        setStatus({
          isLoading: false,
          isVerified: false,
          error: "Không tìm thấy token xác thực",
        });
        return;
      }

      try {
        console.log("Bắt đầu xác thực với token:", token);

        const response = await axios.get(
          `http://localhost:3000/api/auth/verify-email?token=${token}`,
          {
            timeout: 60000,
            signal: controller.signal,
          }
        );

        if (isMounted) {
          console.log("Response data:", response.data);

          if (response.data.success) {
            setStatus({
              isLoading: false,
              isVerified: true,
              error: null,
            });

            setTimeout(() => {
              if (isMounted) {
                navigate("/customer/home");
              }
            }, 3000);
          } else {
            setStatus({
              isLoading: false,
              isVerified: false,
              error: response.data.message || "Xác thực thất bại",
            });
          }
        }
      } catch (error) {
        if (error.name !== "CanceledError" && isMounted) {
          console.log("Full error object:", error);
          console.log("Error response data:", error.response?.data);
          console.log("Error status:", error.response?.status);

          const customerId = error.response?.data?.customerId;

          if (customerId) {
            console.log(
              "Có customerId trong error, kiểm tra lại trạng thái:",
              customerId
            );
            await checkCustomerStatus(customerId);
          } else {
            handleVerificationError(error);
          }
        }
      }
    };

    const checkCustomerStatus = async (customerId) => {
      try {
        const customerResponse = await axios.get(
          `http://localhost:3000/api/customers/${customerId}`,
          {
            timeout: 30000,
            signal: controller.signal,
          }
        );

        if (
          customerResponse.data?.success &&
          customerResponse.data.data?.isEmailVerified
        ) {
          console.log("Customer đã được xác thực email thành công!");
          setStatus({
            isLoading: false,
            isVerified: true,
            error: null,
          });

          setTimeout(() => {
            if (isMounted) {
              navigate("/customer/home");
            }
          }, 3000);
        } else {
          console.log("Customer chưa được xác thực email");
          handleVerificationError(error);
        }
      } catch (checkError) {
        console.log("Lỗi khi kiểm tra customer:", checkError);
        handleVerificationError(error);
      }
    };

    const handleVerificationError = (error) => {
      let errorMessage = "Xác thực thất bại";

      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;

        if (errorMessage.includes("hết hạn")) {
          errorMessage =
            "Link xác thực đã hết hạn. Vui lòng đăng ký lại để nhận link mới.";
        } else if (errorMessage.includes("không hợp lệ")) {
          errorMessage =
            "Link xác thực không hợp lệ. Vui lòng kiểm tra lại email.";
        }
      }

      setStatus({
        isLoading: false,
        isVerified: false,
        error: errorMessage,
      });
    };

    verifyToken();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  if (status.error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4 text-red-600">
            Xác thực thất bại
          </h1>
          <p className="mb-4">{status.error}</p>
          {status.error.includes("hết hạn") && (
            <button
              onClick={() => navigate("/register")}
              className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
            >
              Quay lại trang đăng ký
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        {status.isLoading ? (
          <>
            <h1 className="text-2xl font-bold mb-4">Đang xác thực email...</h1>
            <p>Vui lòng đợi trong giây lát</p>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold mb-4 text-black">
              Xác thực thành công!
            </h1>
            <p className="text-gray-600">Đang chuyển hướng về trang chủ...</p>
          </>
        )}
      </div>
    </div>
  );
}
