import { useState, useEffect } from "react";
import {
  useRecommendations,
  useUpdateRecommendations,
  useTrainModel,
} from "@/hooks/useRecommendation";
import useCustomerAuth from "@/hooks/useCustomerAuth";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import axiosInstance from "@/utils/AxiosInstance";
import { useMutation } from "@tanstack/react-query";

function TestRecommendation() {
  const { user, isAuthenticated } = useCustomerAuth();
  const { data, isLoading, isError, error, refetch } = useRecommendations();
  const updateMutation = useUpdateRecommendations();
  const trainModelMutation = useTrainModel();
  const [apiResponse, setApiResponse] = useState(null);
  const [showRawData, setShowRawData] = useState(false);

  const [modelStatus, setModelStatus] = useState(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  const [trainingResult, setTrainingResult] = useState(null);
  const [showTrainingDetails, setShowTrainingDetails] = useState(false);

  const handleUpdateRecommendations = () => {
    if (user?._id) {
      toast.info("Đang cập nhật gợi ý, vui lòng đợi...");

      updateMutation.mutate(user._id, {
        onSuccess: () => {
          toast.info("Yêu cầu đã được gửi, đang xử lý...");

          setTimeout(() => {
            refetch();
          }, 5000);
        },
      });
    } else {
      toast.error("Bạn cần đăng nhập để cập nhật gợi ý");
    }
  };

  const handleTrainModel = () => {
    trainModelMutation.mutate(undefined, {
      onSuccess: () => {
        setTimeout(() => {
          checkModelStatus();
        }, 2000);
      },
    });
  };

  useEffect(() => {
    if (data) {
      setApiResponse(JSON.stringify(data, null, 2));
    }
  }, [data]);

  const checkModelStatus = async () => {
    setIsCheckingStatus(true);
    try {
      const response = await axiosInstance.get("/recommendations/model-status");
      setModelStatus(response.data);
      toast.success("Đã kiểm tra trạng thái mô hình");
    } catch (error) {
      toast.error("Không thể kiểm tra trạng thái mô hình");
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const trainModelSyncMutation = useMutation({
    mutationFn: () => axiosInstance.post("/recommendations/train-sync"),
    onSuccess: (response) => {
      toast.success("Đã huấn luyện trực tiếp mô hình thành công");
      setTimeout(() => {
        checkModelStatus();
      }, 1000);
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Không thể huấn luyện mô hình"
      );
    },
  });

  const handleSyncTraining = () => {
    trainModelSyncMutation.mutate(undefined, {
      onSuccess: (response) => {
        setTrainingResult(response.data);
        setShowTrainingDetails(true);

        setTimeout(() => {
          checkModelStatus();
        }, 1000);
      },
      onError: (error) => {
        setTrainingResult({
          success: false,
          error: error.error,
          details: error.details,
        });
        setShowTrainingDetails(true);
      },
    });
  };

  const renderTrainingResult = () => {
    if (!trainingResult) return null;

    return (
      <div
        className={`mb-6 p-4 border rounded-lg ${
          trainingResult.success
            ? "bg-green-50 border-green-200"
            : "bg-red-50 border-red-200"
        }`}
      >
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-medium">
            {trainingResult.success
              ? "Kết quả huấn luyện thành công"
              : "Huấn luyện thất bại"}
          </h3>
          <button
            onClick={() => setShowTrainingDetails(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        <div
          className={trainingResult.success ? "text-green-800" : "text-red-800"}
        >
          <p className="mb-2">
            <span className="font-medium">Thông báo:</span>{" "}
            {trainingResult.message || ""}
          </p>

          {!trainingResult.success && trainingResult.error && (
            <div className="mt-2 p-3 bg-red-100 rounded-md">
              <p className="font-medium">Chi tiết lỗi:</p>
              <p className="font-mono text-sm whitespace-pre-wrap">
                {trainingResult.error}
              </p>
            </div>
          )}

          {trainingResult.success && trainingResult.stats && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium mb-1">Thông tin huấn luyện:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <span className="font-medium">Bookings:</span>{" "}
                    {trainingResult.stats.total_bookings || 0}
                  </li>
                  <li>
                    <span className="font-medium">Sport Centers:</span>{" "}
                    {trainingResult.stats.total_sport_centers || 0}
                  </li>
                </ul>
              </div>
              <div>
                <p className="font-medium mb-1">Thời gian:</p>
                <p>
                  {trainingResult.last_training_time
                    ? new Date(
                        trainingResult.last_training_time
                      ).toLocaleString()
                    : "N/A"}
                </p>
              </div>
            </div>
          )}

          {trainingResult.success && trainingResult.interaction_stats && (
            <div className="mt-3 p-3 bg-blue-50 rounded-md">
              <p className="font-medium mb-1">Thông tin ma trận tương tác:</p>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="font-medium">Kích thước:</p>
                  <p>
                    {trainingResult.interaction_stats.matrix_shape?.[0] || 0} x{" "}
                    {trainingResult.interaction_stats.matrix_shape?.[1] || 0}
                  </p>
                </div>
                <div>
                  <p className="font-medium">Phần tử khác 0:</p>
                  <p>{trainingResult.interaction_stats.nonzero_entries || 0}</p>
                </div>
                <div>
                  <p className="font-medium">Mật độ:</p>
                  <p>
                    {(trainingResult.interaction_stats.density * 100).toFixed(
                      4
                    )}
                    %
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  console.log("Recommendations", data);
  return (
    <div className="container mx-auto p-6 max-w-5xl">
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <Link to="/customer/home" className="text-blue-500 hover:underline">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="text-gray-600">Kiểm tra hệ thống gợi ý</span>
        </div>
      </div>

      <div className="bg-white shadow-md rounded-lg p-6 mb-8">
        <h1 className="text-2xl font-bold mb-2">Kiểm tra hệ thống gợi ý</h1>
        <p className="text-gray-600 mb-6">
          Trang này dùng để kiểm tra xem API gợi ý sân thể thao có hoạt động hay
          không. Hệ thống sẽ đề xuất các sân thể thao phù hợp dựa trên lịch sử
          đặt sân và sở thích của bạn.
        </p>

        {/* Trạng thái người dùng */}
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
          <h2 className="font-semibold mb-2">Thông tin người dùng:</h2>
          {isAuthenticated && user ? (
            <div className="space-y-1">
              <p>
                <span className="font-medium">ID:</span> {user._id}
              </p>
              <p>
                <span className="font-medium">Tên:</span> {user.name || "N/A"}
              </p>
              <p>
                <span className="font-medium">Email:</span>{" "}
                {user.email || "N/A"}
              </p>
              <p className="text-green-600 mt-2 text-sm">✓ Đã đăng nhập</p>
            </div>
          ) : (
            <div>
              <p className="text-red-500 mb-2">
                Bạn chưa đăng nhập. Vui lòng đăng nhập để sử dụng đầy đủ tính
                năng gợi ý.
              </p>
              <Link
                to="/login"
                className="inline-block px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition"
              >
                Đăng nhập
              </Link>
            </div>
          )}
        </div>

        {/* Điều khiển */}
        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition flex items-center gap-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Đang tải...
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Tải gợi ý
              </>
            )}
          </button>

          <button
            onClick={handleUpdateRecommendations}
            className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition flex items-center gap-2"
            disabled={updateMutation.isPending || !isAuthenticated}
          >
            {updateMutation.isPending ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Đang cập nhật...
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 14l-7 7m0 0l-7-7m7 7V3"
                  />
                </svg>
                Cập nhật gợi ý
              </>
            )}
          </button>

          <button
            onClick={() => setShowRawData(!showRawData)}
            className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition flex items-center gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
              />
            </svg>
            {showRawData ? "Ẩn dữ liệu JSON" : "Hiển thị JSON"}
          </button>

          <button
            onClick={checkModelStatus}
            className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 transition flex items-center gap-2"
            disabled={isCheckingStatus}
          >
            {isCheckingStatus ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Đang kiểm tra...
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Kiểm tra trạng thái
              </>
            )}
          </button>

          <button
            onClick={() => trainModelSyncMutation.mutate()}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition"
            disabled={trainModelSyncMutation.isPending}
          >
            {trainModelSyncMutation.isPending ? (
              <span className="flex items-center gap-2">
                <svg
                  className="animate-spin h-5 w-5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Đang huấn luyện đồng bộ...
              </span>
            ) : (
              "Huấn luyện trực tiếp (không async)"
            )}
          </button>
        </div>

        {/* Hướng dẫn */}
        <div className="mb-6 p-4 border-l-4 border-blue-500 bg-blue-50">
          <h3 className="font-medium mb-1">Hướng dẫn:</h3>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>
              Nhấn <strong>Tải gợi ý</strong> để xem các sân thể thao được đề
              xuất cho bạn
            </li>
            <li>
              Nhấn <strong>Cập nhật gợi ý</strong> để yêu cầu hệ thống tính toán
              lại đề xuất dựa trên dữ liệu mới nhất
            </li>
            <li>
              Sau khi bạn đặt sân mới hoặc đánh giá sân, hãy cập nhật gợi ý để
              nhận đề xuất chính xác hơn
            </li>
          </ul>
        </div>

        {/* Trạng thái mô hình */}
        {modelStatus && (
          <div className="mb-6 p-4 border rounded-lg bg-gray-50">
            <h3 className="font-medium mb-3">Trạng thái mô hình:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="mb-2">
                  <span className="font-medium">Trạng thái huấn luyện:</span>{" "}
                  {modelStatus.trained ? (
                    <span className="text-green-600">Đã huấn luyện</span>
                  ) : (
                    <span className="text-red-600">Chưa huấn luyện</span>
                  )}
                </p>
                <p className="mb-2">
                  <span className="font-medium">
                    Thời gian huấn luyện gần nhất:
                  </span>{" "}
                  {modelStatus.last_training_time ? (
                    new Date(modelStatus.last_training_time).toLocaleString()
                  ) : (
                    <span className="text-gray-500">Chưa có</span>
                  )}
                </p>
              </div>
              <div>
                <p className="mb-2">
                  <span className="font-medium">
                    Số lượng dữ liệu huấn luyện:
                  </span>
                </p>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  <li>
                    <span className="font-medium">Bookings:</span>{" "}
                    {modelStatus.stats?.total_bookings || 0}
                  </li>
                  <li>
                    <span className="font-medium">Comments:</span>{" "}
                    {modelStatus.stats?.total_comments || 0}
                  </li>
                  <li>
                    <span className="font-medium">Sport Centers:</span>{" "}
                    {modelStatus.stats?.total_sport_centers || 0}
                  </li>
                  <li>
                    <span className="font-medium">Customers:</span>{" "}
                    {modelStatus.stats?.total_customers || 0}
                  </li>
                </ul>
              </div>
            </div>
            {modelStatus.interaction_stats && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="font-medium mb-2">Thông tin ma trận tương tác:</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="bg-blue-50 p-3 rounded-md">
                    <p className="font-medium text-blue-800">
                      Kích thước ma trận:
                    </p>
                    <p>
                      {modelStatus.interaction_stats.matrix_shape?.[0] || 0} x{" "}
                      {modelStatus.interaction_stats.matrix_shape?.[1] || 0}
                    </p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-md">
                    <p className="font-medium text-blue-800">
                      Số phần tử khác 0:
                    </p>
                    <p>{modelStatus.interaction_stats.nonzero_entries || 0}</p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-md">
                    <p className="font-medium text-blue-800">Mật độ:</p>
                    <p>
                      {(
                        modelStatus.interaction_stats.density * 100 || 0
                      ).toFixed(4)}
                      %
                    </p>
                  </div>
                </div>
                {modelStatus.interaction_stats.top_users && (
                  <div className="mt-4">
                    <p className="font-medium mb-2">
                      Top người dùng có nhiều tương tác nhất:
                    </p>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm divide-y divide-gray-200">
                        <thead>
                          <tr>
                            <th className="px-4 py-2 text-left">User ID</th>
                            <th className="px-4 py-2 text-left">
                              Số tương tác
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 bg-white">
                          {modelStatus.interaction_stats.top_users.map(
                            (user, idx) => (
                              <tr key={idx}>
                                <td className="px-4 py-2 font-mono text-xs">
                                  {user.user_id}
                                </td>
                                <td className="px-4 py-2">
                                  {user.interactions}
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
            {modelStatus.booking_stats?.top_customers && (
              <div className="mt-4">
                <button
                  onClick={() => handleTrainModel()}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition"
                  disabled={trainModelMutation.isPending}
                >
                  {trainModelMutation.isPending ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="animate-spin h-5 w-5"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Đang huấn luyện...
                    </span>
                  ) : (
                    "Huấn luyện lại mô hình"
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Kết quả API */}
        <div className="border rounded-lg">
          <div className="bg-gray-100 p-3 border-b flex justify-between items-center">
            <h3 className="font-medium">Kết quả gợi ý:</h3>
            {data && (
              <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                Nguồn: {data.source || "API"}
              </span>
            )}
          </div>

          <div className="p-4">
            {isLoading && (
              <div className="flex justify-center items-center h-40">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p className="text-gray-500">Đang tải dữ liệu gợi ý...</p>
                </div>
              </div>
            )}

            {isError && (
              <div className="bg-red-50 border border-red-200 p-4 rounded text-red-600">
                <div className="flex items-center gap-2 mb-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <p className="font-medium">Đã xảy ra lỗi:</p>
                </div>
                <p>{error?.message || "Không thể tải dữ liệu gợi ý"}</p>
                <div className="mt-3 text-sm">
                  <p>Nguyên nhân có thể do:</p>
                  <ul className="list-disc pl-5 mt-1">
                    <li>ML service chưa được khởi động</li>
                    <li>Kết nối đến backend bị lỗi</li>
                    <li>Token đăng nhập hết hạn</li>
                  </ul>
                </div>
              </div>
            )}

            {!isLoading && !isError && data && (
              <div>
                {/* Thông tin cơ bản */}
                <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-md">
                  <p>
                    <span className="font-medium">Trạng thái:</span>{" "}
                    {data.success ? (
                      <span className="text-green-600">Thành công</span>
                    ) : (
                      <span className="text-red-600">Thất bại</span>
                    )}
                  </p>
                  <p>
                    <span className="font-medium">Nguồn dữ liệu:</span>{" "}
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs">
                      {data.source === "cache"
                        ? "Cache (đã lưu trong DB)"
                        : data.source === "ml-service"
                        ? "ML Service (tính toán mới)"
                        : data.source || "API"}
                    </span>
                  </p>
                  <p>
                    <span className="font-medium">Số lượng gợi ý:</span>{" "}
                    <span className="font-bold">{data.data?.length || 0}</span>{" "}
                    sân thể thao
                  </p>
                </div>

                {/* Danh sách gợi ý */}
                {data.data && data.data.length > 0 ? (
                  <div className="mb-4">
                    <h4 className="font-medium mb-3">
                      Danh sách các sân được gợi ý:
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {data.data.map((rec, index) => (
                        <div
                          key={index}
                          className="border p-4 rounded-md hover:shadow-md transition-shadow duration-200"
                        >
                          <div className="flex justify-between items-start mb-2">
                            {/* Thêm kiểm tra để xác định nếu rec.sportCenterId là đối tượng */}
                            <h5 className="font-medium text-lg">
                              {typeof rec.name === "string"
                                ? rec.name
                                : rec.sportCenterId &&
                                  typeof rec.sportCenterId === "object" &&
                                  rec.sportCenterId.name
                                ? rec.sportCenterId.name
                                : "Không có tên"}
                            </h5>
                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                              Điểm: {rec.score ? rec.score.toFixed(2) : "N/A"}
                            </span>
                          </div>

                          <p className="text-gray-600 text-sm mb-3">
                            <span className="font-medium">ID:</span>{" "}
                            <span className="font-mono bg-gray-100 px-1 rounded text-xs">
                              {/* Kiểm tra nếu sportCenterId là một đối tượng */}
                              {typeof rec.sportCenterId === "object" &&
                              rec.sportCenterId._id
                                ? rec.sportCenterId._id
                                : rec.sportCenterId || "N/A"}
                            </span>
                          </p>

                          <div className="bg-yellow-50 p-2 rounded border border-yellow-100 text-sm">
                            <p className="font-medium text-yellow-800">
                              Lý do gợi ý:
                            </p>
                            <p>{rec.reason || "Không có thông tin"}</p>
                          </div>

                          <div className="mt-3">
                            <Link
                              to={`/customer/sportcenterdetail/${
                                typeof rec.sportCenterId === "object"
                                  ? rec.sportCenterId._id
                                  : rec.sportCenterId
                              }`}
                              className="text-blue-500 hover:text-blue-700 text-sm flex items-center gap-1"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                                />
                              </svg>
                              Xem chi tiết
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-12 w-12 mx-auto text-amber-400 mb-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M20 12H4"
                      />
                    </svg>
                    <h5 className="text-lg font-medium text-amber-600 mb-1">
                      Không có gợi ý nào
                    </h5>
                    <p className="text-gray-500 max-w-md mx-auto">
                      Hệ thống chưa có đủ dữ liệu để tạo gợi ý cho bạn. Hãy thử
                      đặt và đánh giá một số sân trước!
                    </p>
                  </div>
                )}

                {/* JSON raw data */}
                {showRawData && (
                  <div className="mt-6">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-medium">Dữ liệu JSON gốc:</h4>
                      <span className="text-xs text-gray-500">
                        (Dành cho nhà phát triển)
                      </span>
                    </div>
                    <pre className="bg-gray-100 p-4 rounded-md overflow-auto max-h-96 text-sm font-mono">
                      {apiResponse}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {!isLoading && !isError && !data && (
              <div className="text-center py-12">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-16 w-16 mx-auto text-gray-400 mb-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-gray-500 mb-4">
                  Chưa có dữ liệu. Nhấn "Tải gợi ý" để kiểm tra API.
                </p>
                <button
                  onClick={() => refetch()}
                  className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition inline-flex items-center gap-2"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Tải gợi ý
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TestRecommendation;
