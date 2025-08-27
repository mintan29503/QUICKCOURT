import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import commentService from "@/services/comment.service";

export const useCommentsBySportCenter = (sportCenterId) => {
  return useQuery({
    queryKey: ["comments", "sportCenter", sportCenterId],
    queryFn: () => commentService.getCommentsBySportCenter(sportCenterId),
    enabled: !!sportCenterId,
  });
};

export const useCommentStats = (sportCenterId) => {
  return useQuery({
    queryKey: ["commentStats", sportCenterId],
    queryFn: () => commentService.getCommentStats(sportCenterId),
    enabled: !!sportCenterId,
  });
};

export const useBookingsCanComment = () => {
  return useQuery({
    queryKey: ["bookingsCanComment"],
    queryFn: () => commentService.getBookingsCanComment(),
  });
};

export const useMyComments = () => {
  return useQuery({
    queryKey: ["myComments"],
    queryFn: () => commentService.getMyComments(),
  });
};

export const useCreateComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => commentService.createComment(data),
    onSuccess: (data) => {
      const booking = data.data.bookingId;
      const sportCenterId = booking?.courtId?.sportCenterId?._id;

      if (sportCenterId) {
        queryClient.invalidateQueries([
          "comments",
          "sportCenter",
          sportCenterId,
        ]);
        queryClient.invalidateQueries(["commentStats", sportCenterId]);
      }

      queryClient.invalidateQueries(["bookingsCanComment"]);
      queryClient.invalidateQueries(["myComments"]);
      queryClient.invalidateQueries(["comments"]);
    },
  });
};

export const useUpdateComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => commentService.updateComment(id, data),
    onSuccess: (data) => {
      const booking = data.data.bookingId;
      const sportCenterId = booking?.courtId?.sportCenterId?._id;

      if (sportCenterId) {
        queryClient.invalidateQueries([
          "comments",
          "sportCenter",
          sportCenterId,
        ]);
        queryClient.invalidateQueries(["commentStats", sportCenterId]);
      }

      queryClient.invalidateQueries(["myComments"]);
      queryClient.invalidateQueries(["comments"]);
    },
  });
};

export const useDeleteCommentImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ commentId, imageIndex }) =>
      commentService.deleteCommentImage(commentId, imageIndex),
    onSuccess: (data) => {
      const booking = data.data.bookingId;
      const sportCenterId = booking?.courtId?.sportCenterId?._id;

      if (sportCenterId) {
        queryClient.invalidateQueries([
          "comments",
          "sportCenter",
          sportCenterId,
        ]);
        queryClient.invalidateQueries(["commentStats", sportCenterId]);
      }

      queryClient.invalidateQueries(["myComments"]);
      queryClient.invalidateQueries(["comments"]);
    },
  });
};

export const useHideComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId) => commentService.hideComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries(["comments"]);
      queryClient.invalidateQueries(["adminComments"]);
    },
  });
};

export const useActiveComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId) => commentService.activeComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries(["comments"]);
      queryClient.invalidateQueries(["adminComments"]);
    },
  });
};
