import { useState, useEffect } from "react";
import { useTrainModel } from "@/hooks/useRecommendation";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import axiosInstance from "@/utils/AxiosInstance";
import { useMutation } from "@tanstack/react-query";
import { useAdminStore } from "@/store/AdminStore";

function ModelManagement() {
  const { user, isAuthenticated } = useAdminStore();
  const trainModelMutation = useTrainModel();

  const [modelStatus, setModelStatus] = useState(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [trainingResult, setTrainingResult] = useState(null);
  const [showTrainingDetails, setShowTrainingDetails] = useState(false);
  const [debugData, setDebugData] = useState(null);
  const [isLoadingDebug, setIsLoadingDebug] = useState(false);
  const [selectedDebugTab, setSelectedDebugTab] = useState("statistics");

  useEffect(() => {
    if (isAuthenticated && user && user.role !== "Admin") {
      toast.error("Bạn không có quyền truy cập trang này");
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (isAuthenticated) {
      checkModelStatus();
    }
  }, [isAuthenticated]);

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
      setTrainingResult(response.data.data);
      setShowTrainingDetails(true);
      toast.success("Đã huấn luyện trực tiếp mô hình thành công");

      setTimeout(() => {
        checkModelStatus();
      }, 3000);
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Không thể huấn luyện mô hình"
      );
      setTrainingResult({
        success: false,
        error: error.response?.data?.error || error.message,
        details: error.response?.data?.details || "Không có thông tin chi tiết",
      });
      setShowTrainingDetails(true);
    },
  });

  const handleTrainModel = () => {
    trainModelMutation.mutate(undefined, {
      onSuccess: () => {
        setTimeout(() => {
          checkModelStatus();
        }, 2000);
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
                  <li>
                    <span className="font-medium">Comments:</span>{" "}
                    {trainingResult.stats.total_comments || 0}
                  </li>
                  <li>
                    <span className="font-medium">Customers:</span>{" "}
                    {trainingResult.stats.total_customers || 0}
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

  // Hàm debug data preparation
  const handleDebugDataPreparation = async () => {
    setIsLoadingDebug(true);
    try {
      const response = await axiosInstance.get(
        "/recommendations/debug/prepare-data"
      );
      setDebugData(response.data);
      setSelectedDebugTab("preparation");
      toast.success("Đã tải dữ liệu debug thành công");
    } catch (error) {
      toast.error("Không thể tải dữ liệu debug");
    } finally {
      setIsLoadingDebug(false);
    }
  };

  // Hàm debug all training data
  const handleDebugAllTrainingData = async () => {
    setIsLoadingDebug(true);
    try {
      const response = await axiosInstance.get(
        "/recommendations/debug/all-training-data"
      );
      setDebugData(response.data);
      setSelectedDebugTab("training");
      toast.success("Đã tải dữ liệu huấn luyện thành công");
    } catch (error) {
      toast.error("Không thể tải dữ liệu huấn luyện");
    } finally {
      setIsLoadingDebug(false);
    }
  };

  // Render debug data tab
  const renderDebugTab = () => {
    if (!debugData) return null;

    if (selectedDebugTab === "preparation") {
      return (
        <div className="mt-4 bg-white border rounded-lg p-4">
          <h3 className="font-medium mb-3">Kết quả chuẩn bị dữ liệu:</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="border rounded-lg p-3">
              <h4 className="font-medium mb-2">Bookings</h4>
              <p>Số lượng: {debugData.bookings?.count || 0}</p>
              <div className="mt-2">
                <details className="text-sm">
                  <summary className="cursor-pointer text-blue-600">
                    Xem mẫu dữ liệu
                  </summary>
                  <pre className="mt-2 bg-gray-100 p-2 rounded overflow-auto max-h-40 text-xs">
                    {JSON.stringify(debugData.bookings?.sample || [], null, 2)}
                  </pre>
                </details>
              </div>
            </div>

            <div className="border rounded-lg p-3">
              <h4 className="font-medium mb-2">Sport Centers</h4>
              <p>Số lượng: {debugData.centers?.count || 0}</p>
              <div className="mt-2">
                <details className="text-sm">
                  <summary className="cursor-pointer text-blue-600">
                    Xem mẫu dữ liệu
                  </summary>
                  <pre className="mt-2 bg-gray-100 p-2 rounded overflow-auto max-h-40 text-xs">
                    {JSON.stringify(debugData.centers?.sample || [], null, 2)}
                  </pre>
                </details>
              </div>
            </div>

            <div className="border rounded-lg p-3">
              <h4 className="font-medium mb-2">Customers</h4>
              <p>Số lượng: {debugData.customers?.count || 0}</p>
              <div className="mt-2">
                <details className="text-sm">
                  <summary className="cursor-pointer text-blue-600">
                    Xem mẫu dữ liệu
                  </summary>
                  <pre className="mt-2 bg-gray-100 p-2 rounded overflow-auto max-h-40 text-xs">
                    {JSON.stringify(debugData.customers?.sample || [], null, 2)}
                  </pre>
                </details>
              </div>
            </div>
          </div>

          {debugData.preparation && (
            <div className="mt-4 border-t pt-4">
              <h4 className="font-medium mb-2">Kết quả chuẩn bị LightFM</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 p-3 rounded-md">
                  <p className="font-medium">Users</p>
                  <p className="text-xl">{debugData.preparation.user_count}</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-md">
                  <p className="font-medium">Items</p>
                  <p className="text-xl">{debugData.preparation.item_count}</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-md">
                  <p className="font-medium">Tương tác</p>
                  <p className="text-xl">
                    {debugData.preparation.non_zero_count}
                  </p>
                </div>
              </div>
            </div>
          )}

          {debugData.preparation_error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <h4 className="font-medium text-red-800 mb-1">
                Lỗi khi chuẩn bị dữ liệu
              </h4>
              <p className="text-red-600 text-sm">
                {debugData.preparation_error}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (selectedDebugTab === "training") {
      return (
        <div className="mt-4 bg-white border rounded-lg p-4">
          <h3 className="font-medium mb-3">Dữ liệu huấn luyện:</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="border rounded-lg p-3">
              <h4 className="font-medium mb-2">Thống kê chung</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>
                  <span className="font-medium">Bookings:</span>{" "}
                  {debugData.stats?.total_bookings || 0}
                </li>
                <li>
                  <span className="font-medium">Comments:</span>{" "}
                  {debugData.stats?.total_comments || 0}
                </li>
                <li>
                  <span className="font-medium">Sport Centers:</span>{" "}
                  {debugData.stats?.total_sport_centers || 0}
                </li>
                <li>
                  <span className="font-medium">Customers:</span>{" "}
                  {debugData.stats?.total_customers || 0}
                </li>
                <li>
                  <span className="font-medium">Model Trained:</span>{" "}
                  {debugData.stats?.model_trained ? (
                    <span className="text-green-600">Đã huấn luyện</span>
                  ) : (
                    <span className="text-red-600">Chưa huấn luyện</span>
                  )}
                </li>
              </ul>
            </div>

            <div className="border rounded-lg p-3">
              <h4 className="font-medium mb-2">Thông tin Bookings</h4>
              {debugData.booking_stats?.status_distribution && (
                <div className="mb-3">
                  <p className="font-medium text-sm mb-1">
                    Trạng thái Booking:
                  </p>
                  <ul className="grid grid-cols-2 gap-2 text-sm">
                    {Object.entries(
                      debugData.booking_stats.status_distribution
                    ).map(([status, count]) => (
                      <li key={status} className="flex justify-between">
                        <span>{status}:</span>
                        <span className="font-medium">{count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {debugData.booking_stats?.top_customers && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-blue-600">
                    Top khách hàng đặt nhiều nhất
                  </summary>
                  <div className="mt-2 overflow-auto max-h-40">
                    <table className="min-w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-2 py-1 text-left">Customer ID</th>
                          <th className="px-2 py-1 text-left">Bookings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {debugData.booking_stats.top_customers.map(
                          (customer, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-2 py-1 font-mono">
                                {customer.customer_id}
                              </td>
                              <td className="px-2 py-1">
                                {customer.booking_count}
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
            </div>
          </div>

          {debugData.interaction_stats && (
            <div className="mt-4 border-t pt-4">
              <h4 className="font-medium mb-2">Thông tin ma trận tương tác</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="bg-blue-50 p-3 rounded-md">
                  <p className="font-medium text-blue-800">
                    Kích thước ma trận:
                  </p>
                  <p>
                    {debugData.interaction_stats.matrix_shape?.[0] || 0} x{" "}
                    {debugData.interaction_stats.matrix_shape?.[1] || 0}
                  </p>
                </div>
                <div className="bg-blue-50 p-3 rounded-md">
                  <p className="font-medium text-blue-800">
                    Số phần tử khác 0:
                  </p>
                  <p>{debugData.interaction_stats.nonzero_entries || 0}</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-md">
                  <p className="font-medium text-blue-800">Mật độ:</p>
                  <p>
                    {(debugData.interaction_stats.density * 100).toFixed(4)}%
                  </p>
                </div>
              </div>

              {debugData.interaction_stats.top_users && (
                <div className="mt-4">
                  <h5 className="font-medium mb-2">
                    Top người dùng có nhiều tương tác nhất:
                  </h5>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left">User ID</th>
                          <th className="px-4 py-2 text-left">Số tương tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 bg-white">
                        {debugData.interaction_stats.top_users.map(
                          (user, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-4 py-2 font-mono text-xs">
                                {user.user_id}
                              </td>
                              <td className="px-4 py-2">{user.interactions}</td>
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

          {debugData.samples && (
            <div className="mt-4 border-t pt-4">
              <h4 className="font-medium mb-2">Mẫu dữ liệu</h4>
              <div className="flex space-x-2 border-b mb-3">
                <button
                  onClick={() => setSelectedDebugTab("samples-booking")}
                  className={`px-3 py-2 text-sm ${
                    selectedDebugTab === "samples-booking"
                      ? "border-b-2 border-blue-500 text-blue-600"
                      : "text-gray-600"
                  }`}
                >
                  Bookings
                </button>
                <button
                  onClick={() => setSelectedDebugTab("samples-comment")}
                  className={`px-3 py-2 text-sm ${
                    selectedDebugTab === "samples-comment"
                      ? "border-b-2 border-blue-500 text-blue-600"
                      : "text-gray-600"
                  }`}
                >
                  Comments
                </button>
                <button
                  onClick={() => setSelectedDebugTab("samples-center")}
                  className={`px-3 py-2 text-sm ${
                    selectedDebugTab === "samples-center"
                      ? "border-b-2 border-blue-500 text-blue-600"
                      : "text-gray-600"
                  }`}
                >
                  Sport Centers
                </button>
              </div>

              {selectedDebugTab === "samples-booking" && (
                <pre className="bg-gray-100 p-2 rounded overflow-auto max-h-80 text-xs">
                  {JSON.stringify(
                    debugData.samples.booking_samples || [],
                    null,
                    2
                  )}
                </pre>
              )}

              {selectedDebugTab === "samples-comment" && (
                <pre className="bg-gray-100 p-2 rounded overflow-auto max-h-80 text-xs">
                  {JSON.stringify(
                    debugData.samples.comment_samples || [],
                    null,
                    2
                  )}
                </pre>
              )}

              {selectedDebugTab === "samples-center" && (
                <pre className="bg-gray-100 p-2 rounded overflow-auto max-h-80 text-xs">
                  {JSON.stringify(
                    debugData.samples.sport_center_samples || [],
                    null,
                    2
                  )}
                </pre>
              )}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="mt-4 bg-white border rounded-lg p-4">
        <h3 className="font-medium mb-3">Thống kê:</h3>
        <p className="text-gray-500">
          Vui lòng chọn loại dữ liệu debug để hiển thị
        </p>
      </div>
    );
  };

  return (
    <div className="container mx-auto p-6 max-w-5xl">
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <Link to="/admin/dashboard" className="text-blue-500 hover:underline">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-gray-600">Quản lý mô hình đề xuất</span>
        </div>
      </div>

      <div className="bg-white shadow-md rounded-lg p-6 mb-8">
        <h1 className="text-2xl font-bold mb-2">Quản lý mô hình đề xuất</h1>
        <p className="text-gray-600 mb-6">
          Trang quản lý dành cho Admin để huấn luyện, theo dõi và debug mô hình
          đề xuất sân thể thao.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-6">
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
            onClick={handleTrainModel}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition flex items-center gap-2"
            disabled={trainModelMutation.isPending}
          >
            {trainModelMutation.isPending ? (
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
                Đang huấn luyện (bất đồng bộ)...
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
                    d="M19 11H5m14 0a2 2 0 002 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
                Huấn luyện mô hình (bất đồng bộ)
              </>
            )}
          </button>

          <button
            onClick={() => trainModelSyncMutation.mutate()}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition flex items-center gap-2"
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
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                Huấn luyện đồng bộ (trực tiếp)
              </>
            )}
          </button>
        </div>

        {/* Debug Buttons */}
        <div className="mb-6 p-4 border-l-4 border-amber-500 bg-amber-50">
          <h3 className="font-medium mb-2">Công cụ debug:</h3>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleDebugDataPreparation}
              className="px-3 py-1.5 bg-amber-500 text-white rounded hover:bg-amber-600 transition text-sm flex items-center gap-1"
              disabled={isLoadingDebug}
            >
              {isLoadingDebug ? (
                <svg
                  className="animate-spin h-4 w-4"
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
              ) : (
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
                    d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"
                  />
                </svg>
              )}
              Debug chuẩn bị dữ liệu
            </button>

            <button
              onClick={handleDebugAllTrainingData}
              className="px-3 py-1.5 bg-amber-500 text-white rounded hover:bg-amber-600 transition text-sm flex items-center gap-1"
              disabled={isLoadingDebug}
            >
              {isLoadingDebug ? (
                <svg
                  className="animate-spin h-4 w-4"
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
              ) : (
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
                    d="M10 21h7a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v11m0 5l4.879-4.879m0 0a3 3 0 104.243-4.242 3 3 0 00-4.243 4.242z"
                  />
                </svg>
              )}
              Debug dữ liệu huấn luyện
            </button>

            <Link
              to="/recommendation-test"
              className="px-3 py-1.5 bg-gray-500 text-white rounded hover:bg-gray-600 transition text-sm flex items-center gap-1"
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
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
              Trang kiểm tra gợi ý
            </Link>
          </div>
        </div>

        {/* Hiển thị kết quả huấn luyện chi tiết */}
        {showTrainingDetails && renderTrainingResult()}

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
          </div>
        )}

        {/* Debug data tabs */}
        {debugData && (
          <div className="mb-6">
            <div className="flex border-b">
              <button
                onClick={() => setSelectedDebugTab("statistics")}
                className={`px-4 py-2 ${
                  selectedDebugTab === "statistics"
                    ? "border-b-2 border-blue-500 text-blue-600"
                    : "text-gray-500"
                }`}
              >
                Thống kê
              </button>
              <button
                onClick={() => setSelectedDebugTab("preparation")}
                className={`px-4 py-2 ${
                  selectedDebugTab === "preparation"
                    ? "border-b-2 border-blue-500 text-blue-600"
                    : "text-gray-500"
                }`}
              >
                Chuẩn bị dữ liệu
              </button>
              <button
                onClick={() => setSelectedDebugTab("training")}
                className={`px-4 py-2 ${
                  selectedDebugTab === "training"
                    ? "border-b-2 border-blue-500 text-blue-600"
                    : "text-gray-500"
                }`}
              >
                Dữ liệu huấn luyện
              </button>
            </div>

            {renderDebugTab()}
          </div>
        )}
      </div>
    </div>
  );
}

export default ModelManagement;
