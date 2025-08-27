import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { courtTypeService } from "@/services/courtType.service";
import { toast } from "sonner";

export const useCourtTypes = () => {
  return useQuery({
    queryKey: ["courtTypes"],
    queryFn: courtTypeService.getAll,
    staleTime: 5 * 60 * 1000,
  });
};

export const useCourtType = (id) => {
  return useQuery({
    queryKey: ["courtType", id],
    queryFn: () => courtTypeService.getById(id),
    enabled: !!id,
  });
};

export const useCreateCourtType = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: courtTypeService.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["courtTypes"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Không thể tạo loại sân";
      toast.error(message);
    },
  });
};

export const useUpdateCourtType = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => courtTypeService.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["courtTypes"] });
      queryClient.invalidateQueries({ queryKey: ["courtType", data.data._id] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Không thể cập nhật loại sân";
      toast.error(message);
    },
  });
};

export const useDeleteCourtType = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: courtTypeService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courtTypes"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Không thể xóa loại sân";
      toast.error(message);
    },
  });
};
