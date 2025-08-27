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
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconSoccerField,
  IconRefresh,
  IconLoader2,
} from "@tabler/icons-react";
import {
  useCourtTypes,
  useCreateCourtType,
  useUpdateCourtType,
  useDeleteCourtType,
} from "@/hooks/useCourtType";
import Loading from "@/components/Loading";
import FileUploadDropzone from "@/components/UiLayout/FileUpLoadDropZone";

export default function AdminManageCourtType() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    item: null,
  });

  const {
    data: courtTypesResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useCourtTypes();

  const createMutation = useCreateCourtType();
  const updateMutation = useUpdateCourtType();
  const deleteMutation = useDeleteCourtType();

  const courtTypes = courtTypesResponse?.data || [];
  const filteredCourtTypes = useMemo(() => {
    return courtTypes.filter((item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [courtTypes, searchTerm]);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Tên loại sân là bắt buộc";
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
        description: formData.description || "",
      };

      if (uploadedFiles.length > 0) {
        submitData.imageFile = uploadedFiles[0];
      }

      if (editingItem) {
        await updateMutation.mutateAsync({
          id: editingItem._id,
          data: submitData,
        });
        toast.success("Cập nhật loại sân thành công!");
      } else {
        await createMutation.mutateAsync(submitData);
        toast.success("Tạo loại sân thành công!");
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
      description: item.description || "",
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
      toast.success("Xóa loại sân thành công!");
      setDeleteDialog({ isOpen: false, item: null });
    } catch (error) {
      console.error("Delete error:", error);
      toast.error(error.message || "Không thể xóa loại sân");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
    });
    setEditingItem(null);
    setFormErrors({});
    setUploadedFiles([]);
  };

  const handleOpenDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconSoccerField size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu
          </h3>
          <p className="text-gray-600 mb-4">
            {error?.response?.data?.message ||
              "Đã xảy ra lỗi khi tải danh sách loại sân"}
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
      <div className=" rounded-lg h-full flex flex-col">
        <div className="p-4 flex-shrink-0">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <IconSearch
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <Input
                placeholder="Tìm kiếm loại sân..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-400 bg-white shadow-xl"
              />
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={handleOpenDialog}
                  className="flex items-center gap-2 shrink-0 shadow-xl"
                >
                  <IconPlus size={20} />
                  Thêm loại sân
                </Button>
              </DialogTrigger>

              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? "Sửa loại sân" : "Thêm loại sân mới"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingItem
                      ? "Cập nhật thông tin loại sân hiện tại"
                      : "Thêm loại sân mới vào hệ thống"}
                  </DialogDescription>
                </DialogHeader>

                <div className="overflow-y-auto scrollbar-hide max-h-[calc(90vh-200px)]">
                  <form onSubmit={handleSubmit} className="space-y-6 px-1">
                    <div>
                      <Label htmlFor="name" className="text-base font-medium">
                        Tên loại sân *
                      </Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="Ví dụ: Sân bóng đá"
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

                    <div className="space-y-4">
                      {editingItem?.imageIcon && uploadedFiles.length === 0 && (
                        <div className="space-y-2">
                          <Label className="text-base font-medium">
                            Ảnh hiện tại:
                          </Label>
                          <div className="relative inline-block">
                            <img
                              src={editingItem.imageIcon}
                              alt="Current icon"
                              className="w-20 h-20 object-cover rounded-lg border border-gray-300"
                            />
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        <Label className="text-base font-medium">
                          {editingItem?.imageIcon && uploadedFiles.length === 0
                            ? "Chọn ảnh mới:"
                            : "Chọn ảnh icon:"}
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

                    <div>
                      <Label
                        htmlFor="description"
                        className="text-base font-medium"
                      >
                        Mô tả
                      </Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        placeholder="Mô tả chi tiết về loại sân..."
                        rows={3}
                        className="mt-1"
                      />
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
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6">
            {filteredCourtTypes.length > 0 ? (
              filteredCourtTypes.map((item) => (
                <Card
                  key={item._id}
                  className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02] border-gray-300"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {item.imageIcon ? (
                          <img
                            src={item.imageIcon}
                            alt={item.name}
                            className="w-8 h-8 object-cover rounded "
                            onError={(e) => {
                              e.target.style.display = "none";
                              e.target.nextSibling.style.display = "flex";
                            }}
                          />
                        ) : null}
                        <div
                          className={`w-8 h-8 bg-green-200 rounded flex items-center justify-center ${
                            item.imageIcon ? "hidden" : ""
                          }`}
                        >
                          <IconSoccerField
                            size={16}
                            className="text-black"
                            stroke={1.5}
                          />
                        </div>
                      </div>

                      <Badge variant="secondary" className="text-xs">
                        {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                      </Badge>
                    </div>
                    <CardTitle className="text-base">{item.name}</CardTitle>
                  </CardHeader>

                  <CardContent>
                    {item.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {item.description}
                      </p>
                    )}

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(item)}
                        className="flex-1 flex items-center gap-1 border-gray-300"
                      >
                        <IconEdit size={14} />
                        Sửa
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleDeleteClick(item)}
                        className="flex-1 flex items-center gap-1 bg-black hover:bg-gray-900 text-white"
                      >
                        <IconTrash size={14} stroke={2} />
                        Xóa
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full">
                <Card className="text-center py-16">
                  <CardContent>
                    <IconSoccerField
                      size={64}
                      className="mx-auto text-gray-400 mb-4"
                    />
                    <h3 className="text-xl font-medium text-gray-900 mb-2">
                      {searchTerm
                        ? "Không tìm thấy kết quả"
                        : "Chưa có loại sân nào"}
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `Không tìm thấy loại sân nào phù hợp với từ khóa "${searchTerm}". Hãy thử tìm kiếm với từ khóa khác.`
                        : "Hãy thêm loại sân đầu tiên để bắt đầu quản lý hệ thống sân thể thao của bạn."}
                    </p>
                    {!searchTerm && (
                      <Button onClick={handleOpenDialog} size="lg">
                        <IconPlus size={20} className="mr-2" />
                        Thêm loại sân đầu tiên
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>

        {filteredCourtTypes.length > 0 && (
          <div className="p-4 flex-shrink-0">
            <div className="text-center">
              <div className="inline-flex items-center gap-4 text-sm text-gray-600 bg-white px-4 py-2 rounded-lg shadow">
                <span>
                  Hiển thị <strong>{filteredCourtTypes.length}</strong> trên
                  tổng số <strong>{courtTypes.length}</strong> loại sân
                </span>
                {searchTerm && (
                  <Badge variant="outline">
                    Kết quả tìm kiếm: "{searchTerm}"
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={deleteDialog.isOpen}
        onOpenChange={(open) => setDeleteDialog({ isOpen: open, item: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa loại sân</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa loại sân{" "}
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
              className="bg-black "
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
