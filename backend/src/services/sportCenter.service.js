const SportCenter = require("../models/sportCenter.model");
const {
  uploadSingleImage,
  uploadMultipleImages,
  deleteImageByUrl,
} = require("../utils/Cloudinary");
const mongoose = require("mongoose");
exports.createSportCenter = async (data) => {
  try {
    if (data.avatarImageFile) {
      const avatarResult = await uploadSingleImage(
        data.avatarImageFile.buffer || data.avatarImageFile.path
      );
      if (avatarResult.success) {
        data.avatarImage = avatarResult.data.secure_url;
      }
      delete data.avatarImageFile;
    }

    if (data.bigImageFile) {
      const bigImageResult = await uploadSingleImage(
        data.bigImageFile.buffer || data.bigImageFile.path
      );
      if (bigImageResult.success) {
        data.bigImage = bigImageResult.data.secure_url;
      }
      delete data.bigImageFile;
    }

    if (data.courtImageFiles && data.courtImageFiles.length > 0) {
      const courtImagePaths = data.courtImageFiles.map(
        (file) => file.buffer || file.path
      );
      const courtImageResults = await uploadMultipleImages(courtImagePaths);
      if (courtImageResults.success) {
        data.courtImage = courtImageResults.data.successful.map(
          (result) => result.secure_url
        );
      }
      delete data.courtImageFiles;
    }

    if (data.ownerPaymentMethods && data.ownerPaymentMethods.length > 0) {
      for (let i = 0; i < data.ownerPaymentMethods.length; i++) {
        const paymentMethod = data.ownerPaymentMethods[i];
        if (paymentMethod.qrCodeImageFile) {
          const qrResult = await uploadSingleImage(
            paymentMethod.qrCodeImageFile.buffer ||
              paymentMethod.qrCodeImageFile.path
          );
          if (qrResult.success) {
            paymentMethod.qrCodeImage = qrResult.data.secure_url;
          }
          delete paymentMethod.qrCodeImageFile;
        }
      }
    }

    return await SportCenter.create(data);
  } catch (error) {
    throw error;
  }
};

exports.getAllSportCenters = async () => {
  return SportCenter.find()
    .populate("ownerId", "fullName email phone")
    .lean()
    .then(async (sportCenters) => {
      const sportCenterIds = sportCenters.map((center) => center._id);

      const courts = await mongoose
        .model("Court")
        .find({
          sportCenterId: { $in: sportCenterIds },
        })
        .populate("courtTypeId")
        .lean();

      const courtIds = courts.map((court) => court._id);
      const timeSlotPolicies = await mongoose
        .model("TimeSlotPolicy")
        .find({
          courtId: { $in: courtIds },
        })
        .lean();

      const bookings = await mongoose
        .model("Booking")
        .find({
          courtId: { $in: courtIds },
        })
        .populate("customerId", "fullName email phone")
        .lean();

      const bookingIds = bookings.map((booking) => booking._id);

      const comments = await mongoose
        .model("Comment")
        .find({
          bookingId: { $in: bookingIds },
          status: "active",
        })
        .populate("customerId", "name email phone")
        .populate("bookingId")
        .lean();

      const serviceCategories = await mongoose
        .model("ServiceCategory")
        .find({
          sportCenterId: { $in: sportCenterIds },
        })
        .lean();

      const serviceCategoryIds = serviceCategories.map(
        (category) => category._id
      );
      const services = await mongoose
        .model("Service")
        .find({
          serviceCategoryId: { $in: serviceCategoryIds },
        })
        .lean();

      function calculateRatingScore(reviewCount, avgRating) {
        const qualityScore = avgRating / 5.0;
        const quantityScore = Math.log(1 + reviewCount) / Math.log(1001);
        return 0.4 * qualityScore + 0.6 * quantityScore;
      }

      return sportCenters.map((center) => {
        const centerCourts = courts.filter(
          (court) => court.sportCenterId.toString() === center._id.toString()
        );

        const courtsWithPoliciesAndBookings = centerCourts.map((court) => {
          const policies = timeSlotPolicies.filter(
            (policy) => policy.courtId.toString() === court._id.toString()
          );

          const courtBookings = bookings.filter(
            (booking) => booking.courtId.toString() === court._id.toString()
          );

          return {
            ...court,
            timeSlotPolicies: policies,
            bookings: courtBookings,
          };
        });

        const centerBookingIds = bookings
          .filter((booking) =>
            centerCourts.some(
              (court) => court._id.toString() === booking.courtId.toString()
            )
          )
          .map((booking) => booking._id.toString());

        const centerComments = comments.filter((comment) =>
          centerBookingIds.includes(comment.bookingId._id.toString())
        );

        const reviewCount = centerComments.length;
        const avgRating =
          reviewCount > 0
            ? centerComments.reduce((sum, comment) => sum + comment.rating, 0) /
              reviewCount
            : 0;

        const recommendationScore =
          reviewCount > 0 ? calculateRatingScore(reviewCount, avgRating) : 0;

        const centerServiceCategories = serviceCategories.filter(
          (category) =>
            category.sportCenterId.toString() === center._id.toString()
        );

        const serviceCategoriesWithServices = centerServiceCategories.map(
          (category) => {
            const categoryServices = services.filter(
              (service) =>
                service.serviceCategoryId.toString() === category._id.toString()
            );
            return { ...category, services: categoryServices };
          }
        );

        return {
          ...center,
          courts: courtsWithPoliciesAndBookings,
          comments: centerComments,
          serviceCategories: serviceCategoriesWithServices,
          reviewCount: reviewCount,
          avgRating: Math.round(avgRating * 10) / 10,
          recommendationScore: Math.round(recommendationScore * 1000) / 1000,
        };
      });
    });
};

