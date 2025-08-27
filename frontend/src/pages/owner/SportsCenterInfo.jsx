import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  IconEdit,
  IconLoader2,
  IconMapPin,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconCreditCard,
  IconCheck,
  IconX,
  IconBuilding,
  IconInfoCircle,
  IconStar,
  IconClock,
  IconUsers,
  IconPhone,
  IconMail,
  IconMapPinFilled,
} from "@tabler/icons-react";
import Loading from "@/components/Loading";
import FileUploadDropzone from "@/components/UiLayout/FileUpLoadDropZone";
import {
  useUpdateSportCenter,
  useCreateSportCenter,
} from "@/hooks/useSportCenter";
import { useSportCenters } from "@/hooks/useSportCenter";
import { AddressCombobox } from "@/components/AddressCombobox";
import { useProvinces, useWards } from "@/hooks/useAddress";

export default function SportsCenterInfo() {
  const [editMode, setEditMode] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [currentSportCenterId, setCurrentSportCenterId] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const {
    data: sportCentersResponse,
    isLoading: isLoadingCenters,
    refetch,
  } = useSportCenters();
  const sportCenter = sportCentersResponse?.data?.[0];

  const updateSportCenterMutation = useUpdateSportCenter();
  const createSportCenterMutation = useCreateSportCenter();

  const [sportsCenterData, setSportsCenterData] = useState({
    name: "",
    address: {
      province: "",
      district: "",
      ward: "",
      street: "",
    },
    latitude: "",
    longitude: "",
    description: "",
    amenities: [],
    avatarImage: "",
    bigImage: "",
    courtImage: [],
    ownerPaymentMethods: [],
  });

  const [formData, setFormData] = useState(sportsCenterData);
  const [paymentFormData, setPaymentFormData] = useState({
    methodType: "",
    accountName: "",
    accountNumber: "",
    bankName: "",
    qrCodeImage: "",
    instruction: "",
    isActive: true,
  });

  const [uploadedFiles, setUploadedFiles] = useState({
    avatar: [],
    bigImage: [],
    courtImages: [],
    paymentQR: [],
  });

  const [currentImages, setCurrentImages] = useState({
    avatarImage: "",
    bigImage: "",
    courtImage: [],
  });

  const [amenityInput, setAmenityInput] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [paymentErrors, setPaymentErrors] = useState({});
  const [addressCodes, setAddressCodes] = useState({
    provinceCode: "",
    wardCode: "",
  });

  const { data: provincesData, isLoading: provincesLoading } = useProvinces();
  const { data: wardsData, isLoading: wardsLoading } = useWards(
    addressCodes.provinceCode
  );

  // Xóa 2 state không còn cần thiết
  // const [selectedProvince, setSelectedProvince] = useState(null);
  // const [selectedWard, setSelectedWard] = useState(null);

  // --- BẮT ĐẦU THAY THẾ ---

  // Effect 1: Khởi tạo dữ liệu form khi có sportCenter
  useEffect(() => {
    if (sportCenter) {
      setCurrentSportCenterId(sportCenter._id);
      setSportsCenterData(sportCenter);
      setFormData(sportCenter);
      setCurrentImages({
        avatarImage: sportCenter.avatarImage || "",
        bigImage: sportCenter.bigImage || "",
        courtImage: sportCenter.courtImage || [],
      });
      // Không set addressCodes ở đây nữa, để các effect sau xử lý
    }
  }, [sportCenter]);

  // Effect 2: Tìm và đặt province code từ province name - Chỉ chạy khi cần thiết
  useEffect(() => {
    if (
      sportCenter?.address?.province &&
      provincesData?.length > 0 &&
      !addressCodes.provinceCode
    ) {
      const provinceName = sportCenter.address.province;
      const matchedProvince = provincesData.find(
        (p) => p.name === provinceName
      );

      if (matchedProvince) {
        setAddressCodes((prev) => ({
          ...prev,
          provinceCode: matchedProvince.code,
        }));
      }
    }
  }, [sportCenter, provincesData]);

  // Effect 3: Tìm và đặt ward code từ ward name - Chỉ chạy khi có province code và wardsData
  useEffect(() => {
    if (
      sportCenter?.address?.ward &&
      wardsData?.length > 0 &&
      addressCodes.provinceCode &&
      !addressCodes.wardCode
    ) {
      const wardName = sportCenter.address.ward;
      const matchedWard = wardsData.find((w) => w.name === wardName);

      if (matchedWard) {
        setAddressCodes((prev) => ({
          ...prev,
          wardCode: matchedWard.code,
        }));
      }
    }
  }, [sportCenter, wardsData, addressCodes.provinceCode]);

  // --- KẾT THÚC THAY THẾ ---
  // Xóa các useEffect cũ dưới đây:
  // - useEffect(() => { if (sportCenter.address) { setAddressCodes(...) } ... });
  // - useEffect(() => { if (provincesData && ...) ... });
  // - useEffect(() => { if (wardsData && ...) ... });
  // - useEffect(() => { // Pre-select province và ward ... });

  const debugAddressData = (message, data) => {
    console.log(message, data);
    localStorage.setItem(
      "debug_address",
      JSON.stringify({
        message,
        data,
        time: new Date().toISOString(),
      })
    );
  };

  // Xóa hoặc comment hai useEffect này
  /*
  useEffect(() => {
    if (
      provincesData &&
      provincesData.length > 0 &&
      addressCodes.provinceCode
    ) {
      const province = provincesData.find(
        (p) => p.code === addressCodes.provinceCode
      );

      if (province) {
        console.log("Found matching province:", province.name);
        setSelectedProvince(province);
      } else {
        debugAddressData("Province not found", {
          provinceCode: addressCodes.provinceCode,
          availableProvinces: provincesData.map((p) => ({
            code: p.code,
            name: p.name,
          })),
        });
      }
    }
  }, [provincesData, addressCodes.provinceCode]);

  useEffect(() => {
    if (wardsData && wardsData.length > 0 && addressCodes.wardCode) {
      const ward = wardsData.find((w) => w.code === addressCodes.wardCode);

      if (ward) {
        console.log("Found matching ward:", ward.name);
        setSelectedWard(ward);
      } else {
        debugAddressData("Ward not found", {
          wardCode: addressCodes.wardCode,
          provinceCode: addressCodes.provinceCode,
          availableWards: wardsData.map((w) => ({
            code: w.code,
            name: w.name,
          })),
        });
      }
    }
  }, [wardsData, addressCodes.wardCode]);
  */

  const handleAvatarFilesChange = useCallback((files) => {
    setUploadedFiles((prev) => ({ ...prev, avatar: files }));
  }, []);

  const handleBigImageFilesChange = useCallback((files) => {
    setUploadedFiles((prev) => ({ ...prev, bigImage: files }));
  }, []);

  const handleCourtImagesFilesChange = useCallback((files) => {
    setUploadedFiles((prev) => ({ ...prev, courtImages: files }));
  }, []);

  const handlePaymentQRFilesChange = useCallback((files) => {
    setUploadedFiles((prev) => ({ ...prev, paymentQR: files }));
  }, []);

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = "Tên trung tâm là bắt buộc";
    if (!formData.address.province.trim())
      errors.province = "Tỉnh/Thành phố là bắt buộc";
    if (!formData.address.ward.trim()) errors.ward = "Phường/Xã là bắt buộc";
    if (!formData.address.street.trim())
      errors.street = "Địa chỉ cụ thể là bắt buộc";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePaymentForm = () => {
    const errors = {};
    if (!paymentFormData.methodType)
      errors.methodType = "Loại phương thức là bắt buộc";
    if (!paymentFormData.accountName.trim())
      errors.accountName = "Tên tài khoản là bắt buộc";
    if (!paymentFormData.accountNumber.trim())
      errors.accountNumber = "Số tài khoản là bắt buộc";
    if (
      paymentFormData.methodType === "bank_transfer" &&
      !paymentFormData.bankName.trim()
    ) {
      errors.bankName = "Tên ngân hàng là bắt buộc";
    }
    setPaymentErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const prepareFormDataForSubmission = () => {
    const submissionData = new FormData();

    // Thêm các trường cơ bản
    submissionData.append("name", formData.name);
    submissionData.append("description", formData.description || "");
    submissionData.append("latitude", formData.latitude || "");
    submissionData.append("longitude", formData.longitude || "");

    // Thêm địa chỉ
    submissionData.append("address", JSON.stringify(formData.address));

    // Thêm tiện ích
    submissionData.append(
      "amenities",
      JSON.stringify(formData.amenities || [])
    );

    // Thêm phương thức thanh toán
    submissionData.append(
      "ownerPaymentMethods",
      JSON.stringify(formData.ownerPaymentMethods || [])
    );

    // Xử lý ảnh avatar
    if (uploadedFiles.avatar.length > 0) {
      submissionData.append("avatarImageFile", uploadedFiles.avatar[0]);
    }
    if (!currentImages.avatarImage && uploadedFiles.avatar.length === 0) {
      submissionData.append("avatarImage", "null");
    }

    // Xử lý ảnh bìa
    if (uploadedFiles.bigImage.length > 0) {
      submissionData.append("bigImageFile", uploadedFiles.bigImage[0]);
    }
    if (!currentImages.bigImage && uploadedFiles.bigImage.length === 0) {
      submissionData.append("bigImage", "null");
    }

    // Xử lý ảnh sân - QUAN TRỌNG: Luôn gửi danh sách ảnh hiện tại để xử lý xóa
    submissionData.append(
      "courtImage",
      JSON.stringify(currentImages.courtImage)
    );

    // Thêm các file ảnh mới (nếu có)
    if (uploadedFiles.courtImages.length > 0) {
      uploadedFiles.courtImages.forEach((file) => {
        submissionData.append("courtImageFiles", file);
      });
    }

    // Xử lý QR thanh toán
    if (formData.ownerPaymentMethods && uploadedFiles.paymentQR) {
      Object.keys(uploadedFiles.paymentQR).forEach((index) => {
        if (uploadedFiles.paymentQR[index]) {
          submissionData.append(
            `qrCodeImage${index}`,
            uploadedFiles.paymentQR[index]
          );
        }
      });
    }

    return submissionData;
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIsSubmitting(
      updateSportCenterMutation.isPending || createSportCenterMutation.isPending
    );
  }, [
    updateSportCenterMutation.isPending,
    createSportCenterMutation.isPending,
  ]);

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại thông tin");
      return;
    }

    setIsSubmitting(true); // Bắt đầu submit
    const submissionData = prepareFormDataForSubmission();

    try {
      if (currentSportCenterId) {
        await updateSportCenterMutation.mutateAsync({
          id: currentSportCenterId,
          data: submissionData,
        });
      } else {
        const response = await createSportCenterMutation.mutateAsync(
          submissionData
        );
        setCurrentSportCenterId(response.data._id);
      }

      setSportsCenterData(formData);

      const newCurrentImages = {
        avatarImage:
          uploadedFiles.avatar.length > 0
            ? URL.createObjectURL(uploadedFiles.avatar[0])
            : currentImages.avatarImage,
        bigImage:
          uploadedFiles.bigImage.length > 0
            ? URL.createObjectURL(uploadedFiles.bigImage[0])
            : currentImages.bigImage,
        courtImage: [
          ...currentImages.courtImage,
          ...uploadedFiles.courtImages.map((file) => URL.createObjectURL(file)),
        ],
      };

      if (submissionData.avatarImage === null)
        newCurrentImages.avatarImage = "";
      if (submissionData.bigImage === null) newCurrentImages.bigImage = "";

      setCurrentImages(newCurrentImages);
      setEditMode(false);
      setUploadedFiles({
        avatar: [],
        bigImage: [],
        courtImages: [],
        paymentQR: [],
      });
      await refetch();
      toast.success("Lưu thông tin thành công!");
    } catch (error) {
      console.error("Error saving sport center:", error);
      toast.error(
        error.response?.data?.message || "Có lỗi xảy ra khi lưu thông tin"
      );
    } finally {
      setIsSubmitting(false); // Kết thúc submit
    }
  };

  const handleCancel = () => {
    setFormData(sportsCenterData);
    setCurrentImages({
      avatarImage: sportsCenterData.avatarImage || "",
      bigImage: sportsCenterData.bigImage || "",
      courtImage: sportsCenterData.courtImage || [],
    });

    if (sportsCenterData.address) {
      setAddressCodes({
        provinceCode: sportsCenterData.address?.provinceCode || "",
        wardCode: sportsCenterData.address?.wardCode || "",
      });
    } else {
      setAddressCodes({
        provinceCode: "",
        wardCode: "",
      });
    }

    setEditMode(false);
    setFormErrors({});
    setUploadedFiles({
      avatar: [],
      bigImage: [],
      courtImages: [],
      paymentQR: [],
    });
  };

  const handleRemoveCurrentCourtImage = (index) => {
    const updatedCourtImages = currentImages.courtImage.filter(
      (_, i) => i !== index
    );
    setCurrentImages({
      ...currentImages,
      courtImage: updatedCourtImages,
    });
  };

  const handleRemoveCurrentAvatar = () => {
    setCurrentImages({ ...currentImages, avatarImage: "" });
    setUploadedFiles((prev) => ({ ...prev, avatar: [] }));
  };

  const handleRemoveCurrentBigImage = () => {
    setCurrentImages({ ...currentImages, bigImage: "" });
    setUploadedFiles((prev) => ({ ...prev, bigImage: [] }));
  };

  const handleAddAmenity = () => {
    if (
      amenityInput.trim() &&
      !formData.amenities.includes(amenityInput.trim())
    ) {
      setFormData({
        ...formData,
        amenities: [...formData.amenities, amenityInput.trim()],
      });
      setAmenityInput("");
    }
  };

  const handleRemoveAmenity = (index) => {
    setFormData({
      ...formData,
      amenities: formData.amenities.filter((_, i) => i !== index),
    });
  };

  const handleAddPaymentMethod = () => {
    setEditingPayment(null);
    setPaymentFormData({
      methodType: "",
      accountName: "",
      accountNumber: "",
      bankName: "",
      qrCodeImage: "",
      instruction: "",
      isActive: true,
    });
    setPaymentErrors({});
    setPaymentDialogOpen(true);
  };

  const handleEditPaymentMethod = (payment, index) => {
    setEditingPayment(index);
    setPaymentFormData(payment);
    setPaymentErrors({});
    setPaymentDialogOpen(true);
  };

  const handleSavePaymentMethod = () => {
    if (!validatePaymentForm()) {
      toast.error("Vui lòng kiểm tra lại thông tin thanh toán");
      return;
    }

    const updatedPaymentData = { ...paymentFormData };

    if (uploadedFiles.paymentQR.length > 0) {
      updatedPaymentData.qrCodeImagePreview = URL.createObjectURL(
        uploadedFiles.paymentQR[0]
      );
    }

    if (editingPayment !== null) {
      const updatedMethods = [...formData.ownerPaymentMethods];
      updatedMethods[editingPayment] = updatedPaymentData;

      if (uploadedFiles.paymentQR.length > 0) {
        const newPaymentQR = { ...uploadedFiles.paymentQR };
        newPaymentQR[editingPayment] = uploadedFiles.paymentQR[0];
        setUploadedFiles({ ...uploadedFiles, paymentQR: newPaymentQR });
      }

      setFormData({
        ...formData,
        ownerPaymentMethods: updatedMethods,
      });
      toast.success("Cập nhật phương thức thanh toán thành công!");
    } else {
      const newMethods = [...formData.ownerPaymentMethods, updatedPaymentData];

      if (uploadedFiles.paymentQR.length > 0) {
        const newPaymentQR = { ...uploadedFiles.paymentQR };
        newPaymentQR[newMethods.length - 1] = uploadedFiles.paymentQR[0];
        setUploadedFiles({ ...uploadedFiles, paymentQR: newPaymentQR });
      }

      setFormData({
        ...formData,
        ownerPaymentMethods: newMethods,
      });
      toast.success("Thêm phương thức thanh toán thành công!");
    }

    setPaymentDialogOpen(false);
  };

  const handleRemovePaymentMethod = (index) => {
    setFormData({
      ...formData,
      ownerPaymentMethods: formData.ownerPaymentMethods.filter(
        (_, i) => i !== index
      ),
    });
    toast.success("Xóa phương thức thanh toán thành công!");
  };

  const getPaymentMethodName = (type) => {
    const types = {
      bank_transfer: "Chuyển khoản ngân hàng",
      momo: "Ví MoMo",
      zalopay: "ZaloPay",
      cash: "Tiền mặt",
    };
    return types[type] || "Khác";
  };

  const getFullAddress = () => {
    const { street, ward, province } = formData.address;
    return [street, ward, province].filter(Boolean).join(", ");
  };

  const getAmenityBadgeColor = (index) => {
    const colors = [
      "bg-blue-100 text-blue-800 border-blue-200",
      "bg-green-100 text-green-800 border-green-200",
      "bg-purple-100 text-purple-800 border-purple-200",
      "bg-orange-100 text-orange-800 border-orange-200",
      "bg-pink-100 text-pink-800 border-pink-200",
      "bg-indigo-100 text-indigo-800 border-indigo-200",
      "bg-teal-100 text-teal-800 border-teal-200",
      "bg-red-100 text-red-800 border-red-200",
    ];
    return colors[index % colors.length];
  };

  useEffect(() => {
    console.log("Address codes changed:", addressCodes);
    console.log("Provinces data:", provincesData);
    console.log("Wards data:", wardsData);
  }, [addressCodes, provincesData, wardsData]);

  const handleProvinceSelect = (code, option) => {
    setAddressCodes({
      provinceCode: code,
      wardCode: "", // Reset wardCode khi province thay đổi
    });

    setFormData((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        province: option?.name || "",
        provinceCode: code,
        // Giữ nguyên ward nếu keepWard=true
        ward: "",
        wardCode: "",
      },
    }));
  };

  const handleWardSelect = (code, option) => {
    setAddressCodes((prev) => ({
      ...prev,
      wardCode: code,
    }));

    setFormData((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        ward: option?.name || "",
        wardCode: code,
      },
    }));
  };

  if (isLoadingCenters) return <Loading />;

  const allImages = [...(currentImages.courtImage || [])];

  if (!editMode) {
    // VIEW MODE
    return (
      <div className="w-full h-full bg-gray-50">
        {/* Hero Section */}
        <div className="relative h-80 overflow-hidden">
          {currentImages.bigImage ? (
            <img
              src={currentImages.bigImage}
              alt="Sport Center"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center">
              <IconBuilding size={80} className="text-white opacity-50" />
            </div>
          )}
          <div className="absolute inset-0 bg-black bg-opacity-40" />

          <Button
            onClick={() => setEditMode(true)}
            className="absolute top-6 right-6 bg-white text-gray-900 hover:bg-gray-100"
            size="sm"
          >
            <IconEdit size={16} className="mr-2" />
            Chỉnh sửa
          </Button>

          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <div className="flex items-start gap-6">
              <div className="w-24 h-24 rounded-xl overflow-hidden border-4 border-white shadow-lg bg-white flex-shrink-0">
                {currentImages.avatarImage ? (
                  <img
                    src={currentImages.avatarImage}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <IconBuilding size={32} className="text-gray-400" />
                  </div>
                )}
              </div>

              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">
                  {formData.name || "Chưa có tên trung tâm"}
                </h1>
                <div className="flex items-center gap-2 mb-2">
                  <IconMapPinFilled size={16} />
                  <span className="text-lg">
                    {getFullAddress() || "Chưa có địa chỉ"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Grid */}
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Description */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconInfoCircle size={20} />
                    Giới thiệu
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 leading-relaxed">
                    {formData.description ||
                      "Chưa có mô tả cho trung tâm thể thao này."}
                  </p>
                </CardContent>
              </Card>

              {/* Amenities */}
              <Card>
                <CardHeader>
                  <CardTitle>Tiện nghi</CardTitle>
                </CardHeader>
                <CardContent>
                  {formData.amenities.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {formData.amenities.map((amenity, index) => (
                        <div
                          key={index}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium border ${getAmenityBadgeColor(
                            index
                          )}`}
                        >
                          <IconCheck size={14} />
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">
                      Chưa có thông tin tiện nghi
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Image Gallery - Chỉ hiển thị ảnh sân */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconPhoto size={20} />
                    Hình ảnh sân ({allImages.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {allImages.length > 0 ? (
                    <div className="space-y-4">
                      {/* Main Image */}
                      <div className="aspect-video rounded-lg overflow-hidden bg-gray-100">
                        <img
                          src={allImages[selectedImageIndex]}
                          alt="Sport Center Court"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Thumbnail Grid */}
                      {allImages.length > 1 && (
                        <div className="grid grid-cols-6 md:grid-cols-8 gap-2">
                          {allImages.map((image, index) => (
                            <button
                              key={index}
                              onClick={() => setSelectedImageIndex(index)}
                              className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                                selectedImageIndex === index
                                  ? "border-blue-500 scale-105"
                                  : "border-gray-200 hover:border-gray-300"
                              }`}
                            >
                              <img
                                src={image}
                                alt={`Court Image ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="aspect-video rounded-lg bg-gray-100 flex items-center justify-center">
                      <div className="text-center text-gray-500">
                        <IconPhoto
                          size={48}
                          className="mx-auto mb-2 opacity-50"
                        />
                        <p>Chưa có hình ảnh sân nào</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Sidebar */}
            <div className="space-y-6">
              {/* Contact Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin liên hệ</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <IconMapPin size={18} className="text-gray-600" />
                    <div>
                      <p className="font-medium">Địa chỉ</p>
                      <p className="text-sm text-gray-600">
                        {getFullAddress()}
                      </p>
                    </div>
                  </div>

                  {formData.latitude && formData.longitude && (
                    <div className="flex items-center gap-3">
                      <IconMapPinFilled size={18} className="text-gray-600" />
                      <div>
                        <p className="font-medium">Tọa độ</p>
                        <p className="text-sm text-gray-600">
                          {formData.latitude}, {formData.longitude}
                        </p>
                      </div>
                    </div>
                  )}

                  {formData.ownerId && (
                    <>
                      <div className="flex items-center gap-3">
                        <IconPhone size={18} className="text-gray-600" />
                        <div>
                          <p className="font-medium">Điện thoại</p>
                          <p className="text-sm text-gray-600">
                            {formData.ownerId.phone || "Chưa cập nhật"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <IconMail size={18} className="text-gray-600" />
                        <div>
                          <p className="font-medium">Email</p>
                          <p className="text-sm text-gray-600">
                            {formData.ownerId.email || "Chưa cập nhật"}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Payment Methods Card đã bị xóa khỏi đây */}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // EDIT MODE - Optimized layout similar to view mode
  return (
    <div className="w-full h-full bg-gray-50">
      {/* Hero Section in Edit Mode */}
      <div className="relative h-80 overflow-hidden">
        {/* Background Image Preview */}
        {currentImages.bigImage || uploadedFiles.bigImage.length > 0 ? (
          <img
            src={
              uploadedFiles.bigImage.length > 0
                ? URL.createObjectURL(uploadedFiles.bigImage[0])
                : currentImages.bigImage
            }
            alt="Sport Center"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center">
            <IconBuilding size={80} className="text-white opacity-50" />
          </div>
        )}
        <div className="absolute inset-0 bg-black bg-opacity-40" />

        {/* Action Buttons */}
        <div className="absolute top-6 right-6 flex gap-2">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
            size="sm"
            className="bg-white text-gray-900 hover:bg-gray-100"
          >
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSubmitting}
            size="sm"
            className="bg-black"
          >
            {isSubmitting ? (
              <>
                <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang lưu...
              </>
            ) : (
              "Lưu thay đổi"
            )}
          </Button>
        </div>

        {/* Sport Center Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <div className="flex items-start gap-6">
            {/* Avatar Preview */}
            <div className="w-24 h-24 rounded-xl overflow-hidden border-4 border-white shadow-lg bg-white flex-shrink-0">
              {currentImages.avatarImage || uploadedFiles.avatar.length > 0 ? (
                <img
                  src={
                    uploadedFiles.avatar.length > 0
                      ? URL.createObjectURL(uploadedFiles.avatar[0])
                      : currentImages.avatarImage
                  }
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                  <IconBuilding size={32} className="text-gray-400" />
                </div>
              )}
            </div>

            {/* Basic Info Preview */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2">
                {formData.name || "Chưa có tên trung tâm"}
              </h1>
              <div className="flex items-center gap-2 mb-2">
                <IconMapPinFilled size={16} />
                <span className="text-lg">
                  {getFullAddress() || "Chưa có địa chỉ"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconInfoCircle size={20} />
                  Thông tin cơ bản
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name" className="text-base font-medium">
                      Tên trung tâm *
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className={`mt-1 ${
                        formErrors.name ? "border-red-300" : ""
                      }`}
                      placeholder="Nhập tên trung tâm"
                    />
                    {formErrors.name && (
                      <p className="text-sm text-red-600 mt-1">
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-base font-medium">Vĩ độ</Label>
                      <Input
                        value={formData.latitude}
                        onChange={(e) =>
                          setFormData({ ...formData, latitude: e.target.value })
                        }
                        className="mt-1"
                        placeholder="10.7769"
                      />
                    </div>
                    <div>
                      <Label className="text-base font-medium">Kinh độ</Label>
                      <Input
                        value={formData.longitude}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            longitude: e.target.value,
                          })
                        }
                        className="mt-1"
                        placeholder="106.7009"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-base font-medium">Mô tả</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="mt-1"
                    rows={3}
                    placeholder="Mô tả về trung tâm thể thao..."
                  />
                </div>
              </CardContent>
            </Card>

            {/* Address Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapPin size={20} />
                  Địa chỉ
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label className="text-base font-medium">
                      Tỉnh/Thành phố *
                    </Label>
                    <div className="mt-1">
                      <AddressCombobox
                        options={provincesData}
                        value={addressCodes.provinceCode}
                        onSelect={handleProvinceSelect}
                        placeholder="Chọn tỉnh/thành phố"
                        searchPlaceholder="Tìm tỉnh/thành phố..."
                        loading={provincesLoading}
                        className={formErrors.province ? "border-red-300" : ""}
                        width="w-full"
                        initialName={formData.address?.province}
                      />
                    </div>
                    {formErrors.province && (
                      <p className="text-sm text-red-600 mt-1">
                        {formErrors.province}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label className="text-base font-medium">Phường/Xã *</Label>
                    <div className="mt-1">
                      <AddressCombobox
                        options={wardsData}
                        value={addressCodes.wardCode}
                        onSelect={handleWardSelect}
                        placeholder="Chọn phường/xã"
                        searchPlaceholder="Tìm phường/xã..."
                        disabled={!addressCodes.provinceCode}
                        loading={wardsLoading}
                        className={formErrors.ward ? "border-red-300" : ""}
                        initialName={formData.address?.ward}
                      />
                    </div>
                    {formErrors.ward && (
                      <p className="text-sm text-red-600 mt-1">
                        {formErrors.ward}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <Label className="text-base font-medium">
                      Địa chỉ cụ thể *
                    </Label>
                    <Input
                      value={formData.address.street}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          address: {
                            ...formData.address,
                            street: e.target.value,
                          },
                        })
                      }
                      className={`mt-1 ${
                        formErrors.street ? "border-red-300" : ""
                      }`}
                      placeholder="VD: 123 Đường Nguyễn Huệ"
                    />
                    {formErrors.street && (
                      <p className="text-sm text-red-600 mt-1">
                        {formErrors.street}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Amenities */}
            <Card>
              <CardHeader>
                <CardTitle>Tiện nghi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    value={amenityInput}
                    onChange={(e) => setAmenityInput(e.target.value)}
                    placeholder="Nhập tiện nghi mới..."
                    onKeyPress={(e) => e.key === "Enter" && handleAddAmenity()}
                  />
                  <Button onClick={handleAddAmenity} size="sm">
                    <IconPlus size={16} />
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {formData.amenities.map((amenity, index) => (
                    <div
                      key={index}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium border ${getAmenityBadgeColor(
                        index
                      )} group hover:opacity-80 transition-opacity`}
                    >
                      <span>{amenity}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 w-5 p-0 hover:bg-red-100 rounded-full group-hover:opacity-100 opacity-60"
                        onClick={() => handleRemoveAmenity(index)}
                      >
                        <IconX size={12} />
                      </Button>
                    </div>
                  ))}
                </div>

                {formData.amenities.length === 0 && (
                  <p className="text-gray-500 text-sm">Chưa có tiện nghi nào</p>
                )}
              </CardContent>
            </Card>

            {/* Image Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconPhoto size={20} />
                  Quản lý hình ảnh
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar Management */}
                <div>
                  <Label className="text-base font-medium mb-3 block">
                    Ảnh đại diện
                  </Label>
                  <div className="flex gap-4">
                    {/* Current Avatar */}
                    {currentImages.avatarImage && (
                      <div className="relative">
                        <div className="w-24 h-24 rounded-lg overflow-hidden border">
                          <img
                            src={currentImages.avatarImage}
                            alt="Current Avatar"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                          onClick={handleRemoveCurrentAvatar}
                        >
                          <IconX size={12} />
                        </Button>
                        <p className="text-xs text-center mt-1 text-gray-600">
                          Hiện tại
                        </p>
                      </div>
                    )}

                    {/* Upload New Avatar */}
                    <div className="flex-1">
                      <FileUploadDropzone
                        onFilesChange={handleAvatarFilesChange}
                        maxFiles={1}
                        accept="image/*"
                        key="avatar-upload"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Tải lên ảnh đại diện mới (sẽ thay thế ảnh hiện tại)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Big Image Management */}
                <div>
                  <Label className="text-base font-medium mb-3 block">
                    Ảnh bìa
                  </Label>
                  <div className="space-y-4">
                    {/* Current Big Image */}
                    {currentImages.bigImage && (
                      <div className="relative">
                        <div className="aspect-video rounded-lg overflow-hidden border">
                          <img
                            src={currentImages.bigImage}
                            alt="Current Big Image"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={handleRemoveCurrentBigImage}
                        >
                          <IconTrash size={14} />
                        </Button>
                        <p className="text-xs text-gray-600 mt-1">
                          Ảnh bìa hiện tại
                        </p>
                      </div>
                    )}

                    {/* Upload New Big Image */}
                    <div>
                      <FileUploadDropzone
                        onFilesChange={handleBigImageFilesChange}
                        maxFiles={1}
                        accept="image/*"
                        key="big-image-upload"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Tải lên ảnh bìa mới (sẽ thay thế ảnh hiện tại)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Court Images Management */}
                <div>
                  <Label className="text-base font-medium mb-3 block">
                    Ảnh sân (
                    {currentImages.courtImage.length +
                      uploadedFiles.courtImages.length}
                    )
                  </Label>

                  {/* Current Court Images */}
                  {currentImages.courtImage.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">
                        Ảnh hiện tại:
                      </p>
                      <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                        {currentImages.courtImage.map((image, index) => (
                          <div key={index} className="relative">
                            <div className="aspect-square rounded-lg overflow-hidden border">
                              <img
                                src={image}
                                alt={`Court ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <Button
                              variant="destructive"
                              size="sm"
                              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0"
                              onClick={() =>
                                handleRemoveCurrentCourtImage(index)
                              }
                            >
                              <IconX size={10} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Upload New Court Images */}
                  <div>
                    <FileUploadDropzone
                      onFilesChange={handleCourtImagesFilesChange}
                      maxFiles={10}
                      accept="image/*"
                      key="court-images-upload"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Tải lên ảnh sân mới (tối đa 10 ảnh, sẽ được thêm vào ảnh
                      hiện tại)
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Contact Info Preview */}
            <Card>
              <CardHeader>
                <CardTitle>Thông tin liên hệ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <IconMapPin size={18} className="text-gray-600" />
                  <div>
                    <p className="font-medium">Địa chỉ</p>
                    <p className="text-sm text-gray-600">{getFullAddress()}</p>
                  </div>
                </div>

                {formData.latitude && formData.longitude && (
                  <div className="flex items-center gap-3">
                    <IconMapPinFilled size={18} className="text-gray-600" />
                    <div>
                      <p className="font-medium">Tọa độ</p>
                      <p className="text-sm text-gray-600">
                        {formData.latitude}, {formData.longitude}
                      </p>
                    </div>
                  </div>
                )}

                {formData.ownerId && (
                  <>
                    <div className="flex items-center gap-3">
                      <IconPhone size={18} className="text-gray-600" />
                      <div>
                        <p className="font-medium">Điện thoại</p>
                        <p className="text-sm text-gray-600">
                          {formData.ownerId.phone || "Chưa cập nhật"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <IconMail size={18} className="text-gray-600" />
                      <div>
                        <p className="font-medium">Email</p>
                        <p className="text-sm text-gray-600">
                          {formData.ownerId.email || "Chưa cập nhật"}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Payment Methods Card đã bị xóa khỏi đây */}
          </div>
        </div>
      </div>
    </div>
  );
}
