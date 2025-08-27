const axios = require("axios");
const mongoose = require("mongoose");

const recommendationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      unique: true,
    },
    recommendations: [
      {
        sportCenterId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "SportCenter",
        },
        name: String,
        score: Number,
        reason: String,
      },
    ],
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const Recommendation = mongoose.model("Recommendation", recommendationSchema);

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

exports.getRecommendations = async (userId, count = 8) => {
  try {
    // Chuyển userId thành ObjectId nếu cần
    const objectId = mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId;

    // Làm mới dữ liệu từ ML service trước khi trả về
    try {
      console.log(
        `Refreshing recommendations for user ${userId} from ML service`
      );
      const mlResponse = await axios.post(`${ML_SERVICE_URL}/recommendations`, {
        userId: userId.toString(),
        count,
        forceRefresh: true,
      });

      if (mlResponse.data && mlResponse.data.recommendations) {
        console.log(
          "Raw ML response:",
          JSON.stringify(mlResponse.data.recommendations, null, 2)
        );

        // Xóa dữ liệu cũ trước khi cập nhật
        await Recommendation.findOneAndDelete({ userId: objectId });

        // Xử lý dữ liệu từ ML service - SỬA ĐỂ XỬ LÝ CẢ HAI FORMAT
        const processedRecommendations = mlResponse.data.recommendations
          .map((rec) => {
            let sportCenterId;

            // Xử lý các format khác nhau
            if (rec.sportCenterId) {
              // Format chuẩn: có sportCenterId
              sportCenterId = rec.sportCenterId._id || rec.sportCenterId;
            } else if (rec.sport_center_id) {
              // Format từ ML service: có sport_center_id
              sportCenterId = rec.sport_center_id;
            } else if (rec._id) {
              // Format khác: chỉ có _id
              sportCenterId = rec._id;
            } else {
              console.warn("Unknown recommendation format:", rec);
              return null;
            }

            return {
              sportCenterId: sportCenterId,
              name: rec.name,
              score: rec.score,
              reason: rec.reason || "ML recommendation",
            };
          })
          .filter(Boolean); // Loại bỏ null values

        console.log(
          "Processed recommendations:",
          JSON.stringify(processedRecommendations, null, 2)
        );

        // Lưu kết quả mới vào MongoDB
        const newRecommendation = await Recommendation.create({
          userId: objectId,
          recommendations: processedRecommendations,
          updatedAt: new Date(),
        });

        console.log(
          "Saved to DB:",
          JSON.stringify(newRecommendation.recommendations, null, 2)
        );

        // Populate dữ liệu sau khi lưu
        const populatedRecommendation = await Recommendation.findById(
          newRecommendation._id
        ).populate({
          path: "recommendations.sportCenterId",
          select:
            "name address description avatarImage bigImage courts avgRating recommendationScore",
        });

        console.log(
          "After populate:",
          JSON.stringify(populatedRecommendation?.recommendations, null, 2)
        );

        if (
          !populatedRecommendation ||
          !populatedRecommendation.recommendations
        ) {
          throw new Error("Failed to populate recommendations");
        }

        // Trả về số lượng đề xuất theo yêu cầu
        const limitedRecommendations =
          populatedRecommendation.recommendations.slice(0, count);

        return {
          success: true,
          data: limitedRecommendations,
          source: "ml-service-fresh",
          updatedAt: populatedRecommendation.updatedAt,
        };
      }
    } catch (mlError) {
      console.log(
        `Error refreshing from ML service: ${mlError.message}, falling back to database`
      );
      console.error("ML Error details:", mlError);
      // Tiếp tục với dữ liệu trong database nếu ML service lỗi
    }

    // Lấy dữ liệu từ MongoDB nếu ML service lỗi
    console.log("Fetching recommendations from database...");

    // Lấy raw data trước
    const userRecommendationsRaw = await Recommendation.findOne({
      userId: objectId,
    });

    if (
      userRecommendationsRaw &&
      userRecommendationsRaw.recommendations.length > 0
    ) {
      console.log(
        "Raw data from DB:",
        JSON.stringify(
          userRecommendationsRaw.recommendations.slice(0, 3),
          null,
          2
        )
      );

      // Kiểm tra format và chuyển đổi nếu cần
      let needsConversion = false;
      const convertedRecommendations =
        userRecommendationsRaw.recommendations.map((rec) => {
          if (rec.sport_center_id && !rec.sportCenterId) {
            needsConversion = true;
            return {
              ...rec.toObject(),
              sportCenterId: rec.sport_center_id,
              sport_center_id: undefined, // Xóa field cũ
            };
          }
          return rec;
        });

      if (needsConversion) {
        console.log("Converting sport_center_id to sportCenterId format...");

        // Cập nhật document với format mới
        await Recommendation.findByIdAndUpdate(userRecommendationsRaw._id, {
          recommendations: convertedRecommendations,
        });
      }

      // Populate dữ liệu
      const populatedRecommendation = await Recommendation.findOne({
        userId: objectId,
      }).populate({
        path: "recommendations.sportCenterId",
        select:
          "name address description avatarImage bigImage courts avgRating recommendationScore",
      });

      if (
        populatedRecommendation &&
        populatedRecommendation.recommendations.length > 0
      ) {
        console.log(
          `Retrieved and populated recommendations for user ${userId} from MongoDB`
        );
        console.log(
          "Populated data sample:",
          JSON.stringify(populatedRecommendation.recommendations[0], null, 2)
        );

        // Trả về số lượng đề xuất theo yêu cầu
        const limitedRecommendations =
          populatedRecommendation.recommendations.slice(0, count);
        return {
          success: true,
          data: limitedRecommendations,
          source: "mongodb",
          updatedAt: populatedRecommendation.updatedAt,
        };
      }
    }

    console.log("RECOMMENDATION DATA - No data found");

    // Không có dữ liệu nào, trả về mảng rỗng
    return {
      success: false,
      message: "No recommendations available",
      data: [],
    };
  } catch (error) {
    console.error("Error getting recommendations:", error);
    return {
      success: false,
      message: error.message || "Failed to get recommendations",
      data: [],
    };
  }
};

exports.updateUserRecommendations = async (userId) => {
  try {
    await axios.post(`${ML_SERVICE_URL}/update-user-recommendations/${userId}`);
    return { success: true };
  } catch (error) {
    console.error("Error updating recommendations:", error);
    return {
      success: false,
      message: error.message || "Failed to update recommendations",
    };
  }
};

exports.trainModel = async () => {
  try {
    console.log("Triggering model training...");
    const response = await axios.post(`${ML_SERVICE_URL}/train`);
    console.log("Model training triggered successfully");
    return {
      success: true,
      message: "Model training triggered successfully",
    };
  } catch (error) {
    console.error("Error training model:", error);
    return {
      success: false,
      message: error.message || "Failed to train model",
    };
  }
};

exports.triggerRecommendationUpdate = async () => {
  try {
    const ML_SERVICE_URL =
      process.env.ML_SERVICE_URL || "http://localhost:8000";
    await axios.post(`${ML_SERVICE_URL}/trigger-recommendation-update`);
    console.log("Triggered recommendation update successfully");
    return {
      success: true,
      message: "Recommendation update triggered successfully",
    };
  } catch (error) {
    console.error("Error triggering recommendation update:", error);
    return {
      success: false,
      message: error.message || "Failed to trigger recommendation update",
    };
  }
};
