import { useState, useMemo } from "react";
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
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconPackage,
  IconCategory,
  IconLoader2,
  IconCheck,
  IconX,
  IconList,
  IconRefresh,
} from "@tabler/icons-react";
import {
  useServiceCategoriesBySportCenter,
  useCreateServiceCategory,
  useUpdateServiceCategory,
  useDeleteServiceCategory,
} from "@/hooks/useServiceCategory";
import {
  useServices,
  useCreateService,
  useUpdateService,
  useDeleteService,
} from "@/hooks/useService";
import { useSportCenters } from "@/hooks/useSportCenter";
import { useOwnerStore } from "@/store/OwnerStore";
import Loading from "@/components/Loading";
import FileUploadDropzone from "@/components/UiLayout/FileUpLoadDropZone";

export default function ManageService() {
  const { user } = useOwnerStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSportCenter, setSelectedSportCenter] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [serviceDialog, setServiceDialog] = useState({
    isOpen: false,
    editing: null,
  });
  const [categoryDialog, setCategoryDialog] = useState({
    isOpen: false,
  });
  const [updateCategoryDialog, setUpdateCategoryDialog] = useState({
    isOpen: false,
  });
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    item: null,
    type: "",
  });

  const [serviceForm, setServiceForm] = useState({
    serviceCategoryId: "",
    name: "",
    attribute: "",
    price: "",
    quantity: "",
    status: "active",
    description: "",
  });

  const [categoryForm, setCategoryForm] = useState({
    name: "",
  });

  const [tempCategories, setTempCategories] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const {
    data: sportCentersResponse,
    isLoading: sportCentersLoading,
    isError: sportCentersError,
    error: sportCentersErrorDetail,
    refetch: refetchSportCenters,
  } = useSportCenters();

  const {
    data: categoriesResponse,
    isLoading: categoriesLoading,
    isError: categoriesError,
    error: categoriesErrorDetail,
    refetch: refetchCategories,
  } = useServiceCategoriesBySportCenter(
    selectedSportCenter || sportCentersResponse?.data?.[0]?._id
  );

  const {
    data: servicesResponse,
    isLoading: servicesLoading,
    isError: servicesError,
    error: servicesErrorDetail,
    refetch: refetchServices,
  } = useServices();

  const createServiceMutation = useCreateService();
  const updateServiceMutation = useUpdateService();
  const deleteServiceMutation = useDeleteService();

  const createCategoryMutation = useCreateServiceCategory();
  const updateCategoryMutation = useUpdateServiceCategory();
  const deleteCategoryMutation = useDeleteServiceCategory();

  const sportCenters = sportCentersResponse?.data || [];
  const categories = categoriesResponse?.data || [];
  const allServices = servicesResponse?.data || [];

  const currentSportCenterId = selectedSportCenter || sportCenters[0]?._id;

  const services = useMemo(() => {
    if (!currentSportCenterId) return [];
    return allServices.filter(
      (service) =>
        service.serviceCategoryId?.sportCenterId?._id === currentSportCenterId
    );
  }, [allServices, currentSportCenterId]);

  const filteredServices = useMemo(() => {
    let filtered = services.filter((item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (selectedCategory !== "all") {
      filtered = filtered.filter(
        (service) => service.serviceCategoryId?._id === selectedCategory
      );
    }

    return filtered;
  }, [services, searchTerm, selectedCategory]);

  const validateServiceForm = () => {
    const errors = {};
    if (!serviceForm.serviceCategoryId)
      errors.serviceCategoryId = "Danh mục là bắt buộc";
    if (!serviceForm.name.trim()) errors.name = "Tên dịch vụ là bắt buộc";
    if (!serviceForm.price || parseFloat(serviceForm.price) <= 0) {
      errors.price = "Giá phải lớn hơn 0";
    }
    if (!serviceForm.quantity || parseInt(serviceForm.quantity) < 0) {
      errors.quantity = "Số lượng không được âm";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateCategoryForm = () => {
    const errors = {};
    if (!categoryForm.name.trim()) {
      errors.name = "Tên danh mục là bắt buộc";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    if (!validateServiceForm()) return;

    try {
      const submitData = {
        serviceCategoryId: serviceForm.serviceCategoryId,
        name: serviceForm.name.trim(),
        attribute: serviceForm.attribute.trim(),
        price: parseFloat(serviceForm.price),
        quantity: parseInt(serviceForm.quantity),
        status: serviceForm.status,
        description: serviceForm.description.trim(),
      };

      if (uploadedFiles.length > 0) {
        submitData.imageFile = uploadedFiles[0];
      }

      if (serviceDialog.editing) {
        await updateServiceMutation.mutateAsync({
          id: serviceDialog.editing._id,
          data: submitData,
        });
      } else {
        await createServiceMutation.mutateAsync(submitData);
      }

      resetServiceForm();
      setServiceDialog({ isOpen: false, editing: null });
    } catch (error) {
      console.error("Submit error:", error);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!validateCategoryForm()) return;

    try {
      await createCategoryMutation.mutateAsync({
        name: categoryForm.name.trim(),
        sportCenterId: currentSportCenterId,
      });

      setCategoryForm({ name: "" });
      setCategoryDialog({ isOpen: false });
      setFormErrors({});
    } catch (error) {
      console.error("Create category error:", error);
    }
  };

  const handleUpdateCategories = async () => {
    try {
      const hasDeletions = tempCategories.some((cat) => cat.isDeleted);
      const deletedIds = tempCategories
        .filter((cat) => cat.isDeleted)
        .map((cat) => cat._id);

      for (const category of tempCategories) {
        if (category.isDeleted) {
          await deleteCategoryMutation.mutateAsync(category._id);
        } else if (category.isUpdated) {
          await updateCategoryMutation.mutateAsync({
            id: category._id,
            data: { name: category.name },
          });
        }
      }

      // Kiểm tra nếu category đang chọn bị xóa thì reset về "all"
      if (deletedIds.includes(selectedCategory)) {
        setSelectedCategory("all");
      }

      setUpdateCategoryDialog({ isOpen: false });
      setTempCategories([]);

      // Nếu có bất kỳ danh mục nào bị xóa, refresh cả danh mục và dịch vụ
      if (hasDeletions) {
        await Promise.all([refetchCategories(), refetchServices()]);
      } else {
        // Nếu chỉ cập nhật tên, chỉ cần refresh danh mục
        await refetchCategories();
      }
    } catch (error) {
      console.error("Update categories error:", error);
      toast.error(error.response?.data?.message || "Không thể cập nhật danh mục");
    }
  };

  const handleEditService = (service) => {
    setServiceForm({
      serviceCategoryId: service.serviceCategoryId?._id || "",
      name: service.name,
      attribute: service.attribute || "",
      price: service.price.toString(),
      quantity: service.quantity.toString(),
      status: service.status,
      description: service.description || "",
    });
    setUploadedFiles([]);
    setServiceDialog({ isOpen: true, editing: service });
    setFormErrors({});
  };

  const handleDeleteClick = (item, type) => {
    setDeleteDialog({ isOpen: true, item, type });
  };

  const handleDeleteCategoryClick = (category) => {
    // Đếm số lượng dịch vụ thuộc danh mục này để hiển thị trong cảnh báo
    const relatedServicesCount = services.filter(
      (s) => s.serviceCategoryId?._id === category._id
    ).length;

    setDeleteDialog({
      isOpen: true,
      item: { ...category, relatedServicesCount },
      type: "category",
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.item) return;

    try {
      if (deleteDialog.type === "service") {
        await deleteServiceMutation.mutateAsync(deleteDialog.item._id);
        // Chỉ cần fetch lại dịch vụ khi xóa một dịch vụ
        refetchServices();
      } else if (deleteDialog.type === "category") {
        await deleteCategoryMutation.mutateAsync(deleteDialog.item._id);

        // Đặt lại category đang chọn về "all" nếu category vừa bị xóa đang được chọn
        if (selectedCategory === deleteDialog.item._id) {
          setSelectedCategory("all");
        }

        // Cập nhật lại cả danh mục và dịch vụ
        await Promise.all([
          refetchCategories(),
          refetchServices(),
        ]);
      }

      setDeleteDialog({ isOpen: false, item: null, type: "" });
      toast.success(
        deleteDialog.type === "service"
          ? "Đã xóa dịch vụ thành công"
          : "Đã xóa danh mục dịch vụ và các dịch vụ liên quan"
      );
    } catch (error) {
      console.error("Delete error:", error);
      toast.error(
        error.response?.data?.message ||
          `Không thể xóa ${
            deleteDialog.type === "service" ? "dịch vụ" : "danh mục dịch vụ"
          }`
      );
    }
  };

  const resetServiceForm = () => {
    setServiceForm({
      serviceCategoryId: "",
      name: "",
      attribute: "",
      price: "",
      quantity: "",
      status: "active",
      description: "",
    });
    setUploadedFiles([]);
    setFormErrors({});
  };

  const handleOpenServiceDialog = () => {
    resetServiceForm();
    setServiceDialog({ isOpen: true, editing: null });
  };

  const handleOpenUpdateCategoryDialog = () => {
    setTempCategories(
      categories.map((cat) => ({
        ...cat,
        isUpdated: false,
        isDeleted: false,
      }))
    );
    setUpdateCategoryDialog({ isOpen: true });
  };

  const updateTempCategory = (id, newName) => {
    setTempCategories((prev) =>
      prev.map((cat) =>
        cat._id === id ? { ...cat, name: newName, isUpdated: true } : cat
      )
    );
  };

  const deleteTempCategory = (id) => {
    // Tìm category để đếm số dịch vụ liên quan
    const category = categories.find((cat) => cat._id === id);
    const relatedServicesCount = services.filter(
      (s) => s.serviceCategoryId?._id === id
    ).length;

    if (relatedServicesCount > 0) {
      // Hiển thị dialog xác nhận
      setDeleteDialog({
        isOpen: true,
        item: { ...category, relatedServicesCount, isTemp: true },
        type: "category",
      });
    } else {
      // Nếu không có dịch vụ liên quan, đánh dấu xóa luôn
      setTempCategories((prev) =>
        prev.map((cat) => (cat._id === id ? { ...cat, isDeleted: true } : cat))
      );
    }
  };

  // 4. Thêm hàm xử lý sau khi xác nhận xóa danh mục tạm
  const handleTempCategoryDeleteConfirm = () => {
    if (
      !deleteDialog.item ||
      deleteDialog.type !== "category" ||
      !deleteDialog.item.isTemp
    )
      return;

    setTempCategories((prev) =>
      prev.map((cat) =>
        cat._id === deleteDialog.item._id ? { ...cat, isDeleted: true } : cat
      )
    );

    setDeleteDialog({ isOpen: false, item: null, type: "" });
  };

  const isSubmitting =
    createServiceMutation.isPending ||
    updateServiceMutation.isPending ||
    createCategoryMutation.isPending ||
    updateCategoryMutation.isPending ||
    deleteCategoryMutation.isPending;

  if (categoriesLoading || servicesLoading || sportCentersLoading) {
    return <Loading />;
  }

  if (sportCentersError || categoriesError || servicesError) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconPackage size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu
          </h3>
          <p className="text-gray-600 mb-4">
            {sportCentersErrorDetail?.response?.data?.message ||
              categoriesErrorDetail?.response?.data?.message ||
              servicesErrorDetail?.response?.data?.message ||
              "Đã xảy ra lỗi khi tải dữ liệu"}
          </p>
          <Button
            onClick={() => {
              refetchSportCenters();
              refetchCategories();
              refetchServices();
            }}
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
          {sportCenters.length > 1 && (
            <div className="mb-4 max-w-sm">
              <Label className="text-base font-medium">
                Chọn trung tâm thể thao:
              </Label>
              <Select
                value={selectedSportCenter || sportCenters[0]?._id}
                onValueChange={setSelectedSportCenter}
              >
                <SelectTrigger className="mt-1 border-gray-400 bg-white shadow-xl">
                  <SelectValue placeholder="Chọn trung tâm" />
                </SelectTrigger>
                <SelectContent>
                  {sportCenters.map((center) => (
                    <SelectItem key={center._id} value={center._id}>
                      {center.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex gap-4 items-center">
            <div className="relative flex-1">
              <IconSearch
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <Input
                placeholder="Tìm kiếm dịch vụ theo tên..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-400 bg-white shadow-xl"
              />
            </div>

            <Dialog
              open={serviceDialog.isOpen}
              onOpenChange={(open) =>
                setServiceDialog({ isOpen: open, editing: null })
              }
            >
              <Button
                onClick={handleOpenServiceDialog}
                className="flex items-center gap-2 shrink-0 shadow-xl"
              >
                <IconPlus size={20} />
                Thêm dịch vụ
              </Button>

              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden">
                <DialogHeader>
                  <DialogTitle>
                    {serviceDialog.editing ? "Sửa dịch vụ" : "Thêm dịch vụ mới"}
                  </DialogTitle>
                  <DialogDescription>
                    {serviceDialog.editing
                      ? "Cập nhật thông tin dịch vụ hiện tại"
                      : "Thêm dịch vụ mới vào hệ thống"}
                  </DialogDescription>
                </DialogHeader>

                <div className="overflow-y-auto scrollbar-hide max-h-[calc(90vh-200px)]">
                  <form
                    onSubmit={handleServiceSubmit}
                    className="space-y-6 px-1"
                  >
                    <div>
                      <Label className="text-base font-medium">
                        Danh mục dịch vụ *
                      </Label>
                      <Select
                        value={serviceForm.serviceCategoryId}
                        onValueChange={(value) =>
                          setServiceForm({
                            ...serviceForm,
                            serviceCategoryId: value,
                          })
                        }
                      >
                        <SelectTrigger
                          className={
                            formErrors.serviceCategoryId ? "border-red-300" : ""
                          }
                        >
                          <SelectValue placeholder="Chọn danh mục" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category._id} value={category._id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {formErrors.serviceCategoryId && (
                        <p className="text-sm text-red-600 mt-1">
                          {formErrors.serviceCategoryId}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-base font-medium">
                          Tên dịch vụ *
                        </Label>
                        <Input
                          value={serviceForm.name}
                          onChange={(e) =>
                            setServiceForm({
                              ...serviceForm,
                              name: e.target.value,
                            })
                          }
                          placeholder="Ví dụ: Nước suối"
                          className={formErrors.name ? "border-red-300" : ""}
                        />
                        {formErrors.name && (
                          <p className="text-sm text-red-600 mt-1">
                            {formErrors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label className="text-base font-medium">
                          Thuộc tính
                        </Label>
                        <Input
                          value={serviceForm.attribute}
                          onChange={(e) =>
                            setServiceForm({
                              ...serviceForm,
                              attribute: e.target.value,
                            })
                          }
                          placeholder="Ví dụ: 500ml"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label className="text-base font-medium">
                          Giá (VNĐ) *
                        </Label>
                        <Input
                          type="number"
                          value={serviceForm.price}
                          onChange={(e) =>
                            setServiceForm({
                              ...serviceForm,
                              price: e.target.value,
                            })
                          }
                          placeholder="50000"
                          className={formErrors.price ? "border-red-300" : ""}
                        />
                        {formErrors.price && (
                          <p className="text-sm text-red-600 mt-1">
                            {formErrors.price}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label className="text-base font-medium">
                          Số lượng *
                        </Label>
                        <Input
                          type="number"
                          value={serviceForm.quantity}
                          onChange={(e) =>
                            setServiceForm({
                              ...serviceForm,
                              quantity: e.target.value,
                            })
                          }
                          placeholder="100"
                          className={
                            formErrors.quantity ? "border-red-300" : ""
                          }
                        />
                        {formErrors.quantity && (
                          <p className="text-sm text-red-600 mt-1">
                            {formErrors.quantity}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label className="text-base font-medium">
                          Trạng thái
                        </Label>
                        <Select
                          value={serviceForm.status}
                          onValueChange={(value) =>
                            setServiceForm({ ...serviceForm, status: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Hoạt động</SelectItem>
                            <SelectItem value="inactive">
                              Không hoạt động
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      {serviceDialog.editing?.image &&
                        uploadedFiles.length === 0 && (
                          <div className="mb-4">
                            <Label className="text-base font-medium">
                              Ảnh hiện tại:
                            </Label>
                            <div className="mt-2">
                              <img
                                src={serviceDialog.editing.image}
                                alt="Current service"
                                className="w-20 h-20 object-cover rounded-lg border"
                              />
                            </div>
                          </div>
                        )}

                      <Label className="text-base font-medium">
                        {serviceDialog.editing?.image &&
                        uploadedFiles.length === 0
                          ? "Chọn ảnh mới:"
                          : "Chọn ảnh dịch vụ:"}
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

                    <div>
                      <Label className="text-base font-medium">Mô tả</Label>
                      <Textarea
                        value={serviceForm.description}
                        onChange={(e) =>
                          setServiceForm({
                            ...serviceForm,
                            description: e.target.value,
                          })
                        }
                        placeholder="Mô tả chi tiết về dịch vụ..."
                        rows={3}
                      />
                    </div>
                  </form>
                </div>

                <DialogFooter className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setServiceDialog({ isOpen: false, editing: null })
                    }
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    onClick={handleServiceSubmit}
                    className="flex-1"
                  >
                    {isSubmitting ? (
                      <>
                        <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang xử lý...
                      </>
                    ) : serviceDialog.editing ? (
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

        {/* Main content */}
        <div className="flex-1 overflow-hidden p-4">
          <div className="grid grid-cols-12 gap-6 h-full">
            {/* Sidebar danh mục */}
            <div className="col-span-2">
              <Card className="h-full flex flex-col">
                <CardHeader className="pb-4 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <IconCategory size={16} />
                      Danh mục
                    </CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      {categories.length}
                    </Badge>
                  </div>

                  <div className="flex gap-1">
                    <Dialog
                      open={categoryDialog.isOpen}
                      onOpenChange={(open) =>
                        setCategoryDialog({ isOpen: open })
                      }
                    >
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 text-xs px-2 h-7"
                        >
                          <IconPlus size={12} className="mr-1" />
                          Tạo
                        </Button>
                      </DialogTrigger>

                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>Tạo danh mục mới</DialogTitle>
                          <DialogDescription>
                            Thêm danh mục dịch vụ mới vào hệ thống
                          </DialogDescription>
                        </DialogHeader>

                        <form
                          onSubmit={handleCreateCategory}
                          className="space-y-4"
                        >
                          <div>
                            <Label className="text-base font-medium">
                              Tên danh mục *
                            </Label>
                            <Input
                              value={categoryForm.name}
                              onChange={(e) =>
                                setCategoryForm({ name: e.target.value })
                              }
                              placeholder="Ví dụ: Đồ uống"
                              className={
                                formErrors.name ? "border-red-300" : ""
                              }
                            />
                            {formErrors.name && (
                              <p className="text-sm text-red-600 mt-1">
                                {formErrors.name}
                              </p>
                            )}
                          </div>
                        </form>

                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCategoryDialog({ isOpen: false })}
                            disabled={isSubmitting}
                          >
                            Hủy
                          </Button>
                          <Button
                            onClick={handleCreateCategory}
                            disabled={isSubmitting}
                          >
                            {isSubmitting ? (
                              <>
                                <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                                Đang tạo...
                              </>
                            ) : (
                              "Tạo mới"
                            )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog
                      open={updateCategoryDialog.isOpen}
                      onOpenChange={(open) =>
                        setUpdateCategoryDialog({ isOpen: open })
                      }
                    >
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 text-xs px-2 h-7"
                          onClick={handleOpenUpdateCategoryDialog}
                        >
                          <IconEdit size={12} className="mr-1" />
                          Sửa
                        </Button>
                      </DialogTrigger>

                      <DialogContent className="sm:max-w-lg max-h-[80vh]">
                        <DialogHeader>
                          <DialogTitle>Cập nhật danh mục</DialogTitle>
                          <DialogDescription>
                            Chỉnh sửa hoặc xóa các danh mục hiện có
                          </DialogDescription>
                        </DialogHeader>

                        <div className="max-h-[400px] overflow-y-auto scrollbar-hide">
                          <div className="space-y-3">
                            {tempCategories.map((category) => (
                              <div
                                key={category._id}
                                className={`flex items-center gap-2 p-3 border rounded-lg ${
                                  category.isDeleted
                                    ? "bg-red-50 border-red-200"
                                    : "bg-white border-gray-200"
                                }`}
                              >
                                <div className="flex-1">
                                  <Input
                                    value={category.name}
                                    onChange={(e) =>
                                      updateTempCategory(
                                        category._id,
                                        e.target.value
                                      )
                                    }
                                    disabled={category.isDeleted}
                                    className={
                                      category.isDeleted ? "text-gray-400" : ""
                                    }
                                  />
                                </div>

                                {category.isDeleted ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      restoreTempCategory(category._id)
                                    }
                                  >
                                    <IconX size={16} />
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      deleteTempCategory(category._id)
                                    }
                                  >
                                    <IconTrash size={16} />
                                  </Button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              setUpdateCategoryDialog({ isOpen: false })
                            }
                            disabled={isSubmitting}
                          >
                            Hủy
                          </Button>
                          <Button
                            onClick={handleUpdateCategories}
                            disabled={isSubmitting}
                          >
                            {isSubmitting ? (
                              <>
                                <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                                Đang cập nhật...
                              </>
                            ) : (
                              <>
                                <IconCheck size={16} className="mr-2" />
                                Xác nhận cập nhật
                              </>
                            )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>

                <CardContent className="p-0 flex-1 flex flex-col overflow-hidden">
                  {/* Button "Tất cả" - cố định */}
                  <div className="p-4 pb-2 flex-shrink-0 border-b border-gray-100">
                    <Button
                      variant={selectedCategory === "all" ? "default" : "ghost"}
                      className="w-full justify-start text-xs h-8"
                      onClick={() => setSelectedCategory("all")}
                    >
                      <IconList size={14} className="mr-2" />
                      Tất cả
                      <Badge variant="secondary" className="ml-auto text-xs">
                        {services.length}
                      </Badge>
                    </Button>
                  </div>

                  {/* Danh sách categories - có thể scroll với scrollbar ẩn */}
                  <div
                    className="flex-1 px-4 pb-4 pt-2 overflow-y-auto scrollbar-hide"
                    style={{ maxHeight: "calc(100vh - 300px)" }}
                  >
                    <div className="space-y-1">
                      {categories.map((category) => (
                        <Button
                          key={category._id}
                          variant={
                            selectedCategory === category._id
                              ? "default"
                              : "ghost"
                          }
                          className="w-full justify-start text-xs h-8"
                          onClick={() => setSelectedCategory(category._id)}
                          onContextMenu={(e) =>
                            handleCategoryRightClick(e, category)
                          }
                          title="Nhấn chuột phải để xóa danh mục"
                        >
                          <IconCategory size={14} className="mr-2" />
                          <span className="truncate">{category.name}</span>
                          <Badge
                            variant="secondary"
                            className="ml-auto text-xs"
                          >
                            {
                              services.filter(
                                (s) => s.serviceCategoryId?._id === category._id
                              ).length
                            }
                          </Badge>
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Danh sách dịch vụ */}
            <div className="col-span-10 flex flex-col h-full">
              <div
                className="flex-1 overflow-y-auto scrollbar-hide"
                style={{
                  minHeight: 0,
                  maxHeight: "100vh", // Trừ hao header và footer
                  paddingBottom: "180px",
                }}
              >
                {filteredServices.length > 0 ? (
                  <div className="grid grid-cols-6 gap-3">
                    {filteredServices.map((service) => (
                      <Card
                        key={service._id}
                        className="p-3 hover:shadow-2xl shadow-lg transition-all duration-200 hover:scale-[1.02] border-gray-200 overflow-hidden flex flex-col"
                        style={{ minHeight: "240px" }}
                      >
                        {/* Image section with overlays */}
                        <div
                          className="relative w-full"
                          style={{
                            minHeight: 120,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <div
                            className="w-full flex items-center justify-center"
                            style={{ minHeight: 100, height: 120 }}
                          >
                            {service.image ? (
                              <img
                                src={service.image}
                                alt={service.name}
                                className="max-h-[100px] object-contain mx-auto"
                                style={{
                                  maxWidth: "100%",
                                  maxHeight: 100,
                                  minHeight: 60,
                                }}
                                onError={(e) => {
                                  e.target.style.display = "none";
                                  e.target.nextSibling.style.display = "flex";
                                }}
                              />
                            ) : null}
                            <div
                              className={`w-full h-full bg-gradient-to-br from-green-100 to-green-200 flex items-center justify-center absolute top-0 left-0 ${
                                service.image ? "hidden" : ""
                              }`}
                              style={{ minHeight: 100 }}
                            >
                              <IconPackage
                                size={32}
                                className="text-green-600"
                                stroke={1.5}
                              />
                            </div>
                          </div>
                          {/* Quantity badge overlay - top right */}
                          <div className="absolute top-2 right-2">
                            <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                              {service.quantity}
                            </div>
                          </div>
                        </div>

                        {/* Content section - fixed height to prevent layout shift */}
                        <div className="flex flex-col flex-1 justify-between min-h-[90px]">
                          <div>
                            {/* Service name - fixed height */}
                            <h3 className="text-sm font-medium truncate text-gray-900 h-5 leading-5 mb-1">
                              {service.name}
                            </h3>
                            {/* Price - fixed height */}
                            <div className="text-sm font-medium text-black h-5 leading-5 mb-2">
                              {new Intl.NumberFormat("vi-VN").format(
                                service.price
                              )}{" "}
                              VNĐ
                              {service.attribute && (
                                <span className="text-gray-900 font-normal text-xs">
                                  {" / " + service.attribute}
                                </span>
                              )}
                            </div>
                          </div>
                          {/* Action buttons - always at bottom */}
                          <div className="flex gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditService(service)}
                              className="flex-1 h-7 text-xs px-2 border-gray-300"
                            >
                              <IconEdit size={12} />
                              <span className="hidden sm:inline ml-1">Sửa</span>
                            </Button>
                            <Button
                              size="sm"
                              onClick={() =>
                                handleDeleteClick(service, "service")
                              }
                              className="flex-1 h-7 text-xs px-2 bg-black hover:bg-gray-900 text-white"
                            >
                              <IconTrash size={12} stroke={2} />
                              <span className="hidden sm:inline ml-1">Xóa</span>
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="text-center py-16">
                    <CardContent>
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <IconPackage size={24} className="text-gray-400" />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {searchTerm
                          ? "Không tìm thấy dịch vụ"
                          : "Chưa có dịch vụ nào"}
                      </h3>
                      <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                        {searchTerm
                          ? `Không tìm thấy dịch vụ nào phù hợp với từ khóa "${searchTerm}".`
                          : "Hãy thêm dịch vụ đầu tiên để bắt đầu quản lý."}
                      </p>
                      {!searchTerm && (
                        <Button onClick={handleOpenServiceDialog} size="lg">
                          <IconPlus size={18} className="mr-2" />
                          Thêm dịch vụ đầu tiên
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
              {/* Footer */}
              {filteredServices.length > 0 && (
                <div className="p-4 flex-shrink-0">
                  <div className="text-center">
                    <div className="inline-flex items-center gap-4 text-sm text-gray-600 bg-white px-4 py-2 rounded-lg shadow">
                      <span>
                        Hiển thị <strong>{filteredServices.length}</strong> trên
                        tổng số <strong>{services.length}</strong> dịch vụ
                      </span>
                      {(searchTerm || selectedCategory !== "all") && (
                        <Badge variant="outline">
                          {searchTerm && `Từ khóa: "${searchTerm}"`}
                          {searchTerm && selectedCategory !== "all" && " | "}
                          {selectedCategory !== "all" &&
                            `Danh mục: ${
                              categories.find((c) => c._id === selectedCategory)
                                ?.name
                            }`}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AlertDialog
        open={deleteDialog.isOpen}
        onOpenChange={(open) =>
          setDeleteDialog({ isOpen: open, item: null, type: "" })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteDialog.type === "service"
                ? "Xác nhận xóa dịch vụ"
                : "Xác nhận xóa danh mục dịch vụ"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteDialog.type === "service" ? (
                <>
                  Bạn có chắc chắn muốn xóa dịch vụ{" "}
                  <span className="font-semibold text-gray-900">
                    "{deleteDialog.item?.name}"
                  </span>
                  ? Hành động này không thể hoàn tác.
                </>
              ) : (
                <>
                  Bạn có chắc chắn muốn xóa danh mục{" "}
                  <span className="font-semibold text-gray-900">
                    "{deleteDialog.item?.name}"
                  </span>
                  ?
                  {deleteDialog.item?.relatedServicesCount > 0 && (
                    <span className="text-red-600 font-medium">
                      {" "}
                      Hành động này sẽ xóa cả{" "}
                      {deleteDialog.item?.relatedServicesCount} dịch vụ thuộc
                      danh mục này.
                    </span>
                  )}
                  <p className="mt-2">Hành động này không thể hoàn tác.</p>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={
                deleteDialog.item?.isTemp
                  ? handleTempCategoryDeleteConfirm
                  : handleDeleteConfirm
              }
              disabled={
                deleteServiceMutation.isPending ||
                deleteCategoryMutation.isPending
              }
              className="bg-black"
            >
              {deleteServiceMutation.isPending ||
              deleteCategoryMutation.isPending ? (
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
