import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { toast } from "sonner";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconUser,
  IconRefresh,
  IconLoader2,
  IconMail,
  IconPhone,
  IconShield,
  IconShieldCheck,
  IconShieldX,
  IconStar,
} from "@tabler/icons-react";
import {
  useCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  useUpdateCustomerStatus,
} from "@/hooks/useCustomer";
import Loading from "@/components/Loading";
import FileUploadDropzone from "@/components/UiLayout/FileUpLoadDropZone";

export default function AdminManageCustomer() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [trustPointFilter, setTrustPointFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    status: "active",
    trustPoint: 100,
  });
  const [formErrors, setFormErrors] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    item: null,
  });

  const {
    data: customersResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useCustomers();

  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();
  const updateStatusMutation = useUpdateCustomerStatus();

  const customers = customersResponse?.data || [];
  const filteredCustomers = useMemo(() => {
    return customers.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.phone && item.phone.includes(searchTerm));

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const matchesTrustPoint = (() => {
        if (trustPointFilter === "all") return true;
        if (trustPointFilter === "high") return item.trustPoint >= 85;
        if (trustPointFilter === "medium")
          return item.trustPoint >= 75 && item.trustPoint < 85;
        if (trustPointFilter === "low") return item.trustPoint < 75;
        return true;
      })();

      return matchesSearch && matchesStatus && matchesTrustPoint;
    });
  }, [customers, searchTerm, statusFilter, trustPointFilter]);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Tên là bắt buộc";
    }

    if (!formData.email.trim()) {
      errors.email = "Email là bắt buộc";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email không hợp lệ";
    }

    if (!editingItem && !formData.password.trim()) {
      errors.password = "Mật khẩu là bắt buộc";
    }

    if (!editingItem && formData.password && formData.password.length < 6) {
      errors.password = "Mật khẩu phải có ít nhất 6 ký tự";
    }

    if (!formData.phone.trim()) {
      errors.phone = "Số điện thoại là bắt buộc";
    }

    // Chỉ validate trustPoint khi đang sửa
    if (editingItem && (formData.trustPoint < 0 || formData.trustPoint > 100)) {
      errors.trustPoint = "Điểm uy tín phải từ 0 đến 100";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại thông tin");
      return;
    }

    try {
      const submitData = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      };

      if (!editingItem) {
        submitData.password = formData.password;
        // Không gửi trustPoint khi tạo mới - backend sẽ dùng default value
      } else {
        submitData.status = formData.status;
        submitData.trustPoint = Number(formData.trustPoint);
      }

      if (uploadedFiles.length > 0) {
        submitData.imageFile = uploadedFiles[0];
      }

      if (editingItem) {
        await updateMutation.mutateAsync({
          id: editingItem._id,
          data: submitData,
        });
        toast.success("Cập nhật khách hàng thành công!");
      } else {
        await createMutation.mutateAsync(submitData);
        toast.success("Tạo khách hàng thành công!");
      }

      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Submit error:", error);
      toast.error(error.message || "Có lỗi xảy ra");
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      email: item.email,
      password: "",
      phone: item.phone || "",
      status: item.status,
      trustPoint: item.trustPoint || 100,
    });
    setUploadedFiles([]);
    setFormErrors({});
    setIsDialogOpen(true);
  };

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
      toast.success("Xóa khách hàng thành công!");
      setDeleteDialog({ isOpen: false, item: null });
    } catch (error) {
      console.error("Delete error:", error);
      toast.error(error.message || "Không thể xóa khách hàng");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
      phone: "",
      status: "active",
      trustPoint: 100,
    });
    setEditingItem(null);
    setFormErrors({});
    setUploadedFiles([]);
  };

  const handleOpenDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700 border-green-200";
      case "warning":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "banned":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "active":
        return <IconShieldCheck size={10} />;
      case "warning":
        return <IconShield size={10} />;
      case "banned":
        return <IconShieldX size={10} />;
      default:
        return <IconShield size={10} />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "active":
        return "Hoạt động";
      case "warning":
        return "Cảnh báo";
      case "banned":
        return "Bị cấm";
      default:
        return "Không xác định";
    }
  };

  const getTrustPointColor = (trustPoint) => {
    if (trustPoint >= 85) return "bg-green-100 text-green-700 border-green-200";
    if (trustPoint >= 75)
      return "bg-yellow-100 text-yellow-700 border-yellow-200";
    return "bg-red-100 text-red-700 border-red-200";
  };

  const getTrustPointText = (filter) => {
    switch (filter) {
      case "high":
        return "Cao (≥85)";
      case "medium":
        return "Trung bình (75-84)";
      case "low":
        return "Thấp (<75)";
      default:
        return "Tất cả điểm";
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconUser size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu
          </h3>
          <p className="text-gray-600 mb-4">
            {error?.response?.data?.message ||
              "Đã xảy ra lỗi khi tải danh sách khách hàng"}
          </p>
          <Button onClick={() => refetch()} className="flex items-center gap-2">
            <IconRefresh size={16} />
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-2">
      <div className=" h-full flex flex-col">
        <div className="p-4 flex-shrink-0">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <IconSearch
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <Input
                placeholder="Tìm kiếm theo tên, email, số điện thoại..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-400 bg-white shadow-xl"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full lg:w-48 border-gray-400 bg-white shadow-xl">
                <SelectValue placeholder="Lọc theo trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="active">Hoạt động</SelectItem>
                <SelectItem value="warning">Cảnh báo</SelectItem>
                <SelectItem value="banned">Bị cấm</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={trustPointFilter}
              onValueChange={setTrustPointFilter}
            >
              <SelectTrigger className="w-full lg:w-48 border-gray-400 bg-white shadow-xl">
                <SelectValue placeholder="Lọc theo điểm uy tín" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả điểm</SelectItem>
                <SelectItem value="high">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>Cao (≥85)</span>
                  </div>
                </SelectItem>
                <SelectItem value="medium">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span>Trung bình (75-84)</span>
                  </div>
                </SelectItem>
                <SelectItem value="low">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span>Thấp (&lt;75)</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <Button
                onClick={handleOpenDialog}
                className="flex items-center gap-2 shrink-0 shadow-xl"
              >
                <IconPlus size={20} />
                Thêm khách hàng
              </Button>

              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem
                      ? "Sửa thông tin khách hàng"
                      : "Thêm khách hàng mới"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingItem
                      ? "Cập nhật thông tin khách hàng hiện tại"
                      : "Thêm khách hàng mới vào hệ thống"}
                  </DialogDescription>
                </DialogHeader>

                <div className="overflow-y-auto scrollbar-hide max-h-[calc(90vh-200px)]">
                  <form onSubmit={handleSubmit} className="space-y-6 px-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name" className="text-base font-medium">
                          Tên khách hàng *
                        </Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              name: e.target.value,
                            })
                          }
                          placeholder="Nhập tên khách hàng"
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
                          htmlFor="email"
                          className="text-base font-medium"
                        >
                          Email *
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          placeholder="Nhập email"
                          className={`mt-1 ${
                            formErrors.email ? "border-red-300" : ""
                          }`}
                        />
                        {formErrors.email && (
                          <p className="text-sm text-red-600 mt-1">
                            {formErrors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {!editingItem && (
                        <div>
                          <Label
                            htmlFor="password"
                            className="text-base font-medium"
                          >
                            Mật khẩu *
                          </Label>
                          <Input
                            id="password"
                            type="password"
                            value={formData.password}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                password: e.target.value,
                              })
                            }
                            placeholder="Nhập mật khẩu"
                            className={`mt-1 ${
                              formErrors.password ? "border-red-300" : ""
                            }`}
                          />
                          {formErrors.password && (
                            <p className="text-sm text-red-600 mt-1">
                              {formErrors.password}
                            </p>
                          )}
                        </div>
                      )}

                      {editingItem && (
                        <div>
                          <Label
                            htmlFor="status"
                            className="text-base font-medium"
                          >
                            Trạng thái *
                          </Label>
                          <Select
                            value={formData.status}
                            onValueChange={(value) =>
                              setFormData({ ...formData, status: value })
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Chọn trạng thái" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">
                                <div className="flex items-center gap-2">
                                  <IconShieldCheck
                                    size={16}
                                    className="text-green-600"
                                  />
                                  <span>Hoạt động</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="warning">
                                <div className="flex items-center gap-2">
                                  <IconShield
                                    size={16}
                                    className="text-yellow-600"
                                  />
                                  <span>Cảnh báo</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="banned">
                                <div className="flex items-center gap-2">
                                  <IconShieldX
                                    size={16}
                                    className="text-red-600"
                                  />
                                  <span>Bị cấm</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div>
                        <Label
                          htmlFor="phone"
                          className="text-base font-medium"
                        >
                          Số điện thoại *
                        </Label>
                        <Input
                          id="phone"
                          value={formData.phone}
                          onChange={(e) =>
                            setFormData({ ...formData, phone: e.target.value })
                          }
                          placeholder="Nhập số điện thoại"
                          className={`mt-1 ${
                            formErrors.phone ? "border-red-300" : ""
                          }`}
                        />
                        {formErrors.phone && (
                          <p className="text-sm text-red-600 mt-1">
                            {formErrors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Chỉ hiển thị trustPoint khi đang sửa */}
                    {editingItem && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label
                            htmlFor="trustPoint"
                            className="text-base font-medium"
                          >
                            Điểm uy tín *
                          </Label>
                          <Input
                            id="trustPoint"
                            type="number"
                            min="0"
                            max="100"
                            value={formData.trustPoint}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                trustPoint: Number(e.target.value),
                              })
                            }
                            placeholder="Nhập điểm uy tín (0-100)"
                            className={`mt-1 ${
                              formErrors.trustPoint ? "border-red-300" : ""
                            }`}
                          />
                          {formErrors.trustPoint && (
                            <p className="text-sm text-red-600 mt-1">
                              {formErrors.trustPoint}
                            </p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Điểm uy tín từ 0 đến 100. Cao (≥85), Trung bình
                            (75-84), Thấp (&lt;75)
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-4">
                      {editingItem?.avatarImage &&
                        uploadedFiles.length === 0 && (
                          <div className="space-y-2">
                            <Label className="text-base font-medium">
                              Avatar hiện tại:
                            </Label>
                            <div className="relative inline-block">
                              <img
                                src={editingItem.avatarImage}
                                alt="Current avatar"
                                className="w-20 h-20 object-cover rounded-full border border-gray-300"
                              />
                            </div>
                          </div>
                        )}

                      <div className="space-y-2">
                        <Label className="text-base font-medium">
                          {editingItem?.avatarImage &&
                          uploadedFiles.length === 0
                            ? "Chọn avatar mới:"
                            : "Chọn avatar:"}
                        </Label>

                        <FileUploadDropzone
                          onFilesChange={setUploadedFiles}
                          maxFiles={1}
                          accept="image/*"
                        />

                        <p className="text-xs text-gray-500 mt-1">
                          Ảnh sẽ được tự động tối ưu hóa và resize phù hợp
                        </p>
                      </div>
                    </div>
                  </form>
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

        <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((item) => (
                <Card
                  key={item._id}
                  className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02] border-gray-300 p-4"
                >
                  <div className="px-1">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {item.avatarImage ? (
                          <img
                            src={item.avatarImage}
                            alt={item.name}
                            className="w-8 h-8 object-cover rounded-full border"
                            onError={(e) => {
                              e.target.style.display = "none";
                              e.target.nextSibling.style.display = "flex";
                            }}
                          />
                        ) : null}
                        <div
                          className={`w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center ${
                            item.avatarImage ? "hidden" : ""
                          }`}
                        >
                          <IconUser
                            size={14}
                            className="text-blue-800"
                            stroke={1.5}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-medium truncate text-gray-900">
                            {item.name}
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <Badge
                          className={`text-xs px-1.5 py-0.5 ${getStatusColor(
                            item.status
                          )}`}
                        >
                          {getStatusIcon(item.status)}
                        </Badge>
                        <Badge
                          className={`text-xs px-1.5 py-0.5 ${getTrustPointColor(
                            item.trustPoint || 100
                          )}`}
                        >
                          <IconStar size={10} />
                          <span className="ml-1">{item.trustPoint || 100}</span>
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-1 mb-3">
                      <div className="flex items-center gap-1.5 text-xs text-gray-600">
                        <IconMail size={12} />
                        <span className="truncate">{item.email}</span>
                      </div>

                      {item.phone && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <IconPhone size={12} />
                          <span>{item.phone}</span>
                        </div>
                      )}

                      <div className="text-xs text-gray-500">
                        {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                      </div>
                    </div>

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
                      <IconUser size={24} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {searchTerm ||
                      statusFilter !== "all" ||
                      trustPointFilter !== "all"
                        ? "Không tìm thấy kết quả"
                        : "Chưa có khách hàng nào"}
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                      {searchTerm ||
                      statusFilter !== "all" ||
                      trustPointFilter !== "all"
                        ? "Không tìm thấy khách hàng nào phù hợp với điều kiện tìm kiếm. Hãy thử thay đổi từ khóa hoặc bộ lọc."
                        : "Hãy thêm khách hàng đầu tiên để bắt đầu quản lý hệ thống của bạn."}
                    </p>
                    {!searchTerm &&
                      statusFilter === "all" &&
                      trustPointFilter === "all" && (
                        <Button onClick={handleOpenDialog} size="lg">
                          <IconPlus size={18} className="mr-2" />
                          Thêm khách hàng đầu tiên
                        </Button>
                      )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>

        {filteredCustomers.length > 0 && (
          <div className="p-4 flex-shrink-0">
            <div className="text-center">
              <div className="inline-flex items-center gap-4 text-sm text-gray-600 bg-white px-4 py-2 rounded-lg shadow">
                <span>
                  Hiển thị <strong>{filteredCustomers.length}</strong> trên tổng
                  số <strong>{customers.length}</strong> khách hàng
                </span>
                {(searchTerm ||
                  statusFilter !== "all" ||
                  trustPointFilter !== "all") && (
                  <Badge variant="outline">
                    {searchTerm && `Từ khóa: "${searchTerm}"`}
                    {searchTerm &&
                      (statusFilter !== "all" || trustPointFilter !== "all") &&
                      " | "}
                    {statusFilter !== "all" &&
                      `Trạng thái: ${getStatusText(statusFilter)}`}
                    {statusFilter !== "all" &&
                      trustPointFilter !== "all" &&
                      " | "}
                    {trustPointFilter !== "all" &&
                      `Điểm uy tín: ${getTrustPointText(trustPointFilter)}`}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <AlertDialog
        open={deleteDialog.isOpen}
        onOpenChange={(open) => setDeleteDialog({ isOpen: open, item: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa khách hàng</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa khách hàng{" "}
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
