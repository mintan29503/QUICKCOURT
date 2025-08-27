import React, { useState } from "react";
import {
  Star,
  X,
  MessageCircle,
  User,
  Plus,
  ChevronRight,
  ChevronLeft,
  Image,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCommentsBySportCenter, useCommentStats } from "@/hooks/useComment";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

const CommentSection = ({ sportCenterId }) => {
  const [filterRating, setFilterRating] = useState("all");
  const [imageModal, setImageModal] = useState({
    isOpen: false,
    images: [],
    currentIndex: 0,
  });

  const { data: commentsResponse, isLoading: commentsLoading } =
    useCommentsBySportCenter(sportCenterId);
  const { data: statsResponse } = useCommentStats(sportCenterId);

  const comments = commentsResponse?.data || [];
  const stats = {
    totalComments: statsResponse?.data?.totalComments || 0,
    averageRating: statsResponse?.data?.averageRating || 0,
    ratingCounts: {
      1: statsResponse?.data?.rating1 || 0,
      2: statsResponse?.data?.rating2 || 0,
      3: statsResponse?.data?.rating3 || 0,
      4: statsResponse?.data?.rating4 || 0,
      5: statsResponse?.data?.rating5 || 0,
    },
  };

  const filteredComments = comments.filter((comment) => {
    if (filterRating === "has-images") {
      return comment.commentImages && comment.commentImages.length > 0;
    }

    if (filterRating === "all") return true;
    return comment.rating === parseInt(filterRating);
  });

  const commentsWithImages = comments.filter(
    (comment) => comment.commentImages && comment.commentImages.length > 0
  ).length;

  const renderStars = (rating) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-5 h-5 ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            }`}
          />
        ))}
      </div>
    );
  };

  const formatDate = (dateString) => {
    return format(new Date(dateString), "dd/MM/yyyy HH:mm", { locale: vi });
  };

  const openImageModal = (images, index) => {
    setImageModal({
      isOpen: true,
      images,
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

  if (commentsLoading) {
    return <div className="text-center py-8">Đang tải đánh giá...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header & Average Rating */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Đánh giá ({stats.totalComments})
          </h3>
          {stats.totalComments > 0 && (
            <div className="flex items-center gap-2 mt-2">
              {renderStars(Math.round(stats.averageRating))}
              <span className="text-lg font-medium">
                {stats.averageRating.toFixed(1)}/5
              </span>
              <span className="text-sm text-gray-600">
                ({stats.totalComments} đánh giá)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Filter Tabs - Thêm tab "Có hình ảnh" */}
      <Tabs
        value={filterRating}
        onValueChange={setFilterRating}
        className="w-full"
      >
        <TabsList className="grid grid-cols-7 mb-4">
          <TabsTrigger value="all" className="text-sm">
            Tất cả ({stats.totalComments})
          </TabsTrigger>
          {[5, 4, 3, 2, 1].map((star) => (
            <TabsTrigger
              key={star}
              value={star.toString()}
              className="text-sm flex items-center gap-1"
            >
              {star} <Star className="w-3 h-3 fill-current" />
              <span>({stats.ratingCounts[star]})</span>
            </TabsTrigger>
          ))}
          {/* Tab mới: Có hình ảnh */}
          <TabsTrigger
            value="has-images"
            className="text-sm flex items-center gap-1"
          >
            <Image className="w-3 h-3" />
            <span>({commentsWithImages})</span>
          </TabsTrigger>
        </TabsList>

        {/* Comments List */}
        <TabsContent value={filterRating} className="mt-0">
          <div className="space-y-4">
            {filteredComments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {filterRating === "has-images"
                  ? "Chưa có đánh giá nào có hình ảnh"
                  : `Chưa có đánh giá ${
                      filterRating !== "all" ? `${filterRating} sao` : ""
                    }`}
              </div>
            ) : (
              filteredComments.map((comment) => (
                <Card key={comment._id} className="p-4">
                  <div className="flex gap-4">
                    <Avatar className="w-10 h-10">
                      <AvatarImage
                        src={comment.customerId.avatarImage}
                        alt={comment.customerId.name}
                      />
                      <AvatarFallback>
                        <User className="w-5 h-5" />
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 space-y-2">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">
                            {comment.customerId.name}
                          </p>
                          <div className="flex items-center gap-2">
                            {renderStars(comment.rating)}
                            <span className="text-sm text-gray-500">
                              {formatDate(comment.createdAt)}
                            </span>
                          </div>
                        </div>

                        {comment.bookingId && (
                          <Badge variant="outline" className="text-xs">
                            {comment.bookingId.courtId?.name}
                          </Badge>
                        )}
                      </div>

                      {/* Content */}
                      <p className="text-gray-700">{comment.content}</p>

                      {/* Images */}
                      {comment.commentImages &&
                        comment.commentImages.length > 0 && (
                          <div className="grid grid-cols-4 lg:grid-cols-5 gap-2 mt-3">
                            {comment.commentImages
                              .slice(0, 4)
                              .map((image, index) => (
                                <div
                                  key={index}
                                  className="relative aspect-square"
                                >
                                  <img
                                    src={image}
                                    alt={`Comment image ${index + 1}`}
                                    className="w-full h-full object-cover rounded-md cursor-pointer hover:opacity-90"
                                    onClick={() =>
                                      openImageModal(
                                        comment.commentImages,
                                        index
                                      )
                                    }
                                  />
                                </div>
                              ))}

                            {/* Show +X more if there are more than 4 images */}
                            {comment.commentImages.length > 4 && (
                              <div
                                className="relative aspect-square bg-black bg-opacity-60 rounded-md flex items-center justify-center cursor-pointer"
                                onClick={() =>
                                  openImageModal(comment.commentImages, 4)
                                }
                              >
                                <div className="text-white font-medium">
                                  <Plus className="w-5 h-5 mx-auto" />
                                  <span>
                                    {comment.commentImages.length - 4}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Image Modal/Lightbox */}
      <Dialog
        open={imageModal.isOpen}
        onOpenChange={(open) =>
          !open && setImageModal((prev) => ({ ...prev, isOpen: false }))
        }
      >
        <DialogContent className="max-w-4xl p-0 bg-black border-none overflow-hidden max-h-[90vh]">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Close button */}
            <button
              onClick={() =>
                setImageModal((prev) => ({ ...prev, isOpen: false }))
              }
              className="absolute top-2 right-2 z-50 bg-black bg-opacity-50 rounded-full p-1 text-white hover:bg-opacity-70"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Navigation buttons */}
            {imageModal.images.length > 1 && (
              <>
                <button
                  onClick={() => navigateImages("prev")}
                  className="absolute left-2 z-50 bg-black bg-opacity-50 rounded-full p-2 text-white hover:bg-opacity-70"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={() => navigateImages("next")}
                  className="absolute right-2 z-50 bg-black bg-opacity-50 rounded-full p-2 text-white hover:bg-opacity-70"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            {/* Current image */}
            {imageModal.images.length > 0 && (
              <div className="w-full h-full flex items-center justify-center p-4">
                <img
                  src={imageModal.images[imageModal.currentIndex]}
                  alt={`Full view ${imageModal.currentIndex + 1}`}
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
    </div>
  );
};

export default CommentSection;
