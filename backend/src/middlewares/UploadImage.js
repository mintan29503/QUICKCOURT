const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const { cloudinary } = require("../config/cloudinary");

const optimizedTransformation = [
  { width: 2000, crop: "limit" },
  { quality: "auto:best" },
  { fetch_format: "auto" },
  { dpr: "auto" },
];

const imageStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "booking-app",
    allowed_formats: ["jpg", "jpeg", "png", "gif", "webp"],
    format: "auto",
    resource_type: "auto",
    transformation: optimizedTransformation,
  },
});

const multerConfig = {
  storage: imageStorage,
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Chỉ chấp nhận file ảnh!"), false);
    }
  },
};

const uploadSingleImage = multer(multerConfig).single("image");

const uploadMultipleImages = multer(multerConfig).array("images", 10);

const uploadAnyImages = multer(multerConfig).any();

const createUploadMiddleware = (fieldName, maxCount = 1) => {
  const upload = multer(multerConfig);

  if (maxCount === 1) {
    return upload.single(fieldName);
  } else {
    return upload.array(fieldName, maxCount);
  }
};

const uploadSportCenterImages = multer(multerConfig).fields([
  { name: "avatarImageFile", maxCount: 1 },
  { name: "bigImageFile", maxCount: 1 },
  { name: "courtImageFiles", maxCount: 10 },
  { name: "qrCodeImage0", maxCount: 1 },
  { name: "qrCodeImage1", maxCount: 1 },
  { name: "qrCodeImage2", maxCount: 1 },
]);

const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File quá lớn. Kích thước tối đa là 15MB",
      });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Quá nhiều file. Tối đa 10 file",
      });
    }
  }

  if (error.message === "Chỉ chấp nhận file ảnh!") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  next(error);
};

module.exports = {
  uploadSingleImage,
  uploadMultipleImages,
  uploadAnyImages,
  uploadSportCenterImages,
  createUploadMiddleware,
  handleUploadError,
  optimizedTransformation,
};
