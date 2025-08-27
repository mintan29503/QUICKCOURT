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
import { toast } from "sonner";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
  IconMessage,
  IconRefresh,
  IconLoader2,
  IconStar,
  IconEye,
  IconEyeOff,
  IconUser,
  IconBuilding,
  IconCalendar,
  IconPhoto,
  IconMaximize,
  IconX,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Loading from "@/components/Loading";
import commentService from "@/services/comment.service";
import { useHideComment, useActiveComment } from "@/hooks/useComment";
import { sportCenterService } from "@/services/sportCenter.service";

export default function AdminManageComment() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sportCenterFilter, setSportCenterFilter] = useState("all");
  const [viewDialog, setViewDialog] = useState({ isOpen: false, item: null });
  const [deleteDialog, setDeleteDialog] = useState({
    isOpen: false,
    item: null,
  });

  const [imageModal, setImageModal] = useState({
    isOpen: false,
    images: [],
    currentIndex: 0,
  });

  const queryClient = useQueryClient();

  const {
    data: commentsResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["adminComments"],
    queryFn: () => commentService.getAllComments(),
  });

  const { data: sportCentersResponse, isLoading: sportCentersLoading } =
    useQuery({
      queryKey: ["allSportCenters"],
      queryFn: () => sportCenterService.getAll(),
      staleTime: 5 * 60 * 1000,
    });

  const sportCenters = sportCentersResponse?.data || [];

  const hideCommentMutation = useHideComment();
  const activeCommentMutation = useActiveComment();

  const comments = commentsResponse?.data || [];
  const filteredComments = useMemo(() => {
    return comments.filter((item) => {
      const matchesSearch =
        item.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.customerId?.name
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        item.bookingId?.courtId?.sportCenterId?.name
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "visible" && item.status === "active") ||
        (statusFilter === "hidden" && item.status === "hidden");

      const matchesRating =
        ratingFilter === "all" ||
        (ratingFilter === "5" && item.rating === 5) ||
        (ratingFilter === "4" && item.rating === 4) ||
        (ratingFilter === "3" && item.rating === 3) ||
        (ratingFilter === "2" && item.rating === 2) ||
        (ratingFilter === "1" && item.rating === 1);

      const matchesSportCenter =
        sportCenterFilter === "all" ||
        item.bookingId?.courtId?.sportCenterId?._id === sportCenterFilter;

      return (
        matchesSearch && matchesStatus && matchesRating && matchesSportCenter
      );
    });
  }, [comments, searchTerm, statusFilter, ratingFilter, sportCenterFilter]);

  const handleToggleVisibility = async (comment) => {
    try {
      if (comment.status === "hidden") {
        await activeCommentMutation.mutateAsync(comment._id);
        toast.success("Bình luận đã được hiện thành công!");
      } else {
        await hideCommentMutation.mutateAsync(comment._id);
        toast.success("Bình luận đã được ẩn thành công!");
      }
      queryClient.invalidateQueries(["adminComments"]);
    } catch (error) {
      console.error("Toggle visibility error:", error);
      toast.error(error.message || "Không thể thay đổi trạng thái bình luận");
    }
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
      await commentService.deleteComment(deleteDialog.item._id);
      toast.success("Xóa bình luận thành công!");
      queryClient.invalidateQueries(["adminComments"]);
      setDeleteDialog({ isOpen: false, item: null });
    } catch (error) {
      console.error("Delete error:", error);
      toast.error(error.message || "Không thể xóa bình luận");
    }
  };

  const handleViewComment = (item) => {
    setViewDialog({ isOpen: true, item });
  };

  const openImageModal = (images, index = 0) => {
    setImageModal({
      isOpen: true,
      images: Array.isArray(images) ? images : [images],
      currentIndex: index,
    });
  };

  const navigateImages = (direction) => {
    const { images, currentIndex } = imageModal;
    let newIndex;

    if (direction === "next") {
      newIndex = (currentIndex + 1) % images.length;
    } else {
      newIndex = (currentIndex - 1 + images.length) % images.length;
    }

    setImageModal((prev) => ({
      ...prev,
      currentIndex: newIndex,
    }));
  };

  const renderRatingStars = (rating) => {
    return Array(5)
      .fill(0)
      .map((_, i) => (
        <IconStar
          key={i}
          size={14}
          className={i < rating ? "text-yellow-500" : "text-gray-300"}
          fill={i < rating ? "currentColor" : "none"}
        />
      ));
  };

  const getStatusColor = (status) => {
    return status === "hidden"
      ? "bg-red-100 text-red-700 border-red-200"
      : "bg-green-100 text-green-700 border-green-200";
  };

  const getStatusText = (status) => {
    return status === "hidden" ? "Đã ẩn" : "Hiển thị";
  };

  const getRatingFilterText = (filter) => {
    if (filter === "all") return "Tất cả đánh giá";
    return `${filter} sao`;
  };

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 mb-4">
            <IconMessage size={48} className="mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Không thể tải dữ liệu
          </h3>
          <p className="text-gray-600 mb-4">
            {error?.response?.data?.message ||
              "Đã xảy ra lỗi khi tải danh sách bình luận"}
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
                placeholder="Tìm kiếm theo nội dung, người bình luận, trung tâm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-400 bg-white shadow-xl"
              />
            </div>

            <Select
              value={sportCenterFilter}
              onValueChange={setSportCenterFilter}
            >
              <SelectTrigger className="w-full lg:w-60 border-gray-400 bg-white shadow-xl">
                <SelectValue placeholder="Lọc theo trung tâm thể thao" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trung tâm</SelectItem>
                {sportCenters.map((center) => (
                  <SelectItem key={center._id} value={center._id}>
                    <div className="flex items-center gap-2">
                      <IconBuilding size={16} className="text-blue-600" />
                      <span className="truncate">{center.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full lg:w-48 border-gray-400 bg-white shadow-xl">
                <SelectValue placeholder="Lọc theo trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="visible">
                  <div className="flex items-center gap-2">
                    <IconEye size={16} className="text-green-600" />
                    <span>Đang hiển thị</span>
                  </div>
                </SelectItem>
                <SelectItem value="hidden">
                  <div className="flex items-center gap-2">
                    <IconEyeOff size={16} className="text-red-600" />
                    <span>Đã ẩn</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>

            <Select value={ratingFilter} onValueChange={setRatingFilter}>
              <SelectTrigger className="w-full lg:w-48 border-gray-400 bg-white shadow-xl">
                <SelectValue placeholder="Lọc theo đánh giá" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả đánh giá</SelectItem>
                <SelectItem value="5">
                  <div className="flex items-center gap-1">
                    {renderRatingStars(5)}
                  </div>
                </SelectItem>
                <SelectItem value="4">
                  <div className="flex items-center gap-1">
                    {renderRatingStars(4)}
                  </div>
                </SelectItem>
                <SelectItem value="3">
                  <div className="flex items-center gap-1">
                    {renderRatingStars(3)}
                  </div>
                </SelectItem>
                <SelectItem value="2">
                  <div className="flex items-center gap-1">
                    {renderRatingStars(2)}
                  </div>
                </SelectItem>
                <SelectItem value="1">
                  <div className="flex items-center gap-1">
                    {renderRatingStars(1)}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Comments list section */}
        <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredComments.length > 0 ? (
              filteredComments.map((item) => (
                <Card
                  key={item._id}
                  className="hover:shadow-lg transition-all duration-200 hover:scale-[1.01] border-gray-300"
                >
                  <CardHeader className="pb-0">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {item.customerId?.avatarImage ? (
                          <img
                            src={item.customerId.avatarImage}
                            alt={item.customerId.name}
                            className="w-8 h-8 object-cover rounded-full border"
                            onError={(e) => {
                              e.target.style.display = "none";
                              e.target.nextSibling.style.display = "flex";
                            }}
                          />
                        ) : (
                          <div className="w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center">
                            <IconUser
                              size={14}
                              className="text-blue-800"
                              stroke={1.5}
                            />
                          </div>
                        )}
                        <div>
                          <h3 className="text-sm font-medium line-clamp-1">
                            {item.customerId?.name ||
                              "Người dùng không xác định"}
                          </h3>
                          <div className="flex items-center gap-1 mt-0.5">
                            {renderRatingStars(item.rating)}
                          </div>
                        </div>
                      </div>

                      <Badge
                        className={`text-xs px-1.5 py-0.5 ${getStatusColor(
                          item.status
                        )}`}
                      >
                        {item.status === "hidden" ? (
                          <IconEyeOff size={10} />
                        ) : (
                          <IconEye size={10} />
                        )}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0">
                    <div className="space-y-2 mb-4">
                      {/* Comment content */}
                      <p className="text-sm text-gray-700 line-clamp-3">
                        {item.content}
                      </p>

                      {/* Sport center info */}
                      {item.bookingId?.courtId?.sportCenterId && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <IconBuilding size={12} />
                          <span className="line-clamp-1">
                            {item.bookingId.courtId.sportCenterId.name}
                          </span>
                        </div>
                      )}

                      {/* Date info */}
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <IconCalendar size={12} />
                        <span>
                          {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>

                      {/* Images count */}
                      {item.commentImages && item.commentImages.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <IconPhoto size={12} />
                          <span>{item.commentImages.length} ảnh</span>
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewComment(item)}
                        className="flex-1 h-7 text-xs px-2 border-gray-300"
                      >
                        <IconEye size={12} />
                        <span className="ml-1">Chi tiết</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleVisibility(item)}
                        className={`flex-1 h-7 text-xs px-2 ${
                          item.status === "hidden"
                            ? "border-green-300 text-green-700 hover:bg-green-50"
                            : "border-red-300 text-red-700 hover:bg-red-50"
                        }`}
                      >
                        {item.status === "hidden" ? (
                          <>
                            <IconEye size={12} />
                            <span className="ml-1">Hiện</span>
                          </>
                        ) : (
                          <>
                            <IconEyeOff size={12} />
                            <span className="ml-1">Ẩn</span>
                          </>
                        )}
                      </Button>

                      <Button
                        size="sm"
                        onClick={() => handleDeleteClick(item)}
                        className="h-7 text-xs px-2 bg-black hover:bg-gray-900 text-white"
                      >
                        <IconTrash size={12} stroke={2} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-full">
                <Card className="text-center py-16">
                  <CardContent>
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <IconMessage size={24} className="text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {searchTerm ||
                      statusFilter !== "all" ||
                      ratingFilter !== "all" ||
                      sportCenterFilter !== "all"
                        ? "Không tìm thấy kết quả"
                        : "Chưa có bình luận nào"}
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm">
                      {searchTerm ||
                      statusFilter !== "all" ||
                      ratingFilter !== "all" ||
                      sportCenterFilter !== "all"
                        ? "Không tìm thấy bình luận nào phù hợp với điều kiện tìm kiếm. Hãy thử thay đổi từ khóa hoặc bộ lọc."
                        : "Hiện chưa có bình luận nào trong hệ thống."}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>

        {/* Footer stats */}
        {filteredComments.length > 0 && (
          <div className="p-4 flex-shrink-0">
            <div className="text-center">
              <div className="inline-flex items-center gap-4 text-sm text-gray-600 bg-white px-4 py-2 rounded-lg shadow">
                <span>
                  Hiển thị <strong>{filteredComments.length}</strong> trên tổng
                  số <strong>{comments.length}</strong> bình luận
                </span>
                {(searchTerm ||
                  statusFilter !== "all" ||
                  ratingFilter !== "all" ||
                  sportCenterFilter !== "all") && (
                  <Badge variant="outline" className="truncate max-w-xs">
                    {searchTerm && `Từ khóa: "${searchTerm}"`}
                    {searchTerm &&
                      (statusFilter !== "all" ||
                        ratingFilter !== "all" ||
                        sportCenterFilter !== "all") &&
                      " | "}
                    {statusFilter !== "all" &&
                      `Trạng thái: ${getStatusText(
                        statusFilter === "hidden" ? "hidden" : "active"
                      )}`}
                    {statusFilter !== "all" &&
                      (ratingFilter !== "all" || sportCenterFilter !== "all") &&
                      " | "}
                    {ratingFilter !== "all" &&
                      `Đánh giá: ${getRatingFilterText(ratingFilter)}`}
                    {ratingFilter !== "all" &&
                      sportCenterFilter !== "all" &&
                      " | "}
                    {sportCenterFilter !== "all" &&
                      `Trung tâm: ${sportCenters
                        .find((c) => c._id === sportCenterFilter)
                        ?.name?.substring(0, 15)}...`}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}

        {/* View Comment Dialog */}
        <Dialog
          open={viewDialog.isOpen}
          onOpenChange={(isOpen) =>
            setViewDialog({ isOpen, item: viewDialog.item })
          }
        >
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Chi tiết bình luận</DialogTitle>
              <DialogDescription>
                Bình luận từ{" "}
                <span className="font-medium">
                  {viewDialog.item?.customerId?.name ||
                    "Người dùng không xác định"}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="overflow-y-auto scrollbar-hide max-h-[calc(90vh-200px)]">
              <div className="space-y-6 px-1">
                {/* Rating stars */}
                <div className="flex items-center gap-1">
                  {viewDialog.item && renderRatingStars(viewDialog.item.rating)}
                  <span className="text-sm text-gray-600 ml-2">
                    ({viewDialog.item?.rating}/5)
                  </span>
                </div>

                {/* Content */}
                <div>
                  <Label className="text-base font-medium">Nội dung</Label>
                  <div className="mt-1 p-3 bg-gray-50 rounded-md text-gray-700">
                    {viewDialog.item?.content}
                  </div>
                </div>

                {/* Sport center info */}
                {viewDialog.item?.bookingId?.courtId?.sportCenterId && (
                  <div>
                    <Label className="text-base font-medium">
                      Trung tâm thể thao
                    </Label>
                    <div className="mt-1 flex items-center gap-2">
                      <IconBuilding size={16} className="text-gray-500" />
                      <span>
                        {viewDialog.item.bookingId.courtId.sportCenterId.name}
                      </span>
                    </div>
                  </div>
                )}

                {/* Court info */}
                {viewDialog.item?.bookingId?.courtId && (
                  <div>
                    <Label className="text-base font-medium">Sân</Label>
                    <div className="mt-1 text-gray-700">
                      {viewDialog.item.bookingId.courtId.name ||
                        "Không có thông tin"}
                    </div>
                  </div>
                )}

                {/* Booking details */}
                {viewDialog.item?.bookingId && (
                  <div>
                    <Label className="text-base font-medium">
                      Thông tin đặt sân
                    </Label>
                    <div className="mt-1 text-gray-700">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-sm text-gray-500">
                            Ngày đặt:
                          </span>
                          <div>
                            {new Date(
                              viewDialog.item.bookingId.bookingDate
                            ).toLocaleDateString("vi-VN")}
                          </div>
                        </div>
                        <div>
                          <span className="text-sm text-gray-500">
                            Thời gian:
                          </span>
                          <div>
                            {viewDialog.item.bookingId.startTime} -{" "}
                            {viewDialog.item.bookingId.endTime}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Date info */}
                <div>
                  <Label className="text-base font-medium">
                    Thời gian bình luận
                  </Label>
                  <div className="mt-1 text-gray-700">
                    {viewDialog.item &&
                      new Date(viewDialog.item.createdAt).toLocaleString(
                        "vi-VN"
                      )}
                  </div>
                </div>

                {/* Images - Cập nhật phần hiển thị ảnh */}
                {viewDialog.item?.commentImages &&
                  viewDialog.item.commentImages.length > 0 && (
                    <div>
                      <Label className="text-base font-medium">Hình ảnh</Label>
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {viewDialog.item.commentImages.map((image, idx) => (
                          <div
                            key={idx}
                            className="aspect-square rounded-md overflow-hidden border cursor-pointer relative group"
                            onClick={() =>
                              openImageModal(viewDialog.item.commentImages, idx)
                            }
                          >
                            <img
                              src={image}
                              alt={`Comment image ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <IconMaximize size={24} className="text-white" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Status */}
                <div>
                  <Label className="text-base font-medium">Trạng thái</Label>
                  <div className="mt-1">
                    <Badge className={getStatusColor(viewDialog.item?.status)}>
                      {getStatusText(viewDialog.item?.status)}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => setViewDialog({ isOpen: false, item: null })}
                className="flex-1"
              >
                Đóng
              </Button>

              {viewDialog.item && (
                <Button
                  onClick={() => {
                    handleToggleVisibility(viewDialog.item);
                    setViewDialog({ isOpen: false, item: null });
                  }}
                  className={`flex-1 ${
                    viewDialog.item?.status === "hidden"
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {viewDialog.item?.status === "hidden" ? (
                    <>
                      <IconEye size={16} className="mr-2" />
                      Hiện bình luận
                    </>
                  ) : (
                    <>
                      <IconEyeOff size={16} className="mr-2" />
                      Ẩn bình luận
                    </>
                  )}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={deleteDialog.isOpen}
          onOpenChange={(open) => {
            if (!open) {
              setDeleteDialog({ isOpen: false, item: null });
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận xóa bình luận</AlertDialogTitle>
              <AlertDialogDescription>
                Bạn có chắc chắn muốn xóa bình luận này? Hành động này không thể
                hoàn tác.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-black"
              >
                Xóa
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Thay thế Modal xem ảnh phóng to bằng phiên bản mới */}
        {imageModal.isOpen && (
          <Dialog
            open={imageModal.isOpen}
            onOpenChange={(open) =>
              !open && setImageModal((prev) => ({ ...prev, isOpen: false }))
            }
          >
            <DialogContent className="max-w-4xl p-0 bg-black border-none overflow-hidden max-h-[90vh]">
              <div className="relative w-full h-full flex items-center justify-center">
                {/* Close button */}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    setImageModal((prev) => ({ ...prev, isOpen: false }))
                  }
                  className="absolute top-2 right-2 z-50 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-70"
                >
                  <IconX className="w-6 h-6" />
                </Button>

                {/* Navigation buttons */}
                {imageModal.images.length > 1 && (
                  <>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => navigateImages("prev")}
                      className="absolute left-2 z-50 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-70"
                    >
                      <IconChevronLeft className="w-6 h-6" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => navigateImages("next")}
                      className="absolute right-2 z-50 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-70"
                    >
                      <IconChevronRight className="w-6 h-6" />
                    </Button>
                  </>
                )}

                {/* Current image */}
                {imageModal.images.length > 0 && (
                  <div className="w-full h-full flex items-center justify-center p-4">
                    <img
                      src={imageModal.images[imageModal.currentIndex]}
                      alt={`Ảnh bình luận ${imageModal.currentIndex + 1}`}
                      className="max-w-full max-h-[80vh] object-contain"
                    />
                  </div>
                )}

                {/* Image counter */}
                <div className="absolute bottom-4 left-0 right-0 text-center text-white">
                  {imageModal.currentIndex + 1} / {imageModal.images.length}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
