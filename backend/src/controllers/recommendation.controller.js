const recommendationService = require("../services/recommendation.service");
const axios = require("axios");

exports.getRecommendations = async (req, res) => {
  try {
    const userId = req.userId;
    const { count } = req.query;
    console.log("ĐANG LẤY RECOMMENDATIONS CHO USER:", userId);
    const recommendations = await recommendationService.getRecommendations(
      userId,
      count ? parseInt(count) : 8
    );
    console.log("Recommendations retrieved:", recommendations);

    res.json(recommendations);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi lấy gợi ý",
    });
  }
};

exports.updateUserRecommendations = async (req, res) => {
  try {
    const { userId } = req.params;
    console.log("Updating recommendations for user:", userId);

    const result = await recommendationService.updateUserRecommendations(
      userId
    );

    res.json({
      success: true,
      message: "Đã gửi yêu cầu cập nhật gợi ý",
      data: { userId, timestamp: new Date().toISOString() },
    });
  } catch (error) {
    console.error("Error updating recommendations:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi cập nhật gợi ý",
    });
  }
};

exports.trainModel = async (req, res) => {
  try {
    console.log(req.role);
    if (req.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Không có quyền thực hiện hành động này",
      });
    }

    const result = await recommendationService.trainModel();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Lỗi khi huấn luyện model",
    });
  }
};

exports.getTrainingData = async (req, res) => {
  try {
    const userId = req.params.userId;

    const ML_SERVICE_URL =
      process.env.ML_SERVICE_URL || "http://localhost:8000";
    const response = await axios.get(
      `${ML_SERVICE_URL}/debug/training-data/${userId}`
    );

    res.json(response.data);
  } catch (error) {
    console.error("Error getting training data:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Không thể lấy dữ liệu huấn luyện",
    });
  }
};

exports.getAllTrainingData = async (req, res) => {
  try {
    const ML_SERVICE_URL =
      process.env.ML_SERVICE_URL || "http://localhost:8000";
    const response = await axios.get(
      `${ML_SERVICE_URL}/debug/all-training-data`
    );

    res.json(response.data);
  } catch (error) {
    console.error("Error getting all training data:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Không thể lấy toàn bộ dữ liệu huấn luyện",
    });
  }
};

exports.getModelStatus = async (req, res) => {
  try {
    const ML_SERVICE_URL =
      process.env.ML_SERVICE_URL || "http://localhost:8000";
    const response = await axios.get(
      `${ML_SERVICE_URL}/debug/all-training-data`
    );

    res.json(response.data);
  } catch (error) {
    console.error("Error getting model status:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Không thể lấy trạng thái mô hình",
    });
  }
};

exports.trainModelSync = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Không có quyền thực hiện hành động này",
      });
    }

    const ML_SERVICE_URL =
      process.env.ML_SERVICE_URL || "http://localhost:8000";
    const response = await axios.post(`${ML_SERVICE_URL}/train-sync`);

    res.json({
      success: response.data.success,
      message: response.data.message || "Huấn luyện mô hình hoàn tất",
      data: response.data,
    });
  } catch (error) {
    console.error("Error training model synchronously:", error);
    res.status(500).json({
      success: false,
      message:
        error.response?.data?.message ||
        error.message ||
        "Lỗi khi huấn luyện mô hình",
      error: error.response?.data?.error || error.message,
    });
  }
};
