import { useState, useMemo, useEffect } from "react";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconRefresh,
  IconLoader2,
  IconClock,
  IconCurrency,
  IconCalendar,
  IconSettings,
  IconCreditCard,
  IconX,
  IconCheck,
  IconBuilding,
  IconAlertTriangle,
  IconTool,
  IconCoin,
} from "@tabler/icons-react";
import Loading from "@/components/Loading";
import {
  useCourts,
  useCreateCourt,
  useUpdateCourt,
  useDeleteCourt,
  useTimeSlotPolicies,
  useBulkCreateTimeSlotPolicies,
  useDeleteTimeSlotPolicy,
  useBulkDeleteTimeSlotPolicies,
} from "@/hooks/useCourt";
import { useCourtTypes } from "@/hooks/useCourtType";
import { useSportCenters } from "@/hooks/useSportCenter"; // SỬA IMPORT NÀY
import { RULE_TYPES, BUSY_STATUSES } from "@/services/timeSlotPolicy.service";
import { cn } from "@/lib/utils";
import CustomTimePicker from "@/components/TimePicker";
import CustomDatePicker from "@/components/DatePicker";

export default function ManageCourt() {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [activeTab, setActiveTab] = useState("basic");

  const [formData, setFormData] = useState({
    name: "",
    courtTypeId: "",
    defaultPrice: "",
    operatingHour: [
      { dayOfWeek: 0, open: "06:00", close: "22:00" },
      { dayOfWeek: 1, open: "06:00", close: "22:00" },
      { dayOfWeek: 2, open: "06:00", close: "22:00" },
      { dayOfWeek: 3, open: "06:00", close: "22:00" },
      { dayOfWeek: 4, open: "06:00", close: "22:00" },
      { dayOfWeek: 5, open: "06:00", close: "22:00" },
      { dayOfWeek: 6, open: "06:00", close: "22:00" },
    ],
    methodPayment: ["cash"],
  });

  const [timeSlotPolicies, setTimeSlotPolicies] = useState([]);
  const [policiesToDelete, setPoliciesToDelete] = useState([]);
  const [policyForm, setPolicyForm] = useState({
    ruleType: "FIXED_WEEKLY_PRICE",
    dayOfWeek: [0],
    date: undefined,
    startTime: undefined,
    endTime: undefined,
    price: "",
    status: "",
    reason: "",
    validFrom: new Date(),
    validTo: undefined,
  });

  const [formErrors, setFormErrors] = useState({});
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    item: null,
  });

  // SỬA PHẦN HOOKS NÀY
  const { data: sportCenterResponse } = useSportCenters();
  const sportCenter = sportCenterResponse?.data?.[0];

  const {
    data: courtsResponse,
    isLoading,
    error,
  } = useCourts(sportCenter?._id);

  const { data: courtTypesResponse } = useCourtTypes();
  const courtTypes = courtTypesResponse?.data || [];

  const createMutation = useCreateCourt();
  const updateMutation = useUpdateCourt();
  const deleteMutation = useDeleteCourt();
  const bulkCreatePoliciesMutation = useBulkCreateTimeSlotPolicies();
  const deletePolicyMutation = useDeleteTimeSlotPolicy();
  const bulkDeletePoliciesMutation = useBulkDeleteTimeSlotPolicies();

  const { data: timeSlotPoliciesResponse } = useTimeSlotPolicies(
    editingItem?._id,
    { enabled: !!editingItem?._id }
  );

  const courts = courtsResponse?.data || [];
  const filteredCourts = useMemo(() => {
    return courts.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesType =
        typeFilter === "all" || item.courtTypeId?._id === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [courts, searchTerm, typeFilter]);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const dayNames = [
    "Chủ Nhật",
    "Thứ Hai",
    "Thứ Ba",
    "Thứ Tư",
    "Thứ Năm",
    "Thứ Sáu",
    "Thứ Bảy",
  ];

  const paymentMethods = [
    { value: "cash", label: "Tiền mặt" },
    { value: "banking", label: "Chuyển khoản" },
    { value: "momo", label: "MoMo" },
    { value: "vnpay", label: "VNPay" },
    { value: "card", label: "Thẻ tín dụng" },
  ];

  const timeToDate = (timeString) => {
    if (!timeString) return undefined;
    const [hours, minutes] = timeString.split(":");
    const date = new Date();
    date.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
    return date;
  };

  const dateToTimeString = (date) => {
    if (!date || !(date instanceof Date)) return "";
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  };

  const dateToDateString = (date) => {
    if (!date || !(date instanceof Date)) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const getRuleTypeInfo = (ruleType) => {
    return RULE_TYPES[ruleType] || RULE_TYPES.FIXED_WEEKLY_PRICE;
  };

  const getStatusInfo = (status) => {
    return BUSY_STATUSES[status] || BUSY_STATUSES.BUSY;
  };

  const isPricingRule = (ruleType) => {
    return (
      ruleType === "FIXED_WEEKLY_PRICE" || ruleType === "SPECIAL_DATE_PRICE"
    );
  };

  const isBusyRule = (ruleType) => {
    return ruleType === "WEEKLY_BUSY_SLOT" || ruleType === "SPECIAL_DATE_BUSY";
  };

  const isWeeklyRule = (ruleType) => {
    return ruleType === "FIXED_WEEKLY_PRICE" || ruleType === "WEEKLY_BUSY_SLOT";
  };

  const isSpecificDateRule = (ruleType) => {
    return (
      ruleType === "SPECIAL_DATE_PRICE" || ruleType === "SPECIAL_DATE_BUSY"
    );
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Tên sân là bắt buộc";
    }

    if (!formData.courtTypeId) {
      errors.courtTypeId = "Loại sân là bắt buộc";
    }

    if (!formData.defaultPrice || formData.defaultPrice <= 0) {
      errors.defaultPrice = "Giá mặc định phải lớn hơn 0";
    }

    formData.operatingHour.forEach((schedule, index) => {
      if (schedule.open >= schedule.close) {
        errors[`schedule_${index}`] = "Giờ mở cửa phải nhỏ hơn giờ đóng cửa";
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePolicy = () => {
    if (isPricingRule(policyForm.ruleType)) {
      if (!policyForm.price || policyForm.price <= 0) {
        toast.error("Giá phải lớn hơn 0 cho chính sách giá");
        return false;
      }
    }

    if (isBusyRule(policyForm.ruleType)) {
      if (!policyForm.status) {
        toast.error("Trạng thái là bắt buộc cho chính sách bận");
        return false;
      }
    }

    if (isWeeklyRule(policyForm.ruleType)) {
      if (!policyForm.dayOfWeek || policyForm.dayOfWeek.length === 0) {
        toast.error("Phải chọn ít nhất một ngày trong tuần");
        return false;
      }
    }

    if (isSpecificDateRule(policyForm.ruleType)) {
      if (!policyForm.date) {
        toast.error("Phải chọn ngày cụ thể");
        return false;
      }
    }

    if (!policyForm.startTime || !policyForm.endTime) {
      toast.error("Phải chọn giờ bắt đầu và giờ kết thúc");
      return false;
    }

    if (policyForm.startTime >= policyForm.endTime) {
      toast.error("Giờ bắt đầu phải nhỏ hơn giờ kết thúc");
      return false;
    }

    if (policyForm.validTo && policyForm.validTo <= policyForm.validFrom) {
      toast.error("Ngày kết thúc phải sau ngày bắt đầu");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại thông tin");
      return;
    }

    if (!sportCenter) {
      toast.error("Không tìm thấy thông tin trung tâm thể thao");
      return;
    }

    try {
      const submitData = {
        sportCenterId: sportCenter._id,
        name: formData.name.trim(),
        courtTypeId: formData.courtTypeId,
        defaultPrice: parseFloat(formData.defaultPrice),
        operatingHour: formData.operatingHour,
        methodPayment: formData.methodPayment,
      };

      let court;
      if (editingItem) {
        court = await updateMutation.mutateAsync({
          id: editingItem._id,
          data: submitData,
        });
        toast.success("Cập nhật sân thành công!");
      } else {
        court = await createMutation.mutateAsync(submitData);
        toast.success("Tạo sân thành công!");
      }

      if (editingItem && policiesToDelete.length > 0) {
        try {
          let successCount = 0;
          let errorCount = 0;

          for (const policyId of policiesToDelete) {
            try {
              await deletePolicyMutation.mutateAsync(policyId);
              successCount++;
            } catch (err) {
              console.error(`Failed to delete policy ${policyId}:`, err);
              errorCount++;
            }
          }

          if (successCount > 0) {
            toast.success(`Đã xóa ${successCount} chính sách!`);
          }

          if (errorCount > 0) {
            toast.error(`Có ${errorCount} chính sách xóa không thành công`);
          }
        } catch (error) {
          console.error("Error deleting policies:", error);
          toast.error("Có lỗi khi xóa chính sách");
        }
      }

      const newPolicies = timeSlotPolicies.filter(
        (policy) => policy.isExisting !== true
      );

      const validNewPolicies = newPolicies.filter((policy) => {
        return (
          policy.startTime &&
          policy.endTime &&
          (isWeeklyRule(policy.ruleType)
            ? policy.dayOfWeek?.length > 0
            : true) &&
          (isSpecificDateRule(policy.ruleType) ? policy.date : true) &&
          (isPricingRule(policy.ruleType)
            ? policy.price && policy.price > 0
            : true)
        );
      });

      if (validNewPolicies.length > 0) {
        const policies = validNewPolicies.map((policy) => {
          const policyData = {
            ruleType: policy.ruleType,
            startTime: policy.startTime,
            endTime: policy.endTime,
            isActive: true,
          };

          if (isWeeklyRule(policy.ruleType)) {
            policyData.dayOfWeek = policy.dayOfWeek;
            if (policy.validFrom) {
              policyData.validFrom = new Date(policy.validFrom);
            }
            if (policy.validTo) {
              policyData.validTo = new Date(policy.validTo);
            }
          } else if (isSpecificDateRule(policy.ruleType)) {
            policyData.date = policy.date;
          }

          if (isPricingRule(policy.ruleType)) {
            policyData.price = parseFloat(policy.price);
          }

          if (isBusyRule(policy.ruleType)) {
            policyData.status = policy.status;
            if (policy.reason) {
              policyData.reason = policy.reason;
            }
          }

          return policyData;
        });

        const courtId = editingItem
          ? editingItem._id
          : court.data?._id || court._id;

        if (!courtId) {
          console.error("Court ID not found:", court);
          toast.error("Không tìm thấy ID sân để tạo chính sách");
          return;
        }

        try {
          await bulkCreatePoliciesMutation.mutateAsync({
            courtId: courtId,
            policies: policies,
          });

          toast.success(`Đã tạo ${policies.length} chính sách mới!`);
        } catch (policyError) {
          console.error("Error creating policies:", policyError);
          toast.error(
            policyError.response?.data?.message || "Lỗi khi tạo chính sách"
          );
        }
      }

      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Submit error:", error);
      toast.error(
        error.response?.data?.message || error.message || "Có lỗi xảy ra"
      );
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      courtTypeId: item.courtTypeId?._id || "",
      defaultPrice: item.defaultPrice.toString(),
      operatingHour: item.operatingHour || formData.operatingHour,
      methodPayment: item.methodPayment || ["cash"],
    });

    setFormErrors({});
    setActiveTab("basic");
    setIsDialogOpen(true);
  };

  useEffect(() => {
    if (editingItem && timeSlotPoliciesResponse?.data && isDialogOpen) {
      const policies = timeSlotPoliciesResponse.data.map((policy) => ({
        id: policy._id,
        isExisting: true,
        ruleType: policy.ruleType,
        dayOfWeek: policy.dayOfWeek || [],
        date: policy.date || "",
        startTime: policy.startTime,
        endTime: policy.endTime,
        price: policy.price || "",
        status: policy.status || "",
        reason: policy.reason || "",
        validFrom: policy.validFrom
          ? new Date(policy.validFrom).toISOString().split("T")[0]
          : "",
        validTo: policy.validTo
          ? new Date(policy.validTo).toISOString().split("T")[0]
          : "",
      }));

      setTimeSlotPolicies(policies);
    } else if (!editingItem) {
      setTimeSlotPolicies([]);
    }
  }, [editingItem, timeSlotPoliciesResponse, isDialogOpen]);

  const handleDeleteClick = (item) => {
    setDeleteDialog({
      isOpen: true,
      item: item,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.item) return;

    try {
      await deleteMutation.mutateAsync(deleteDialog.item._id);
      toast.success("Xóa sân thành công!");
      setDeleteDialog({ isOpen: false, item: null });
    } catch (error) {
      console.error("Delete error:", error);
      toast.error(error.message || "Không thể xóa sân");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      courtTypeId: "",
      defaultPrice: "",
      operatingHour: [
        { dayOfWeek: 0, open: "06:00", close: "22:00" },
        { dayOfWeek: 1, open: "06:00", close: "22:00" },
        { dayOfWeek: 2, open: "06:00", close: "22:00" },
        { dayOfWeek: 3, open: "06:00", close: "22:00" },
        { dayOfWeek: 4, open: "06:00", close: "22:00" },
        { dayOfWeek: 5, open: "06:00", close: "22:00" },
        { dayOfWeek: 6, open: "06:00", close: "22:00" },
      ],
      methodPayment: ["cash"],
    });
    setTimeSlotPolicies([]);
    setPoliciesToDelete([]);
    setPolicyForm({
      ruleType: "FIXED_WEEKLY_PRICE",
      dayOfWeek: [0],
      date: undefined,
      startTime: undefined,
      endTime: undefined,
      price: "",
      status: "",
      reason: "",
      validFrom: new Date(),
      validTo: undefined,
    });
    setEditingItem(null);
    setFormErrors({});
    setActiveTab("basic");
  };

  const handleOpenDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const handleOperatingHourChange = (dayIndex, field, value) => {
    if (!value) return;

    const updatedHours = [...formData.operatingHour];
    const timeString = dateToTimeString(value);
    updatedHours[dayIndex] = {
      ...updatedHours[dayIndex],
      [field]: timeString,
    };
    setFormData({ ...formData, operatingHour: updatedHours });
  };

  const handlePaymentMethodChange = (method, checked) => {
    let updatedMethods = [...formData.methodPayment];
    if (checked) {
      if (!updatedMethods.includes(method)) {
        updatedMethods.push(method);
      }
    } else {
      updatedMethods = updatedMethods.filter((m) => m !== method);
    }
    setFormData({ ...formData, methodPayment: updatedMethods });
  };

  const handleRuleTypeChange = (ruleType) => {
    setPolicyForm({
      ...policyForm,
      ruleType,
      dayOfWeek: isWeeklyRule(ruleType) ? [0] : [],
      date: isSpecificDateRule(ruleType) ? new Date() : undefined,
      price: isPricingRule(ruleType) ? policyForm.price : "",
      status: isBusyRule(ruleType) ? "BUSY" : "",
    });
  };

  const handleDayOfWeekChange = (day, checked) => {
    let updatedDays = [...policyForm.dayOfWeek];
    if (checked) {
      if (!updatedDays.includes(day)) {
        updatedDays.push(day);
      }
    } else {
      updatedDays = updatedDays.filter((d) => d !== day);
    }
    setPolicyForm({ ...policyForm, dayOfWeek: updatedDays });
  };

  const handleAddPolicy = () => {
    if (!validatePolicy()) return;

    const newPolicy = {
      id: Date.now(),
      isExisting: false,
      ruleType: policyForm.ruleType,
      dayOfWeek: isWeeklyRule(policyForm.ruleType) ? policyForm.dayOfWeek : [],
      date:
        isSpecificDateRule(policyForm.ruleType) && policyForm.date
          ? dateToDateString(policyForm.date)
          : "",
      startTime: policyForm.startTime
        ? dateToTimeString(policyForm.startTime)
        : "",
      endTime: policyForm.endTime ? dateToTimeString(policyForm.endTime) : "",
      price: isPricingRule(policyForm.ruleType)
        ? parseFloat(policyForm.price)
        : null,
      status: isBusyRule(policyForm.ruleType) ? policyForm.status : "",
      reason: policyForm.reason || "",
      validFrom: policyForm.validFrom
        ? dateToDateString(policyForm.validFrom)
        : "",
      validTo: policyForm.validTo ? dateToDateString(policyForm.validTo) : "",
    };

    setTimeSlotPolicies([...timeSlotPolicies, newPolicy]);

    setPolicyForm({
      ruleType: "FIXED_WEEKLY_PRICE",
      dayOfWeek: [0],
      date: undefined,
      startTime: undefined,
      endTime: undefined,
      price: "",
      status: "",
      reason: "",
      validFrom: new Date(),
      validTo: undefined,
    });

    toast.success("Thêm chính sách thành công!");
  };

  const handleRemovePolicy = (policyId) => {
    const policy = timeSlotPolicies.find((p) => p.id === policyId);

    if (policy.isExisting) {
      setPoliciesToDelete([...policiesToDelete, policyId]);
      setTimeSlotPolicies(timeSlotPolicies.filter((p) => p.id !== policyId));
    } else {
      setTimeSlotPolicies(timeSlotPolicies.filter((p) => p.id !== policyId));
    }
  };

  const getMethodLabel = (method) => {
    return paymentMethods.find((pm) => pm.value === method)?.label || method;
  };

  const getPolicyDisplayInfo = (policy) => {
    const ruleInfo = getRuleTypeInfo(policy.ruleType);
    let timeDisplay = `${policy.startTime} - ${policy.endTime}`;
    let dateDisplay = "";

    if (isWeeklyRule(policy.ruleType)) {
      dateDisplay = policy.dayOfWeek.map((day) => dayNames[day]).join(", ");
    } else if (isSpecificDateRule(policy.ruleType)) {
      dateDisplay = new Date(policy.date).toLocaleDateString("vi-VN");
    }

    let mainInfo = "";
    if (isPricingRule(policy.ruleType)) {
      mainInfo = `${policy.price?.toLocaleString()} VNĐ`;
    } else if (isBusyRule(policy.ruleType)) {
      const statusInfo = getStatusInfo(policy.status);
      mainInfo = statusInfo.label;
    }

    return { ruleInfo, timeDisplay, dateDisplay, mainInfo };
  };

  if (isLoading) {
    return <Loading />;
  }

  if (error) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconBuilding size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu
          </h3>
          <p className="text-gray-600 mb-4">
            {error?.response?.data?.message ||
              "Đã xảy ra lỗi khi tải danh sách sân"}
          </p>
          <Button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2"
          >
            <IconRefresh size={16} />
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-2">
      <div className="h-full flex flex-col">
        {/* Header section */}
        <div className="p-4 flex-shrink-0">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <IconSearch
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <Input
                placeholder="Tìm kiếm theo tên sân..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-400 bg-white shadow-xl"
              />
            </div>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full lg:w-48 border-gray-400 bg-white shadow-xl">
                <SelectValue placeholder="Lọc theo loại sân" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả loại sân</SelectItem>
                {courtTypes.map((type) => (
                  <SelectItem key={type._id} value={type._id}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Dialog
              open={isDialogOpen}
              onOpenChange={(open) => {
                if (!open) {
                  // Khi đóng dialog, reset form và khôi phục policies bị đánh dấu xóa
                  if (editingItem && policiesToDelete.length > 0) {
                    // Khôi phục policies bị đánh dấu xóa
                    const originalPolicies =
                      timeSlotPoliciesResponse?.data || [];
                    const restoredPolicies = originalPolicies
                      .filter((policy) => policiesToDelete.includes(policy._id))
                      .map((policy) => ({
                        id: policy._id,
                        isExisting: true,
                        ruleType: policy.ruleType,
                        dayOfWeek: policy.dayOfWeek || [],
                        date: policy.date || "",
                        startTime: policy.startTime,
                        endTime: policy.endTime,
                        price: policy.price || "",
                        status: policy.status || "",
                        reason: policy.reason || "",
                        validFrom: policy.validFrom
                          ? new Date(policy.validFrom)
                              .toISOString()
                              .split("T")[0]
                          : "",
                        validTo: policy.validTo
                          ? new Date(policy.validTo).toISOString().split("T")[0]
                          : "",
                      }));

                    setTimeSlotPolicies([
                      ...timeSlotPolicies,
                      ...restoredPolicies,
                    ]);
                  }
                  resetForm();
                }
                setIsDialogOpen(open);
              }}
            >
              <Button
                onClick={handleOpenDialog}
                className="flex items-center gap-2 shrink-0 shadow-xl"
              >
                <IconPlus size={20} />
                Thêm sân
              </Button>

              <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? "Sửa thông tin sân" : "Thêm sân mới"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingItem
                      ? "Cập nhật thông tin sân hiện tại"
                      : "Thêm sân mới vào hệ thống"}
                  </DialogDescription>
                </DialogHeader>

                <div className="overflow-y-auto scrollbar-hide max-h-[calc(90vh-200px)]">
                  <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="w-full"
                  >
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger
                        value="basic"
                        className="flex items-center gap-2"
                      >
                        <IconSettings size={16} />
                        Thông tin cơ bản
                      </TabsTrigger>
                      <TabsTrigger
                        value="schedule"
                        className="flex items-center gap-2"
                      >
                        <IconClock size={16} />
                        Lịch hoạt động
                      </TabsTrigger>
                      <TabsTrigger
                        value="pricing"
                        className="flex items-center gap-2"
                      >
                        <IconCurrency size={16} />
                        Chính sách đặc biệt
                      </TabsTrigger>
                    </TabsList>

                    {/* Basic tab */}
                    <TabsContent value="basic" className="space-y-6 px-1">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label
                            htmlFor="name"
                            className="text-base font-medium"
                          >
                            Tên sân *
                          </Label>
                          <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) =>
                              setFormData({ ...formData, name: e.target.value })
                            }
                            placeholder="Nhập tên sân"
                            className={`mt-1 ${
                              formErrors.name ? "border-red-300" : ""
                            }`}
                          />
                          {formErrors.name && (
                            <p className="text-sm text-red-600 mt-1">
                              {formErrors.name}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label
                            htmlFor="courtType"
                            className="text-base font-medium"
                          >
                            Loại sân *
                          </Label>
                          <Select
                            value={formData.courtTypeId}
                            onValueChange={(value) =>
                              setFormData({ ...formData, courtTypeId: value })
                            }
                          >
                            <SelectTrigger
                              className={`mt-1 ${
                                formErrors.courtTypeId ? "border-red-300" : ""
                              }`}
                            >
                              <SelectValue placeholder="Chọn loại sân" />
                            </SelectTrigger>
                            <SelectContent>
                              {courtTypes.map((type) => (
                                <SelectItem key={type._id} value={type._id}>
                                  {type.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {formErrors.courtTypeId && (
                            <p className="text-sm text-red-600 mt-1">
                              {formErrors.courtTypeId}
                            </p>
                          )}
                        </div>

                        <div className="md:col-span-2">
                          <Label
                            htmlFor="defaultPrice"
                            className="text-base font-medium"
                          >
                            Giá mặc định (VNĐ/30 phút) *
                          </Label>
                          <Input
                            id="defaultPrice"
                            type="number"
                            value={formData.defaultPrice}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                defaultPrice: e.target.value,
                              })
                            }
                            placeholder="Nhập giá mặc định"
                            className={`mt-1 ${
                              formErrors.defaultPrice ? "border-red-300" : ""
                            }`}
                          />
                          {formErrors.defaultPrice && (
                            <p className="text-sm text-red-600 mt-1">
                              {formErrors.defaultPrice}
                            </p>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    {/* Schedule tab - SỬA ĐỔI ĐỂ SỬ DỤNG CustomTimeInput */}
                    <TabsContent value="schedule" className="space-y-6 px-1">
                      <div>
                        <Label className="text-base font-medium mb-4 block">
                          Lịch hoạt động hàng tuần
                        </Label>
                        <div className="space-y-4">
                          {formData.operatingHour.map((schedule, index) => (
                            <div
                              key={schedule.dayOfWeek}
                              className="flex items-center gap-4 p-4 border rounded-lg"
                            >
                              <div className="w-20 text-sm font-medium">
                                {dayNames[schedule.dayOfWeek]}
                              </div>

                              <div className="flex items-center gap-2">
                                <Label className="text-xs">Mở:</Label>
                                <div className="w-40">
                                  <CustomTimePicker
                                    value={timeToDate(schedule.open)}
                                    onValueChange={(date) => {
                                      // Nếu giờ mở mới >= giờ đóng hiện tại, reset giờ đóng
                                      const newOpenTime =
                                        dateToTimeString(date);
                                      const updatedHours = [
                                        ...formData.operatingHour,
                                      ];
                                      updatedHours[index] = {
                                        ...updatedHours[index],
                                        open: newOpenTime,
                                        // Reset close time nếu open time >= close time
                                        close:
                                          newOpenTime >= schedule.close
                                            ? ""
                                            : schedule.close,
                                      };
                                      setFormData({
                                        ...formData,
                                        operatingHour: updatedHours,
                                      });
                                    }}
                                    placeholder="Giờ mở cửa"
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <Label className="text-xs">Đóng:</Label>
                                <div className="w-40">
                                  <CustomTimePicker
                                    value={timeToDate(schedule.close)}
                                    onValueChange={(date) =>
                                      handleOperatingHourChange(
                                        index,
                                        "close",
                                        date
                                      )
                                    }
                                    placeholder="Giờ đóng cửa"
                                    disabled={!schedule.open} // Disable nếu chưa chọn giờ mở
                                    minTime={timeToDate(schedule.open)} // THÊM PROP NÀY
                                  />
                                </div>
                              </div>

                              {formErrors[`schedule_${index}`] && (
                                <p className="text-sm text-red-600">
                                  {formErrors[`schedule_${index}`]}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </TabsContent>

                    {/* Pricing/Policy tab - SỬA ĐỔI ĐỂ SỬ DỤNG Custom components */}
                    <TabsContent value="pricing" className="space-y-6 px-1">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">
                            Thêm chính sách đặc biệt
                          </CardTitle>
                          <p className="text-sm text-gray-600">
                            Thiết lập giá đặc biệt hoặc đánh dấu sân bận cho
                            thời gian cụ thể
                          </p>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Rule Type Selection */}
                          <div>
                            <Label className="text-sm font-medium">
                              Loại chính sách *
                            </Label>
                            <Select
                              value={policyForm.ruleType}
                              onValueChange={handleRuleTypeChange}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Object.values(RULE_TYPES).map((type) => (
                                  <SelectItem
                                    key={type.value}
                                    value={type.value}
                                  >
                                    <div>
                                      <div className="font-medium">
                                        {type.label}
                                      </div>
                                      <div className="text-xs text-gray-500">
                                        {type.description}
                                      </div>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Time Selection */}
                            <div>
                              <Label className="text-sm font-medium mb-2 block">
                                Giờ bắt đầu *
                              </Label>
                              <CustomTimePicker
                                value={policyForm.startTime}
                                onValueChange={(date) => {
                                  setPolicyForm({
                                    ...policyForm,
                                    startTime: date,
                                    // Reset endTime nếu nó nhỏ hơn hoặc bằng startTime mới
                                    endTime:
                                      policyForm.endTime &&
                                      date &&
                                      policyForm.endTime <= date
                                        ? undefined
                                        : policyForm.endTime,
                                  });
                                }}
                                placeholder="Chọn giờ bắt đầu"
                              />
                            </div>

                            <div>
                              <Label className="text-sm font-medium mb-2 block">
                                Giờ kết thúc *
                              </Label>
                              <CustomTimePicker
                                value={policyForm.endTime}
                                onValueChange={(date) => {
                                  setPolicyForm({
                                    ...policyForm,
                                    endTime: date,
                                  });
                                }}
                                placeholder="Chọn giờ kết thúc"
                                disabled={!policyForm.startTime} // Disable nếu chưa chọn giờ bắt đầu
                                minTime={policyForm.startTime} // THÊM PROP NÀY để giới hạn giờ tối thiểu
                              />
                            </div>

                            {/* Day/Date Selection based on rule type */}
                            {isWeeklyRule(policyForm.ruleType) && (
                              <div className="md:col-span-2">
                                <Label className="text-sm font-medium mb-2 block">
                                  Ngày trong tuần *
                                </Label>
                                <div className="grid grid-cols-4 gap-2">
                                  {dayNames.map((day, index) => (
                                    <div
                                      key={index}
                                      className="flex items-center space-x-2"
                                    >
                                      <Switch
                                        id={`day-${index}`}
                                        checked={policyForm.dayOfWeek.includes(
                                          index
                                        )}
                                        onCheckedChange={(checked) =>
                                          handleDayOfWeekChange(index, checked)
                                        }
                                      />
                                      <Label
                                        htmlFor={`day-${index}`}
                                        className="text-xs"
                                      >
                                        {day}
                                      </Label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {isSpecificDateRule(policyForm.ruleType) && (
                              <div>
                                <Label className="text-sm font-medium mb-2 block">
                                  Ngày cụ thể *
                                </Label>
                                <CustomDatePicker
                                  value={policyForm.date}
                                  onValueChange={(date) => {
                                    setPolicyForm({
                                      ...policyForm,
                                      date: date,
                                    });
                                  }}
                                  placeholder="Chọn ngày cụ thể"
                                  minDate={new Date()} // Không cho chọn ngày trong quá khứ
                                />
                              </div>
                            )}

                            {/* Price for pricing rules */}
                            {isPricingRule(policyForm.ruleType) && (
                              <div>
                                <Label className="text-sm font-medium mb-2 block">
                                  Giá (VNĐ) *
                                </Label>
                                <Input
                                  type="number"
                                  value={policyForm.price}
                                  onChange={(e) =>
                                    setPolicyForm({
                                      ...policyForm,
                                      price: e.target.value,
                                    })
                                  }
                                  placeholder="Nhập giá đặc biệt"
                                />
                              </div>
                            )}

                            {/* Status for busy rules */}
                            {isBusyRule(policyForm.ruleType) && (
                              <div>
                                <Label className="text-sm font-medium mb-2 block">
                                  Trạng thái *
                                </Label>
                                <Select
                                  value={policyForm.status}
                                  onValueChange={(value) =>
                                    setPolicyForm({
                                      ...policyForm,
                                      status: value,
                                    })
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Chọn trạng thái" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {Object.values(BUSY_STATUSES).map(
                                      (status) => (
                                        <SelectItem
                                          key={status.value}
                                          value={status.value}
                                        >
                                          {status.label}
                                        </SelectItem>
                                      )
                                    )}
                                  </SelectContent>
                                </Select>
                              </div>
                            )}

                            {/* Validity Period - CHỈ HIỆN KHI LÀ WEEKLY RULE */}
                            {isWeeklyRule(policyForm.ruleType) && (
                              <>
                                <div>
                                  <Label className="text-sm font-medium mb-2 block">
                                    Hiệu lực từ ngày
                                  </Label>
                                  <CustomDatePicker
                                    value={policyForm.validFrom}
                                    onValueChange={(date) => {
                                      setPolicyForm({
                                        ...policyForm,
                                        validFrom: date,
                                      });
                                    }}
                                    placeholder="Chọn ngày bắt đầu"
                                    minDate={new Date()} // THÊM DÒNG NÀY
                                  />
                                </div>

                                <div>
                                  <Label className="text-sm font-medium mb-2 block">
                                    Hiệu lực đến ngày (tùy chọn)
                                  </Label>
                                  <CustomDatePicker
                                    value={policyForm.validTo}
                                    onValueChange={(date) => {
                                      setPolicyForm({
                                        ...policyForm,
                                        validTo: date,
                                      });
                                    }}
                                    placeholder="Chọn ngày kết thúc"
                                    minDate={policyForm.validFrom || new Date()} // GIỮ NGUYÊN
                                  />
                                </div>
                              </>
                            )}

                            {/* Reason */}
                            <div className="md:col-span-2">
                              <Label className="text-sm font-medium mb-2 block">
                                Lý do/Ghi chú (tùy chọn)
                              </Label>
                              <Textarea
                                value={policyForm.reason}
                                onChange={(e) =>
                                  setPolicyForm({
                                    ...policyForm,
                                    reason: e.target.value,
                                  })
                                }
                                placeholder="Nhập lý do hoặc ghi chú..."
                                rows={2}
                              />
                            </div>
                          </div>

                          <Button onClick={handleAddPolicy} className="w-full">
                            <IconPlus size={16} className="mr-2" />
                            Thêm chính sách
                          </Button>
                        </CardContent>
                      </Card>

                      {/* Display added policies */}
                      {timeSlotPolicies.length > 0 && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-lg">
                              Chính sách đã thêm ({timeSlotPolicies.length})
                              {policiesToDelete.length > 0 && (
                                <span className="text-sm font-normal text-red-500 ml-2">
                                  ({policiesToDelete.length} sẽ bị xóa khi cập
                                  nhật)
                                </span>
                              )}
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              {timeSlotPolicies.map((policy) => {
                                const {
                                  ruleInfo,
                                  timeDisplay,
                                  dateDisplay,
                                  mainInfo,
                                } = getPolicyDisplayInfo(policy);

                                return (
                                  <div
                                    key={policy.id}
                                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                                  >
                                    <div className="flex items-center gap-4">
                                      <div className="flex items-center gap-2">
                                        {isPricingRule(policy.ruleType) ? (
                                          <IconCurrency
                                            size={16}
                                            className="text-green-600"
                                          />
                                        ) : (
                                          <IconAlertTriangle
                                            size={16}
                                            className="text-orange-600"
                                          />
                                        )}
                                        <Badge
                                          variant="outline"
                                          className={
                                            isPricingRule(policy.ruleType)
                                              ? "border-green-200 text-green-800"
                                              : "border-orange-200 text-orange-800"
                                          }
                                        >
                                          {ruleInfo.label}
                                        </Badge>
                                      </div>

                                      <div className="text-sm">
                                        <div className="font-medium">
                                          {dateDisplay}
                                        </div>
                                        <div className="text-gray-600">
                                          {timeDisplay}
                                        </div>
                                      </div>

                                      <div className="text-sm font-medium text-gray-900">
                                        {mainInfo}
                                      </div>

                                      {policy.reason && (
                                        <div className="text-xs text-gray-500 max-w-xs truncate">
                                          {policy.reason}
                                        </div>
                                      )}

                                      <div className="text-xs text-gray-400">
                                        {policy.validFrom && (
                                          <div>
                                            Từ{" "}
                                            {new Date(
                                              policy.validFrom
                                            ).toLocaleDateString("vi-VN")}
                                            {policy.validTo && (
                                              <>
                                                {" "}
                                                đến{" "}
                                                {new Date(
                                                  policy.validTo
                                                ).toLocaleDateString("vi-VN")}
                                              </>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        handleRemovePolicy(policy.id)
                                      }
                                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                      <IconX size={14} />
                                    </Button>
                                  </div>
                                );
                              })}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </TabsContent>
                  </Tabs>
                </div>

                <DialogFooter className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    onClick={handleSubmit}
                    className="flex-1"
                  >
                    {isSubmitting ? (
                      <>
                        <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang xử lý...
                      </>
                    ) : editingItem ? (
                      "Cập nhật"
                    ) : (
                      "Tạo mới"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Cards section */}
        <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {filteredCourts.length > 0 ? (
              filteredCourts.map((item) => (
                <Card
                  key={item._id}
                  className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02] border-gray-300 p-4"
                >
                  <div className="px-1">
                    {/* Header section */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-blue-200 rounded-full flex items-center justify-center">
                          <img src={item.courtTypeId.imageIcon} alt="" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-medium truncate text-gray-900">
                            {item.name}
                          </h3>
                        </div>
                      </div>

                      <Badge className="text-xs px-1.5 py-0.5 bg-green-100 text-green-800">
                        <IconCheck size={10} />
                      </Badge>
                    </div>

                    {/* Content section */}
                    <div className="space-y-1 mb-3">
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <IconBuilding size={12} />
                        <span className="truncate">
                          {item.courtTypeId?.name || "N/A"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <IconCoin size={12} />
                        <span>{item.defaultPrice?.toLocaleString()} VNĐ</span>
                      </div>

                      <div className="text-xs text-gray-500">
                        {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(item)}
                        className="flex-1 h-7 text-xs px-2 border-gray-300"
                      >
                        <IconEdit size={12} />
                        <span className="hidden sm:inline ml-1">Sửa</span>
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleDeleteClick(item)}
                        className="flex-1 h-7 text-xs px-2 bg-black hover:bg-gray-900 text-white"
                      >
                        <IconTrash size={12} stroke={2} />
                        <span className="hidden sm:inline ml-1">Xóa</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <div className="col-span-full">
                <Card className="text-center py-16">
                  <CardContent>
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <IconBuilding size={24} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {searchTerm || typeFilter !== "all"
                        ? "Không tìm thấy kết quả"
                        : "Chưa có sân nào"}
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                      {searchTerm || typeFilter !== "all"
                        ? "Không tìm thấy sân nào phù hợp với điều kiện tìm kiếm. Hãy thử thay đổi từ khóa hoặc bộ lọc."
                        : "Hãy thêm sân đầu tiên để bắt đầu quản lý sân của bạn."}
                    </p>
                    {!searchTerm && typeFilter === "all" && (
                      <Button onClick={handleOpenDialog} size="lg">
                        <IconPlus size={18} className="mr-2" />
                        Thêm sân đầu tiên
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        {filteredCourts.length > 0 && (
          <div className="p-4 flex-shrink-0">
            <div className="text-center">
              <div className="inline-flex items-center gap-4 text-sm text-gray-600 bg-white px-4 py-2 rounded-lg shadow">
                <span>
                  Hiển thị <strong>{filteredCourts.length}</strong> trên tổng số{" "}
                  <strong>{courts.length}</strong> sân
                </span>
                {(searchTerm || typeFilter !== "all") && (
                  <Badge variant="outline">
                    {searchTerm && `Từ khóa: "${searchTerm}"`}
                    {searchTerm && typeFilter !== "all" && " | "}
                    {typeFilter !== "all" &&
                      `Loại: ${
                        courtTypes.find((ct) => ct._id === typeFilter)?.name ||
                        "N/A"
                      }`}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <AlertDialog
        open={deleteDialog.isOpen}
        onOpenChange={(open) => setDeleteDialog({ isOpen: open, item: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa sân</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa sân{" "}
              <span className="font-semibold text-gray-900">
                "{deleteDialog.item?.name}"
              </span>
              ? Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
              className="bg-black"
            >
              {deleteMutation.isPending ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang xóa...
                </>
              ) : (
                "Xóa"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
