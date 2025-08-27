import React, {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import {
  useCustomer,
  useUpdateCustomer,
  useChangePassword,
} from "@/hooks/useCustomer";
import { useUpdateBookingStatus } from "@/hooks/useBooking";
import {
  useBookingsCanComment,
  useCreateComment,
  useMyComments,
} from "@/hooks/useComment";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  IconUser,
  IconCalendar,
  IconMapPin,
  IconClock,
  IconCreditCard,
  IconLogout,
  IconEdit,
  IconEye,
  IconEyeOff,
  IconPhone,
  IconMail,
  IconUserCircle,
  IconCamera,
  IconX,
  IconStarFilled,
  IconStar,
  IconMessage,
  IconPhoto,
  IconLoader2,
  IconLock,
  IconCheck,
} from "@tabler/icons-react";
import { UserRound } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import FileUploadDropzone from "@/components/UiLayout/FileUpLoadDropZone";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const StarRating = ({ rating, setRating, readOnly = false }) => {
  return (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`${
            readOnly ? "cursor-default" : "cursor-pointer"
          } text-yellow-400`}
          onClick={() => !readOnly && setRating(star)}
        >
          {star <= rating ? (
            <IconStarFilled className="w-5 h-5" />
          ) : (
            <IconStar className="w-5 h-5" />
          )}
        </button>
      ))}
    </div>
  );
};

