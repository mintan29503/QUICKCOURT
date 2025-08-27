import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ownerService } from "@/services/owner.service";
import { toast } from "sonner";

export const useOwners = () => {
  return useQuery({
    queryKey: ["owners"],
    queryFn: ownerService.getAll,
    staleTime: 5 * 60 * 1000,
  });
};

export const useOwner = (id) => {
  return useQuery({
    queryKey: ["owner", id],
    queryFn: () => ownerService.getById(id),
    enabled: !!id,
  });
};

export const useOwnersWithSportCenter = () => {
  return useQuery({
    queryKey: ["ownersWithSportCenter"],
    queryFn: ownerService.getAllWithSportCenter,
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateOwner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ownerService.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["owners"] });
      queryClient.invalidateQueries({ queryKey: ["ownersWithSportCenter"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Không thể tạo chủ sân";
      toast.error(message);
    },
  });
};

export const useUpdateOwner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => ownerService.update(id, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["owners"] });
      queryClient.invalidateQueries({ queryKey: ["ownersWithSportCenter"] });
      queryClient.invalidateQueries({ queryKey: ["owner", data.data._id] });
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Không thể cập nhật chủ sân";
      toast.error(message);
    },
  });
};

export const useDeleteOwner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ownerService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["owners"] });
      queryClient.invalidateQueries({ queryKey: ["ownersWithSportCenter"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Không thể xóa chủ sân";
      toast.error(message);
    },
  });
};

export const useUpdateOwnerStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }) => ownerService.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["owners"] });
      queryClient.invalidateQueries({ queryKey: ["ownersWithSportCenter"] });
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Không thể cập nhật trạng thái";
      toast.error(message);
    },
  });
};
