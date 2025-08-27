import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/utils/AxiosInstance";
import { toast } from "sonner";

export const useRecommendations = (options = {}) => {
  return useQuery({
    queryKey: ["recommendations"],
    queryFn: async () => {
      const response = await axiosInstance.get(
        "/recommendations/my-recommendations"
      );
      return response.data;
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    ...options,
  });
};

export const useUpdateRecommendations = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId) =>
      axiosInstance.post(`/recommendations/update/${userId}`),
    onSuccess: () => {
      toast.success("Đã gửi yêu cầu cập nhật gợi ý thành công");

      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["recommendations"] });
        toast.success("Đã tải lại gợi ý mới nhất");
      }, 5000);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Không thể cập nhật gợi ý");
    },
  });
};

export const useTrainModel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => axiosInstance.post("/recommendations/train"),
    onSuccess: () => {
      toast.success("Đã huấn luyện lại mô hình thành công");
      queryClient.invalidateQueries({ queryKey: ["recommendations"] });
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Không thể huấn luyện lại mô hình"
      );
    },
  });
};