exports.getSportCenterById = async (id) => {
  return SportCenter.findById(id)
    .populate("ownerId", "fullName email phone")
    .lean()
    .then(async (sportCenter) => {
      if (!sportCenter) return null;

      const courts = await mongoose
        .model("Court")
        .find({
          sportCenterId: sportCenter._id,
        })
        .populate("courtTypeId")
        .lean();

      const courtIds = courts.map((court) => court._id);

      const timeSlotPolicies = await mongoose
        .model("TimeSlotPolicy")
        .find({
          courtId: { $in: courtIds },
        })
        .lean();

      const bookings = await mongoose
        .model("Booking")
        .find({
          courtId: { $in: courtIds },
        })
        .populate("customerId", "fullName email phone")
        .lean();

      const comments = await mongoose
        .model("Comment")
        .find({
          sportCenterId: sportCenter._id,
        })
        .populate("customerId", "fullName email phone")
        .lean();

      const serviceCategories = await mongoose
        .model("ServiceCategory")
        .find({
          sportCenterId: sportCenter._id,
        })
        .lean();

      const serviceCategoryIds = serviceCategories.map(
        (category) => category._id
      );

      const services = await mongoose
        .model("Service")
        .find({
          serviceCategoryId: { $in: serviceCategoryIds },
        })
        .lean();

      const courtsWithPoliciesAndBookings = courts.map((court) => {
        const policies = timeSlotPolicies.filter(
          (policy) => policy.courtId.toString() === court._id.toString()
        );

        const courtBookings = bookings.filter(
          (booking) => booking.courtId.toString() === court._id.toString()
        );

        return {
          ...court,
          timeSlotPolicies: policies,
          bookings: courtBookings,
        };
      });

      const serviceCategoriesWithServices = serviceCategories.map(
        (category) => {
          const categoryServices = services.filter(
            (service) =>
              service.serviceCategoryId.toString() === category._id.toString()
          );
          return { ...category, services: categoryServices };
        }
      );

      return {
        ...sportCenter,
        courts: courtsWithPoliciesAndBookings,
        comments: comments,
        serviceCategories: serviceCategoriesWithServices,
      };
    });
};

exports.getSportCentersByOwnerId = async (ownerId) =>
  SportCenter.find({ ownerId }).populate("ownerId", "fullName email phone");

