import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { sportCenterService } from "@/services/sportCenter.service";
import { toast } from "sonner";

export const useSportCenters = () => {
  return useQuery({
    queryKey: ["mySportCenters"],
    queryFn: sportCenterService.getByOwner,
    staleTime: 5 * 60 * 1000,
  });
};

export const useSportCenter = (id) => {
  return useQuery({
    queryKey: ["sportCenter", id],
    queryFn: () => sportCenterService.getById(id),
    enabled: !!id,
  });
};

export const useAllSportCenters = () => {
  return useQuery({
    queryKey: ["allSportCenters"],
    queryFn: sportCenterService.getAll,
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateSportCenter = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: sportCenterService.create,
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["mySportCenters"] });
      queryClient.invalidateQueries({ queryKey: ["allSportCenters"] });
      toast.success(response.message || "Tạo trung tâm thể thao thành công!");
    },
    onError: (error) => {
      console.error("Create sport center error:", error);
      const message =
        error.response?.data?.message || "Có lỗi xảy ra khi tạo trung tâm";
      toast.error(message);
    },
  });
};

export const useUpdateSportCenter = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => sportCenterService.update(id, data),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["mySportCenters"] });
      queryClient.invalidateQueries({ queryKey: ["allSportCenters"] });
      queryClient.invalidateQueries({ queryKey: ["sportCenter"] });
      toast.success(
        response.message || "Cập nhật trung tâm thể thao thành công!"
      );
    },
    onError: (error) => {
      console.error("Update sport center error:", error);
      const message =
        error.response?.data?.message || "Có lỗi xảy ra khi cập nhật trung tâm";
      toast.error(message);
    },
  });
};

export const useDeleteSportCenter = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: sportCenterService.delete,
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["mySportCenters"] });
      queryClient.invalidateQueries({ queryKey: ["allSportCenters"] });
      toast.success(response.message || "Xóa trung tâm thể thao thành công!");
    },
    onError: (error) => {
      console.error("Delete sport center error:", error);
      const message =
        error.response?.data?.message || "Có lỗi xảy ra khi xóa trung tâm";
      toast.error(message);
    },
  });
};

export function useSportCenterById(id) {
  return useQuery({
    queryKey: ["sportCenter", id],
    queryFn: () => sportCenterService.getById(id),
    enabled: !!id,
    staleTime: 10 * 1000,
    refetchOnWindowFocus: true,
  });
}