const AccountTab = () => {
  const {
    user,
    login,
    register,
    logout,
    isAuthenticated,
    isLoginPending,
    isRegisterPending,
  } = useCustomerAuth();

  const [inputErrors, setInputErrors] = useState({
    phone: "",
    confirmPassword: "",
    passwordConfirm: "",
  });

  const { refetch: refetchUser } = useCustomer(user?._id);
  const updateCustomerMutation = useUpdateCustomer();
  const changePasswordMutation = useChangePassword();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [authForm, setAuthForm] = useState({
    email: "",
    password: "",
    name: "",
    phone: "",
    confirmPassword: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    email: "",
  });

  const [avatarFile, setAvatarFile] = useState(null);
  const [previewAvatar, setPreviewAvatar] = useState(null);

  const [reviewDialog, setReviewDialog] = useState({
    isOpen: false,
    booking: null,
  });
  const [viewReviewDialog, setViewReviewDialog] = useState({
    isOpen: false,
    comment: null,
  });

  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    content: "",
  });
  const [uploadedReviewImages, setUploadedReviewImages] = useState([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const { data: bookingsCanComment } = useBookingsCanComment();
  const { data: myComments } = useMyComments();
  const createCommentMutation = useCreateComment();

  const commentedBookings = useMemo(() => {
    if (!myComments?.data) return [];
    return myComments.data.map((comment) => comment.bookingId._id);
  }, [myComments]);

  const commentsByBookingId = useMemo(() => {
    if (!myComments?.data) return {};

    const mapping = {};
    myComments.data.forEach((comment) => {
      mapping[comment.bookingId._id] = comment;
    });

    return mapping;
  }, [myComments]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || "",
        phone: user.phone || "",
        email: user.email || "",
      });
    }
  }, [user]);

  const formatDate = useCallback((dateString) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }, []);

  const getStatusLabel = useCallback((status) => {
    const statusMap = {
      pending: "Chờ xác nhận",
      confirmed: "Đã xác nhận",
      completed: "Đã hoàn thành",
      cancelled: "Đã hủy",
      "no-show": "Không đến",
      commented: "Đã đánh giá",
    };
    return statusMap[status] || status;
  }, []);

  const getStatusBadge = useCallback(
    (status) => {
      const variants = {
        pending: "bg-yellow-100 text-yellow-800",
        confirmed: "bg-blue-100 text-blue-800",
        completed: "bg-green-100 text-green-800",
        cancelled: "bg-red-100 text-red-800",
        "no-show": "bg-gray-100 text-gray-800",
        commented: "bg-purple-100 text-purple-800",
      };

      return (
        <Badge className={variants[status] || "bg-gray-100 text-gray-800"}>
          {getStatusLabel(status)}
        </Badge>
      );
    },
    [getStatusLabel]
  );

  const formatTimeRange = useCallback((startTime, endTime) => {
    return `${startTime} - ${endTime}`;
  }, []);

  const getFullAddress = useCallback((address) => {
    if (!address) return "";
    const { street, ward, district, province } = address;
    return [street, ward, district, province].filter(Boolean).join(", ");
  }, []);

  const formatPrice = useCallback((price) => {
    if (!price && price !== 0) return "";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  }, []);

  const handleAuthFormChange = useCallback(
    (field) => (e) => {
      const value = e.target.value;
      setAuthForm((prev) => ({ ...prev, [field]: value }));

      if (field === "phone") {
        const phoneRegex = /^[0-9]{10,11}$/;
        if (value && !phoneRegex.test(value)) {
          setInputErrors((prev) => ({
            ...prev,
            phone: "Số điện thoại không hợp lệ (10-11 chữ số)",
          }));
        } else {
          setInputErrors((prev) => ({ ...prev, phone: "" }));
        }
      }

      if (field === "confirmPassword" || field === "password") {
        const password = field === "password" ? value : authForm.password;
        const confirmPassword =
          field === "confirmPassword" ? value : authForm.confirmPassword;

        if (confirmPassword && password !== confirmPassword) {
          setInputErrors((prev) => ({
            ...prev,
            confirmPassword: "Mật khẩu xác nhận không khớp",
          }));
        } else {
          setInputErrors((prev) => ({ ...prev, confirmPassword: "" }));
        }
      }
    },
    [authForm]
  );

  const handleProfileFormChange = useCallback(
    (field) => (e) => {
      setProfileForm((prev) => ({ ...prev, [field]: e.target.value }));
    },
    []
  );

  const handleAvatarChange = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Kích thước file không được vượt quá 5MB");
        return;
      }

      const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
      if (!allowedTypes.includes(file.type)) {
        toast.error("Chỉ cho phép upload file JPG, PNG, GIF");
        return;
      }

      setAvatarFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setPreviewAvatar(e.target.result);
      reader.readAsDataURL(file);
    }
  }, []);

  const removeAvatarPreview = useCallback(() => {
    setAvatarFile(null);
    setPreviewAvatar(null);
  }, []);

  const toggleShowPassword = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const toggleAuthMode = useCallback(() => {
    setAuthMode((prev) => (prev === "login" ? "register" : "login"));
  }, []);

  const toggleEditing = useCallback(() => {
    if (isChangingPassword) {
      toast.warning("Vui lòng hoàn thành hoặc hủy việc đổi mật khẩu trước");
      return;
    }

    setIsEditing((prev) => {
      const newIsEditing = !prev;

      if (!newIsEditing && prev) {
        setProfileForm({
          name: user?.name || "",
          phone: user?.phone || "",
          email: user?.email || "",
        });
        setAvatarFile(null);
        setPreviewAvatar(null);
      }

      return newIsEditing;
    });
  }, [user, isChangingPassword]);

  const handleToggleChangePassword = useCallback(() => {
    if (isEditing) {
      toast.warning(
        "Vui lòng hoàn thành hoặc hủy việc chỉnh sửa thông tin trước"
      );
      return;
    }

    setIsChangingPassword((prev) => !prev);
  }, [isEditing]);

  const handleAuthSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      try {
        if (authMode === "login") {
          await login({ email: authForm.email, password: authForm.password });
        } else {
          if (authForm.password !== authForm.confirmPassword) {
            throw new Error("Mật khẩu xác nhận không khớp");
          }
          await register({
            email: authForm.email,
            password: authForm.password,
            name: authForm.name,
            phone: authForm.phone,
          });

          setIsOpen(false);
        }

        setAuthForm({
          email: "",
          password: "",
          name: "",
          phone: "",
          confirmPassword: "",
        });
      } catch (error) {
        console.error("Auth error:", error);
      }
    },
    [authMode, authForm, login, register, setIsOpen]
  );

  const handleProfileUpdate = useCallback(
    async (e) => {
      e.preventDefault();

      const trimmedName = profileForm.name.trim();
      const trimmedPhone = profileForm.phone.trim();

      if (!trimmedName) {
        toast.error("Vui lòng nhập họ và tên");
        return;
      }

      if (!trimmedPhone) {
        toast.error("Vui lòng nhập số điện thoại");
        return;
      }

      const phoneRegex = /^[0-9]{10,11}$/;
      if (!phoneRegex.test(trimmedPhone)) {
        toast.error("Số điện thoại không hợp lệ (10-11 chữ số)");
        return;
      }

      try {
        const formData = new FormData();
        formData.append("name", trimmedName);
        formData.append("phone", trimmedPhone);

        if (avatarFile) {
          formData.append("image", avatarFile);
        }

        await updateCustomerMutation.mutateAsync({
          id: user._id,
          data: formData,
        });

        await refetchUser();
        queryClient.invalidateQueries(["customer", user._id]);
        queryClient.invalidateQueries(["currentCustomer"]);

        setIsEditing(false);
        setAvatarFile(null);
        setPreviewAvatar(null);
        toast.success("Cập nhật thông tin thành công!");
      } catch (error) {
        console.error("Profile update error:", error);
        toast.error(error.message || "Có lỗi xảy ra khi cập nhật thông tin");
      }
    },
    [
      profileForm,
      avatarFile,
      updateCustomerMutation,
      user?._id,
      refetchUser,
      queryClient,
    ]
  );

  const [cancelBookingDialog, setCancelBookingDialog] = useState({
    isOpen: false,
    bookingId: null,
    bookingInfo: null,
  });

  const handleOpenCancelDialog = useCallback((booking) => {
    setCancelBookingDialog({
      isOpen: true,
      bookingId: booking._id,
      bookingInfo: booking,
    });
  }, []);

  const handleCloseCancelDialog = useCallback(() => {
    setCancelBookingDialog({
      isOpen: false,
      bookingId: null,
      bookingInfo: null,
    });
  }, []);

  const updateBookingStatusMutation = useUpdateBookingStatus();

  const [recentlyCancelledBookings, setRecentlyCancelledBookings] = useState(
    []
  );

  const handleCancelBooking = useCallback(() => {
    if (cancelBookingDialog.bookingId) {
      updateBookingStatusMutation.mutate(
        {
          id: cancelBookingDialog.bookingId,
          status: "cancelled",
        },
        {
          onSuccess: () => {
            toast.success("Đã hủy đặt sân thành công");

            refetchUser();
            queryClient.invalidateQueries(["customer", user._id]);
            queryClient.invalidateQueries(["bookingsCanComment"]);
            queryClient.invalidateQueries(["myComments"]);

            handleCloseCancelDialog();

            const cancelledTabElement = document.querySelector(
              '[value="cancelled"]'
            );
            if (cancelledTabElement) {
              cancelledTabElement.click();
            }
          },
        }
      );
    }
  }, [
    cancelBookingDialog.bookingId,
    updateBookingStatusMutation,
    handleCloseCancelDialog,
    refetchUser,
    queryClient,
    user,
  ]);

  const handleOpenReviewDialog = useCallback((booking) => {
    setReviewDialog({
      isOpen: true,
      booking,
    });
    setReviewForm({
      rating: 5,
      content: "",
    });
    setUploadedReviewImages([]);
  }, []);

  const handleOpenViewReviewDialog = useCallback(
    (booking) => {
      const comment = commentsByBookingId[booking._id];
      if (comment) {
        setViewReviewDialog({
          isOpen: true,
          comment,
        });
      }
    },
    [commentsByBookingId]
  );

  const handleCloseReviewDialog = useCallback(() => {
    setReviewDialog({
      isOpen: false,
      booking: null,
    });
  }, []);

  const handleCloseViewReviewDialog = useCallback(() => {
    setViewReviewDialog({
      isOpen: false,
      comment: null,
    });
  }, []);

  const handleSubmitReview = useCallback(
    async (e) => {
      e.preventDefault();

      if (!reviewDialog.booking) return;
      if (!reviewForm.content.trim()) {
        toast.error("Vui lòng nhập nội dung đánh giá");
        return;
      }

      try {
        setIsSubmittingReview(true);

        const reviewData = {
          bookingId: reviewDialog.booking._id,
          content: reviewForm.content.trim(),
          rating: reviewForm.rating,
          images: uploadedReviewImages,
        };

        await createCommentMutation.mutateAsync(reviewData);

        await updateBookingStatusMutation.mutateAsync({
          id: reviewDialog.booking._id,
          status: "commented",
        });

        if (user && user._id) {
          const currentData = queryClient.getQueryData(["customer", user._id]);

          if (currentData) {
            const updatedData = {
              ...currentData,
              bookings: currentData.bookings?.map((booking) =>
                booking._id === reviewDialog.booking._id
                  ? { ...booking, status: "commented" }
                  : booking
              ),
            };

            queryClient.setQueryData(["customer", user._id], updatedData);
          }
        }

        toast.success("Đánh giá thành công!");
        handleCloseReviewDialog();

        refetchUser();
        queryClient.invalidateQueries(["bookingsCanComment"]);
        queryClient.invalidateQueries(["myComments"]);
        queryClient.invalidateQueries(["customer", user?._id]);
      } catch (error) {
        console.error("Submit review error:", error);
        toast.error(error.message || "Có lỗi xảy ra khi gửi đánh giá");
      } finally {
        setIsSubmittingReview(false);
      }
    },
    [
      reviewDialog.booking,
      reviewForm,
      uploadedReviewImages,
      createCommentMutation,
      updateBookingStatusMutation,
      handleCloseReviewDialog,
      queryClient,
      user,
      refetchUser,
    ]
  );

  const AuthDialogContent = useMemo(
    () => (
      <DialogContent
        className="sm:max-w-md rounded-2xl"
        style={{ borderRadius: "16px" }}
      >
        <DialogHeader>
          <DialogTitle>
            {authMode === "login" ? "Đăng nhập" : "Đăng ký"}
          </DialogTitle>
          <DialogDescription>
            {authMode === "login"
              ? "Đăng nhập để quản lý booking và thông tin cá nhân"
              : "Tạo tài khoản mới để bắt đầu đặt sân"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {authMode === "register" && (
            <div className="space-y-2">
              <Label htmlFor="name">Họ và tên *</Label>
              <Input
                id="name"
                value={authForm.name}
                onChange={handleAuthFormChange("name")}
                placeholder="Nguyễn Văn A"
                required
              />
            </div>
          )}

          {authMode === "register" && (
            <div className="space-y-2">
              <Label htmlFor="phone">Số điện thoại *</Label>
              <Input
                id="phone"
                value={authForm.phone}
                onChange={handleAuthFormChange("phone")}
                placeholder="0123456789"
                required
                className={inputErrors.phone ? "border-red-500" : ""}
              />
              {inputErrors.phone && (
                <p className="text-sm text-red-500 mt-1">{inputErrors.phone}</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={authForm.email}
              onChange={handleAuthFormChange("email")}
              placeholder="example@gmail.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu *</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={authForm.password}
                onChange={handleAuthFormChange("password")}
                placeholder="••••••••"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={toggleShowPassword}
              >
                {showPassword ? (
                  <IconEyeOff size={16} />
                ) : (
                  <IconEye size={16} />
                )}
              </Button>
            </div>
          </div>

          {authMode === "register" && (
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Xác nhận mật khẩu *</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={authForm.confirmPassword}
                onChange={handleAuthFormChange("confirmPassword")}
                placeholder="••••••••"
                required
                className={inputErrors.confirmPassword ? "border-red-500" : ""}
              />
              {inputErrors.confirmPassword && (
                <p className="text-sm text-red-500 mt-1">
                  {inputErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={
              isLoginPending ||
              isRegisterPending ||
              (authMode === "register" &&
                (inputErrors.confirmPassword || inputErrors.phone))
            }
          >
            {isLoginPending || isRegisterPending
              ? "Đang xử lý..."
              : authMode === "login"
              ? "Đăng nhập"
              : "Đăng ký"}
          </Button>

          <div className="text-center">
            <Button type="button" variant="link" onClick={toggleAuthMode}>
              {authMode === "login"
                ? "Chưa có tài khoản? Đăng ký"
                : "Đã có tài khoản? Đăng nhập"}
            </Button>
          </div>
          {authMode === "login" && (
            <div className="text-center mt-2">
              <Button
                type="button"
                variant="link"
                onClick={() => {
                  setIsOpen(false);
                  navigate("/forgot-password");
                }}
              >
                Quên mật khẩu?
              </Button>
            </div>
          )}
        </form>
      </DialogContent>
    ),
    [
      authMode,
      authForm,
      showPassword,
      handleAuthSubmit,
      handleAuthFormChange,
      toggleShowPassword,
      toggleAuthMode,
      isLoginPending,
      isRegisterPending,
      navigate,
      inputErrors,
    ]
  );

  const ReviewDialogContent = useMemo(
    () => (
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Đánh giá sân</DialogTitle>
          <DialogDescription>
            Chia sẻ trải nghiệm của bạn về sân này
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmitReview}
          className="space-y-4 overflow-y-auto max-h-[calc(90vh-180px)] pr-1 p-1"
        >
          {reviewDialog.booking && (
            <div className="bg-gray-50 p-3 rounded-lg mb-4">
              <div className="font-medium">
                {reviewDialog.booking.courtId?.sportCenterId?.name}
              </div>
              <div className="text-gray-500 mt-1 text-sm">
                {reviewDialog.booking.courtId?.name} |{" "}
                {formatDate(reviewDialog.booking.bookingDate)} |{" "}
                {formatTimeRange(
                  reviewDialog.booking.startTime,
                  reviewDialog.booking.endTime
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="rating" className="block mb-1">
              Đánh giá
            </Label>
            <div className="flex items-center">
              <StarRating
                rating={reviewForm.rating}
                setRating={(val) =>
                  setReviewForm((prev) => ({ ...prev, rating: val }))
                }
              />
              <span className="ml-2 text-gray-500">{reviewForm.rating}/5</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="content" className="block mb-1">
              Nội dung đánh giá *
            </Label>
            <Textarea
              id="content"
              value={reviewForm.content}
              onChange={(e) =>
                setReviewForm((prev) => ({
                  ...prev,
                  content: e.target.value,
                }))
              }
              placeholder="Chia sẻ trải nghiệm của bạn về sân này..."
              rows={4}
              required
            />
          </div>

          <div className="space-y-2">
            <Label className="block mb-1">Hình ảnh (tối đa 5 ảnh)</Label>
            <FileUploadDropzone
              onFilesChange={setUploadedReviewImages}
              maxFiles={5}
              accept="image/*"
            />
            <p className="text-xs text-gray-500">
              Định dạng hỗ trợ: JPEG, PNG, GIF (tối đa 5MB/ảnh)
            </p>
          </div>
        </form>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleCloseReviewDialog}
            disabled={isSubmittingReview}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            onClick={handleSubmitReview}
            disabled={isSubmittingReview}
          >
            {isSubmittingReview ? (
              <>
                <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang gửi...
              </>
            ) : (
              "Gửi đánh giá"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    ),
    [
      reviewDialog.booking,
      reviewForm,
      uploadedReviewImages,
      isSubmittingReview,
      handleCloseReviewDialog,
      handleSubmitReview,
      formatDate,
      formatTimeRange,
    ]
  );

  const ViewReviewDialogContent = useMemo(
    () => (
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Đánh giá của bạn</DialogTitle>
          <DialogDescription>Đánh giá bạn đã gửi cho sân này</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto max-h-[calc(90vh-180px)] pr-1">
          {viewReviewDialog.comment && (
            <>
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="font-medium">
                  {
                    viewReviewDialog.comment.bookingId?.courtId?.sportCenterId
                      ?.name
                  }
                </div>
                <div className="text-gray-500 mt-1 text-sm">
                  {viewReviewDialog.comment.bookingId?.courtId?.name} |{" "}
                  {formatDate(viewReviewDialog.comment.bookingId?.bookingDate)}{" "}
                  |{" "}
                  {formatTimeRange(
                    viewReviewDialog.comment.bookingId?.startTime,
                    viewReviewDialog.comment.bookingId?.endTime
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="block mb-1 text-gray-500">
                  Đánh giá của bạn
                </Label>
                <div className="flex items-center">
                  <StarRating
                    rating={viewReviewDialog.comment.rating}
                    readOnly={true}
                  />
                  <span className="ml-2 text-gray-500">
                    {viewReviewDialog.comment.rating}/5
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="block mb-1 text-gray-500">Nội dung</Label>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p>{viewReviewDialog.comment.content}</p>
                </div>
              </div>

              {viewReviewDialog.comment.commentImages &&
                viewReviewDialog.comment.commentImages.length > 0 && (
                  <div className="space-y-2">
                    <Label className="block mb-1 text-gray-500">Hình ảnh</Label>
                    <div className="flex flex-wrap gap-2">
                      {viewReviewDialog.comment.commentImages.map(
                        (img, index) => (
                          <div key={index} className="relative">
                            <img
                              src={img}
                              alt={`Review image ${index + 1}`}
                              className="w-24 h-24 object-cover rounded-md"
                            />
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

              <div className="text-xs text-gray-500">
                Đã đánh giá vào:{" "}
                {new Date(viewReviewDialog.comment.createdAt).toLocaleString(
                  "vi-VN"
                )}
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button onClick={handleCloseViewReviewDialog}>Đóng</Button>
        </DialogFooter>
      </DialogContent>
    ),
    [
      viewReviewDialog.comment,
      handleCloseViewReviewDialog,
      formatDate,
      formatTimeRange,
    ]
  );

  const togglePasswordVisibility = useCallback((field) => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  }, []);

  const handlePasswordInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  const resetPasswordForm = useCallback(() => {
    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setShowPasswords({
      current: false,
      new: false,
      confirm: false,
    });
  }, []);

  const handleCancelChangePassword = useCallback(() => {
    setIsChangingPassword(false);
    resetPasswordForm();
  }, [resetPasswordForm]);

  const handleChangePassword = useCallback(
    async (e) => {
      e.preventDefault();

      if (!passwordForm.currentPassword) {
        toast.error("Vui lòng nhập mật khẩu hiện tại");
        return;
      }

      if (!passwordForm.newPassword) {
        toast.error("Vui lòng nhập mật khẩu mới");
        return;
      }

      if (passwordForm.newPassword.length < 6) {
        toast.error("Mật khẩu mới phải có ít nhất 6 ký tự");
        return;
      }

      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        toast.error("Mật khẩu xác nhận không khớp");
        return;
      }

      try {
        await changePasswordMutation.mutateAsync({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        });

        toast.success("Đổi mật khẩu thành công!");
        setIsChangingPassword(false);
        resetPasswordForm();
      } catch (error) {
        console.error("Change password error:", error);
      }
    },
    [passwordForm, resetPasswordForm, changePasswordMutation]
  );

  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const handleLogoutClick = useCallback(() => {
    setLogoutDialogOpen(true);
  }, []);

  const handleLogoutConfirm = useCallback(async () => {
    try {
      await logout();
      setIsOpen(false);
      setLogoutDialogOpen(false);
    } catch (error) {
      console.error("Logout error:", error);
    }
  }, [logout]);

  const ProfileSheetContent = useMemo(
    () => (
      <SheetContent className="space-y-0 custom-account-sheet w-full sm:w-[480px] md:w-[520px] lg:w-[580px] xl:w-[640px] max-w-none overflow-y-auto">
        <SheetHeader className="sticky top-0 bg-white/95 backdrop-blur-sm pb-4 ">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="relative overflow-visible">
                <Avatar className="h-12 w-12">
                  <AvatarImage
                    src={previewAvatar || user?.avatarImage}
                    alt={user?.name}
                  />
                  <AvatarFallback>
                    <IconUser className="h-6 w-6" stroke={1} />
                  </AvatarFallback>
                </Avatar>
                {isEditing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full">
                    <label htmlFor="avatar-upload" className="cursor-pointer">
                      <IconCamera size={16} className="text-white" />
                    </label>
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </div>
                )}
              </div>
              {isEditing && previewAvatar && (
                <Button
                  size="sm"
                  className="absolute -bottom-2 -right-5 w-6 h-6 rounded-full p-0 bg-black hover:bg-gray-700 text-white z-10"
                  onClick={removeAvatarPreview}
                >
                  <IconX size={12} />
                </Button>
              )}
            </div>
            <div>
              <SheetTitle className="text-xl font-semibold text-left">
                {user?.name || "Tài khoản"}
              </SheetTitle>
              <SheetDescription className="text-left text-sm">
                {user?.email}
              </SheetDescription>
              <div className="flex flex-col gap-1 mt-1">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      user?.trustPoint < 85 ? "destructive" : "secondary"
                    }
                    className={`text-xs ${
                      user?.trustPoint < 85 ? "animate-pulse" : ""
                    }`}
                  >
                    Điểm uy tín: {user?.trustPoint || 0}
                  </Badge>
                  <Badge
                    variant={
                      user?.status === "active" ? "default" : "destructive"
                    }
                    className="text-xs"
                  >
                    {user?.status === "active"
                      ? "Hoạt động"
                      : "Không hoạt động"}
                  </Badge>
                </div>

                {user?.trustPoint < 85 && (
                  <div className="text-xs text-red-500 font-medium px-1">
                    Điểm tin cậy dưới 85 do nhiều lần vắng mặt. Hãy giữ uy tín
                    để tránh bị tài khoản bị khóa.
                  </div>
                )}
              </div>
            </div>
          </div>
        </SheetHeader>

        <div className="py-0 px-3">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 mb-2">
              <TabsTrigger value="profile" className="text-sm">
                <IconUser className="w-4 h-4 mr-2" stroke={1} />
                Thông tin
              </TabsTrigger>
              <TabsTrigger value="bookings" className="text-sm">
                <IconCalendar className="w-4 h-4 mr-2" />
                Lịch sử
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6">
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center justify-between">
                    Thông tin cá nhân
                    <div className="flex gap-2">
                      {/* Thêm button đổi mật khẩu */}
                      <Button
                        variant={isChangingPassword ? "default" : "ghost"}
                        size="sm"
                        onClick={handleToggleChangePassword}
                        disabled={isEditing}
                        className={`${
                          isEditing ? "cursor-not-allowed opacity-50" : ""
                        } ${
                          isChangingPassword
                            ? "bg-black text-white hover:bg-gray-800"
                            : ""
                        }`}
                        title={
                          isEditing
                            ? "Hoàn thành chỉnh sửa thông tin trước"
                            : isChangingPassword
                            ? "Đóng đổi mật khẩu"
                            : "Đổi mật khẩu"
                        }
                      >
                        <IconLock className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={isEditing ? "default" : "ghost"}
                        size="sm"
                        onClick={toggleEditing}
                        disabled={isChangingPassword}
                        className={`${
                          isChangingPassword
                            ? "cursor-not-allowed opacity-50"
                            : ""
                        } ${
                          isEditing
                            ? "bg-black text-white hover:bg-gray-800"
                            : ""
                        }`}
                        title={
                          isChangingPassword
                            ? "Hoàn thành đổi mật khẩu trước"
                            : isEditing
                            ? "Hủy chỉnh sửa"
                            : "Chỉnh sửa thông tin"
                        }
                      >
                        <IconEdit className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isChangingPassword ? (
                    <div className="space-y-4">
                      <h3 className="font-medium text-base flex items-center gap-2">
                        <IconLock className="w-4 h-4" />
                        Đổi mật khẩu
                      </h3>

                      <form
                        onSubmit={handleChangePassword}
                        className="space-y-3"
                      >
                        <div className="space-y-2">
                          <Label htmlFor="currentPassword" className="text-sm">
                            Mật khẩu hiện tại *
                          </Label>
                          <div className="relative">
                            <Input
                              id="currentPassword"
                              name="currentPassword"
                              type={showPasswords.current ? "text" : "password"}
                              value={passwordForm.currentPassword}
                              onChange={handlePasswordInputChange}
                              placeholder="Nhập mật khẩu hiện tại"
                              required
                              className="text-sm"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3"
                              onClick={() =>
                                togglePasswordVisibility("current")
                              }
                            >
                              {showPasswords.current ? (
                                <IconEyeOff size={16} />
                              ) : (
                                <IconEye size={16} />
                              )}
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="newPassword" className="text-sm">
                            Mật khẩu mới *
                          </Label>
                          <div className="relative">
                            <Input
                              id="newPassword"
                              name="newPassword"
                              type={showPasswords.new ? "text" : "password"}
                              value={passwordForm.newPassword}
                              onChange={handlePasswordInputChange}
                              placeholder="Nhập mật khẩu mới"
                              required
                              className="text-sm"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3"
                              onClick={() => togglePasswordVisibility("new")}
                            >
                              {showPasswords.new ? (
                                <IconEyeOff size={16} />
                              ) : (
                                <IconEye size={16} />
                              )}
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="confirmPassword" className="text-sm">
                            Xác nhận mật khẩu mới *
                          </Label>
                          <div className="relative">
                            <Input
                              id="confirmPassword"
                              name="confirmPassword"
                              type={showPasswords.confirm ? "text" : "password"}
                              value={passwordForm.confirmPassword}
                              onChange={handlePasswordInputChange}
                              placeholder="Nhập lại mật khẩu mới"
                              required
                              className="text-sm"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3"
                              onClick={() =>
                                togglePasswordVisibility("confirm")
                              }
                            >
                              {showPasswords.confirm ? (
                                <IconEyeOff size={16} />
                              ) : (
                                <IconEye size={16} />
                              )}
                            </Button>
                          </div>
                          {passwordForm.confirmPassword &&
                            passwordForm.newPassword !==
                              passwordForm.confirmPassword && (
                              <p className="text-sm text-red-600">
                                Mật khẩu xác nhận không khớp
                              </p>
                            )}
                        </div>

                        <div className="flex gap-2 pt-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleCancelChangePassword}
                            className="flex-1 text-xs h-8"
                          >
                            Hủy
                          </Button>
                          <Button
                            type="submit"
                            disabled={
                              !passwordForm.currentPassword ||
                              !passwordForm.newPassword ||
                              !passwordForm.confirmPassword ||
                              passwordForm.newPassword !==
                                passwordForm.confirmPassword ||
                              passwordForm.newPassword.length < 6
                            }
                            className="flex-1 text-xs h-8"
                          >
                            {changePasswordMutation.isPending ? (
                              <>
                                <IconLoader2 className="w-3 h-3 mr-1 animate-spin" />
                                Đang xử lý...
                              </>
                            ) : (
                              <>
                                <IconCheck className="w-4 h-4 mr-1" />
                                Đổi mật khẩu
                              </>
                            )}
                          </Button>
                        </div>
                      </form>

                      {/* Thêm nút đăng xuất ở cuối form đổi mật khẩu */}
                      <div className="pt-4 border-t mt-4">
                        <Button
                          variant="outline"
                          className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={handleLogoutClick}
                        >
                          <IconLogout className="h-4 w-4 mr-2" />
                          Đăng xuất
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <form
                        onSubmit={handleProfileUpdate}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="profileName">Họ và tên *</Label>
                            <Input
                              id="profileName"
                              value={profileForm.name}
                              onChange={handleProfileFormChange("name")}
                              disabled={!isEditing}
                              className={!isEditing ? "bg-gray-50" : ""}
                              required={isEditing}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="profilePhone">
                              Số điện thoại *
                            </Label>
                            <Input
                              id="profilePhone"
                              value={profileForm.phone}
                              onChange={handleProfileFormChange("phone")}
                              disabled={!isEditing}
                              className={!isEditing ? "bg-gray-50" : ""}
                              placeholder="0123456789"
                              required={isEditing}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="profileEmail">Email</Label>
                            <Input
                              id="profileEmail"
                              type="email"
                              value={profileForm.email}
                              disabled={true}
                              className="bg-gray-50"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Ngày tham gia</Label>
                            <Input
                              value={
                                user?.createdAt
                                  ? new Date(user.createdAt).toLocaleDateString(
                                      "vi-VN"
                                    )
                                  : ""
                              }
                              disabled
                              className="bg-gray-50"
                            />
                          </div>
                        </div>

                        {isEditing && (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              className="flex-1"
                              onClick={toggleEditing}
                              disabled={updateCustomerMutation.isPending}
                            >
                              Hủy
                            </Button>
                            <Button
                              type="submit"
                              className="flex-1"
                              disabled={updateCustomerMutation.isPending}
                            >
                              {updateCustomerMutation.isPending ? (
                                <>
                                  <IconLoader2 className="w-3 h-3 mr-1 animate-spin" />
                                  Đang lưu...
                                </>
                              ) : (
                                "Lưu thay đổi"
                              )}
                            </Button>
                          </div>
                        )}
                      </form>
                      <div className="pt-4 border-t">
                        <Button
                          variant="outline"
                          className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={handleLogoutClick}
                        >
                          <IconLogout className="h-4 w-4 mr-2" />
                          Đăng xuất
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="bookings" className="space-y-4">
              <Tabs defaultValue="all" className="w-full">
                <TabsList className="grid grid-cols-7 mb-4 h-auto p-1 sticky top-0 z-10 bg-white">
                  <TabsTrigger value="all" className="text-xs py-1.5">
                    Tất cả
                  </TabsTrigger>
                  <TabsTrigger value="pending" className="text-xs py-1.5">
                    Chờ xác nhận
                  </TabsTrigger>
                  <TabsTrigger value="confirmed" className="text-xs py-1.5">
                    Đã xác nhận
                  </TabsTrigger>
                  <TabsTrigger value="completed" className="text-xs py-1.5">
                    Hoàn thành
                  </TabsTrigger>
                  <TabsTrigger value="commented" className="text-xs py-1.5">
                    Đã đánh giá
                  </TabsTrigger>
                  <TabsTrigger value="cancelled" className="text-xs py-1.5">
                    Đã hủy
                  </TabsTrigger>
                  <TabsTrigger value="no-show" className="text-xs py-1.5">
                    Không đến
                  </TabsTrigger>
                </TabsList>

                {[
                  "all",
                  "pending",
                  "confirmed",
                  "completed",
                  "commented",
                  "cancelled",
                  "no-show",
                ].map((statusTab) => (
                  <TabsContent
                    key={statusTab}
                    value={statusTab}
                    className="mt-0"
                  >
                    <div className="max-h-[calc(100vh-280px)] overflow-y-auto pr-1 space-y-4">
                      {user &&
                        (!user.bookings || user.bookings.length === 0) && (
                          <div className="text-center py-6 bg-gray-50 rounded-lg">
                            <p className="text-gray-500">
                              Bạn chưa có lịch sử đặt sân nào
                            </p>
                          </div>
                        )}

                      {user &&
                        user.bookings &&
                        user.bookings.length > 0 &&
                        (() => {
                          let filteredBookings = [...user.bookings];
                          if (statusTab !== "all") {
                            filteredBookings = filteredBookings.filter(
                              (booking) => booking.status === statusTab
                            );
                          }

                          if (filteredBookings.length === 0) {
                            return (
                              <div className="text-center py-6 bg-gray-50 rounded-lg">
                                <p className="text-gray-500">
                                  Không có đặt sân nào ở trạng thái này
                                </p>
                              </div>
                            );
                          }

                          const sortedBookings = filteredBookings.sort(
                            (a, b) => {
                              return (
                                new Date(b.createdAt) - new Date(a.createdAt)
                              );
                            }
                          );

                          return sortedBookings
                            .map((booking, index) => {
                              if (
                                !booking.courtId ||
                                !booking.courtId.sportCenterId
                              ) {
                                console.error(
                                  "Booking missing required data:",
                                  booking
                                );
                                return null;
                              }

                              const isCommented = commentedBookings.includes(
                                booking._id
                              );

                              return (
                                <Card
                                  key={booking._id || index}
                                  className="border shadow-sm"
                                >
                                  <CardContent className="p-3">
                                    <div className="flex items-start space-x-3">
                                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-blue-50 flex items-center justify-center shrink-0">
                                        {booking.courtId.sportCenterId
                                          .avatarImage ? (
                                          <img
                                            src={
                                              booking.courtId.sportCenterId
                                                .avatarImage
                                            }
                                            alt={
                                              booking.courtId.sportCenterId.name
                                            }
                                            className="w-full h-full object-cover"
                                          />
                                        ) : booking.courtId.courtTypeId
                                            ?.imageIcon ? (
                                          <img
                                            src={
                                              booking.courtId.courtTypeId
                                                .imageIcon
                                            }
                                            alt={
                                              booking.courtId.courtTypeId
                                                .name || "Sport type"
                                            }
                                            className="h-7 w-7"
                                          />
                                        ) : (
                                          <IconCalendar className="h-7 w-7 text-blue-500" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0 space-y-1.5">
                                        <div className="flex items-center justify-between">
                                          <h4 className="font-semibold truncate pr-2">
                                            {booking.courtId.sportCenterId.name}
                                          </h4>
                                          {getStatusBadge(booking.status)}
                                        </div>

                                        <div className="text-sm text-gray-600">
                                          <div className="flex items-center">
                                            <IconMapPin className="h-3.5 w-3.5 mr-1 shrink-0" />
                                            <span className="truncate">
                                              {booking.courtId.name} -{" "}
                                              {booking.courtId.sportCenterId
                                                .address
                                                ? getFullAddress(
                                                    booking.courtId
                                                      .sportCenterId.address
                                                  )
                                                    .split(", ")
                                                    .slice(0, 2)
                                                    .join(", ")
                                                : "Không có địa chỉ"}
                                            </span>
                                          </div>

                                          <div className="flex items-center justify-between mt-1.5">
                                            <div className="flex items-center space-x-3">
                                              <div className="flex items-center">
                                                <IconCalendar className="h-3.5 w-3.5 mr-1 shrink-0" />
                                                <span className="whitespace-nowrap">
                                                  {formatDate(
                                                    booking.bookingDate
                                                  )}
                                                </span>
                                              </div>
                                              <div className="flex items-center">
                                                <IconClock className="h-3.5 w-3.5 mr-1 shrink-0" />
                                                <span className="whitespace-nowrap">
                                                  {formatTimeRange(
                                                    booking.startTime,
                                                    booking.endTime
                                                  )}
                                                </span>
                                              </div>
                                            </div>
                                            <span className="font-medium text-sm ml-2 whitespace-nowrap">
                                              {formatPrice(booking.price)}
                                            </span>
                                          </div>
                                        </div>

                                        <div className="flex justify-end gap-2">
                                          {booking.status === "pending" && (
                                            <Button
                                              size="sm"
                                              className="text-white hover:bg-gray-900 bg-black text-xs py-1 h-7"
                                              onClick={() =>
                                                handleOpenCancelDialog(booking)
                                              }
                                            >
                                              Hủy
                                            </Button>
                                          )}

                                          {(booking.status === "completed" ||
                                            booking.status === "commented") && (
                                            <>
                                              {booking.status === "commented" ||
                                              isCommented ? (
                                                <Button
                                                  size="sm"
                                                  variant="outline"
                                                  className="text-xs py-1 h-7 flex items-center gap-1"
                                                  onClick={() =>
                                                    handleOpenViewReviewDialog(
                                                      booking
                                                    )
                                                  }
                                                >
                                                  <IconMessage size={14} />
                                                  Xem đánh giá
                                                </Button>
                                              ) : (
                                                <Button
                                                  size="sm"
                                                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs py-1 h-7 flex items-center gap-1"
                                                  onClick={() =>
                                                    handleOpenReviewDialog(
                                                      booking
                                                    )
                                                  }
                                                >
                                                  <IconStarFilled size={14} />
                                                  Đánh giá
                                                </Button>
                                              )}
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              );
                            })
                            .filter(Boolean);
                        })()}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    ),
    [
      activeTab,
      user,
      isEditing,
      profileForm,
      avatarFile,
      previewAvatar,
      handleProfileUpdate,
      handleProfileFormChange,
      handleAvatarChange,
      removeAvatarPreview,
      toggleEditing,
      handleLogoutClick,
      formatDate,
      getStatusBadge,
      formatTimeRange,
      getFullAddress,
      formatPrice,
      updateCustomerMutation.isPending,
      handleOpenCancelDialog,
      handleOpenReviewDialog,
      handleOpenViewReviewDialog,
      commentedBookings,
      handleToggleChangePassword,
    ]
  );

  const CancelDialog = useMemo(
    () => (
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Xác nhận hủy đặt sân</DialogTitle>
          <DialogDescription>
            Bạn có chắc chắn muốn hủy đặt sân này không? Hành động này không thể
            hoàn tác.
          </DialogDescription>
        </DialogHeader>

        {cancelBookingDialog.bookingInfo && (
          <div className="bg-gray-50 p-3 rounded-md text-sm">
            <div className="font-medium">
              {cancelBookingDialog.bookingInfo.courtId?.sportCenterId?.name}
            </div>
            <div className="text-gray-500 mt-1">
              {cancelBookingDialog.bookingInfo.courtId?.name} |{" "}
              {formatDate(cancelBookingDialog.bookingInfo.bookingDate)} |{" "}
              {formatTimeRange(
                cancelBookingDialog.bookingInfo.startTime,
                cancelBookingDialog.bookingInfo.endTime
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 mt-2">
          <Button
            variant="outline"
            onClick={handleCloseCancelDialog}
            disabled={updateBookingStatusMutation.isPending}
          >
            Hủy bỏ
          </Button>
          <Button
            variant="default"
            onClick={handleCancelBooking}
            disabled={updateBookingStatusMutation.isPending}
          >
            {updateBookingStatusMutation.isPending
              ? "Đang xử lý..."
              : "Xác nhận hủy"}
          </Button>
        </div>
      </DialogContent>
    ),
    [
      cancelBookingDialog.bookingInfo,
      handleCloseCancelDialog,
      handleCancelBooking,
      formatDate,
      formatTimeRange,
      updateBookingStatusMutation.isPending,
    ]
  );

  useEffect(() => {
    if (isOpen && user?._id) {
      refetchUser();
      queryClient.invalidateQueries(["customer", user._id]);
      queryClient.invalidateQueries(["bookingsCanComment"]);
      queryClient.invalidateQueries(["myComments"]);
    }
  }, [isOpen, user?._id, refetchUser, queryClient]);

  const handleSheetOpenChange = useCallback((open) => {
    setIsOpen(open);
  }, []);

  const handleTriggerClick = useCallback(() => {
    if (!isAuthenticated) {
      setAuthMode("login");
    }
  }, [isAuthenticated]);

  return (
    <>
      <Sheet open={isOpen} onOpenChange={handleSheetOpenChange}>
        <SheetTrigger asChild>
          <button
            className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition shadow-xl"
            onClick={handleTriggerClick}
          >
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={previewAvatar || user?.avatarImage}
                alt={user?.name}
              />
              <AvatarFallback>
                <IconUser className="h-6 w-6" stroke={1} />
              </AvatarFallback>
            </Avatar>
          </button>
        </SheetTrigger>
        {isAuthenticated ? ProfileSheetContent : null}
      </Sheet>

      {!isAuthenticated && isOpen && (
        <Dialog open={true} onOpenChange={(open) => !open && setIsOpen(false)}>
          {AuthDialogContent}
        </Dialog>
      )}

      <Dialog
        open={reviewDialog.isOpen}
        onOpenChange={(open) => !open && handleCloseReviewDialog()}
      >
        {ReviewDialogContent}
      </Dialog>

      <Dialog
        open={viewReviewDialog.isOpen}
        onOpenChange={(open) => !open && handleCloseViewReviewDialog()}
      >
        {ViewReviewDialogContent}
      </Dialog>

      <Dialog
        open={cancelBookingDialog.isOpen}
        onOpenChange={(open) => !open && handleCloseCancelDialog()}
      >
        {CancelDialog}
      </Dialog>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận đăng xuất</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn đăng xuất? Bạn sẽ cần đăng nhập lại để tiếp
              tục sử dụng dịch vụ.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogoutConfirm}
              disabled={isLoginPending}
              className="bg-black"
            >
              {isLoginPending ? <>Đang đăng xuất...</> : "Đăng xuất"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AccountTab;