exports.updateSportCenter = async (id, data) => {
  try {
    console.log("Updating sport center with ID:", id);
    console.log("Update data:", JSON.stringify(data, null, 2));

    const existingSportCenter = await SportCenter.findById(id);
    if (!existingSportCenter) {
      throw new Error("Không tìm thấy trung tâm thể thao");
    }

    let currentCourtImages = [];

    if (data.courtImage) {
      try {
        if (typeof data.courtImage === "string") {
          currentCourtImages = JSON.parse(data.courtImage);
          console.log(
            "Successfully parsed courtImage JSON:",
            currentCourtImages
          );
        } else if (Array.isArray(data.courtImage)) {
          currentCourtImages = data.courtImage;
          console.log("courtImage is already an array:", currentCourtImages);
        }
      } catch (e) {
        console.error("Error parsing courtImage JSON:", e);
        console.error("Raw courtImage value:", data.courtImage);
        currentCourtImages = existingSportCenter.courtImage || [];
      }
    } else {
      currentCourtImages = existingSportCenter.courtImage || [];
      console.log(
        "No courtImage in request, using existing images:",
        currentCourtImages
      );
    }

    if (!Array.isArray(currentCourtImages)) {
      console.warn(
        "currentCourtImages is not an array, converting to empty array"
      );
      currentCourtImages = [];
    }

    try {
      const existingCourtImages = existingSportCenter.courtImage || [];

      if (!Array.isArray(existingCourtImages)) {
        console.warn(
          "existingCourtImages is not an array, converting to empty array"
        );
        existingCourtImages = [];
      }

      const removedImages = existingCourtImages.filter(
        (imgUrl) => !currentCourtImages.some((url) => url === imgUrl)
      );

      console.log("Existing court images:", existingCourtImages);
      console.log("Current court images from request:", currentCourtImages);
      console.log("Images to be removed:", removedImages);

      for (const imageUrl of removedImages) {
        try {
          const deleteResult = await deleteImageByUrl(imageUrl);
          console.log(`Deleted unused image ${imageUrl}:`, deleteResult);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete court image:",
            deleteError.message
          );
        }
      }
    } catch (deleteError) {
      console.error("Error processing image deletion:", deleteError);
    }

    if (data.courtImageFiles && data.courtImageFiles.length > 0) {
      try {
        console.log(
          `Processing ${data.courtImageFiles.length} new court images`
        );

        const newCourtImages = data.courtImageFiles
          .map((file) => {
            if (file.path && file.path.includes("cloudinary.com")) {
              console.log(`File already uploaded by Multer: ${file.path}`);
              return file.path;
            }
            return null;
          })
          .filter((url) => url !== null);

        if (newCourtImages.length === data.courtImageFiles.length) {
          console.log("All files already uploaded by Multer, skipping upload");
          data.courtImage = [...currentCourtImages, ...newCourtImages];
        } else {
          console.log("Some files need to be uploaded manually");
          const courtImageResults = await uploadMultipleImages(
            data.courtImageFiles
          );

          if (courtImageResults.success) {
            const uploadedImages = courtImageResults.data.successful.map(
              (result) => result.secure_url
            );
            console.log(
              `Successfully uploaded ${uploadedImages.length} new images`
            );
            data.courtImage = [...currentCourtImages, ...uploadedImages];
          } else {
            console.error(
              "Failed to upload court images:",
              courtImageResults.error
            );
            data.courtImage = currentCourtImages;
          }
        }
      } catch (uploadError) {
        console.error("Error uploading court images:", uploadError);
        data.courtImage = currentCourtImages;
      }

      delete data.courtImageFiles;
    } else {
      data.courtImage = currentCourtImages;
    }

    if (!Array.isArray(data.courtImage)) {
      console.warn("Final courtImage is not an array, setting to empty array");
      data.courtImage = [];
    }

    if (data.avatarImageFile) {
      if (existingSportCenter.avatarImage) {
        try {
          await deleteImageByUrl(existingSportCenter.avatarImage);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete old avatar:",
            deleteError.message
          );
        }
      }

      const avatarResult = await uploadSingleImage(
        data.avatarImageFile.buffer || data.avatarImageFile.path
      );
      if (avatarResult.success) {
        data.avatarImage = avatarResult.data.secure_url;
      }
      delete data.avatarImageFile;
    }

    if (data.bigImageFile) {
      if (existingSportCenter.bigImage) {
        try {
          await deleteImageByUrl(existingSportCenter.bigImage);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete old big image:",
            deleteError.message
          );
        }
      }

      const bigImageResult = await uploadSingleImage(
        data.bigImageFile.buffer || data.bigImageFile.path
      );
      if (bigImageResult.success) {
        data.bigImage = bigImageResult.data.secure_url;
      }
      delete data.bigImageFile;
    }

    if (
      Object.prototype.hasOwnProperty.call(data, "avatarImage") &&
      (data.avatarImage === null || data.avatarImage === "null")
    ) {
      if (existingSportCenter.avatarImage) {
        try {
          await deleteImageByUrl(existingSportCenter.avatarImage);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete avatar:",
            deleteError.message
          );
        }
      }
      data.avatarImage = null;
    }

    if (
      Object.prototype.hasOwnProperty.call(data, "bigImage") &&
      (data.bigImage === null || data.bigImage === "null")
    ) {
      if (existingSportCenter.bigImage) {
        try {
          await deleteImageByUrl(existingSportCenter.bigImage);
        } catch (deleteError) {
          console.warn(
            "Warning: Could not delete big image:",
            deleteError.message
          );
        }
      }
      data.bigImage = null;
    }

    if (data.ownerPaymentMethods && data.ownerPaymentMethods.length > 0) {
      for (let i = 0; i < data.ownerPaymentMethods.length; i++) {
        const paymentMethod = data.ownerPaymentMethods[i];
        if (paymentMethod.qrCodeImageFile) {
          const qrResult = await uploadSingleImage(
            paymentMethod.qrCodeImageFile.buffer ||
              paymentMethod.qrCodeImageFile.path
          );
          if (qrResult.success) {
            paymentMethod.qrCodeImage = qrResult.data.secure_url;
          }
          delete paymentMethod.qrCodeImageFile;
        }
      }
    }

    return await SportCenter.findByIdAndUpdate(id, data, {
      new: true,
    }).populate("ownerId", "fullName email phone");
  } catch (error) {
    console.error("Error in updateSportCenter:", error);
    throw error;
  }
};

exports.deleteSportCenter = async (id) => SportCenter.findByIdAndDelete(id);

exports.searchSportCenters = async (searchQuery) => {
  const query = {};
  if (searchQuery.name) {
    query.name = { $regex: searchQuery.name, $options: "i" };
  }
  if (searchQuery.province) {
    query["address.province"] = { $regex: searchQuery.province, $options: "i" };
  }
  if (searchQuery.district) {
    query["address.district"] = { $regex: searchQuery.district, $options: "i" };
  }
  return SportCenter.find(query).populate("ownerId", "fullName email phone");
};
