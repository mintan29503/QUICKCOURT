import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { serviceCategoryService } from "@/services/serviceCategory.service";
import { toast } from "sonner";

export const SERVICE_CATEGORY_QUERY_KEYS = {
  all: () => ["serviceCategories"],
  lists: () => [...SERVICE_CATEGORY_QUERY_KEYS.all(), "list"],
  list: (filters) => [...SERVICE_CATEGORY_QUERY_KEYS.lists(), { filters }],
  details: () => [...SERVICE_CATEGORY_QUERY_KEYS.all(), "detail"],
  detail: (id) => [...SERVICE_CATEGORY_QUERY_KEYS.details(), id],
  bySportCenter: (sportCenterId) => [
    ...SERVICE_CATEGORY_QUERY_KEYS.all(),
    "sportCenter",
    sportCenterId,
  ],
};

export const useServiceCategories = (options = {}) => {
  return useQuery({
    queryKey: SERVICE_CATEGORY_QUERY_KEYS.lists(),
    queryFn: serviceCategoryService.getAll,
    ...options,
  });
};

export const useServiceCategoriesBySportCenter = (sportCenterId, options = {}) => {
  return useQuery({
    queryKey: SERVICE_CATEGORY_QUERY_KEYS.bySportCenter(sportCenterId),
    queryFn: () => serviceCategoryService.getBySportCenter(sportCenterId),
    enabled: !!sportCenterId,
    ...options,
  });
};

export const useServiceCategory = (id, options = {}) => {
  return useQuery({
    queryKey: SERVICE_CATEGORY_QUERY_KEYS.detail(id),
    queryFn: () => serviceCategoryService.getById(id),
    enabled: !!id,
    ...options,
  });
};

export const useCreateServiceCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: serviceCategoryService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SERVICE_CATEGORY_QUERY_KEYS.all(),
      });
      toast.success("Tạo danh mục dịch vụ thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Không thể tạo danh mục dịch vụ";
      toast.error(message);
    },
  });
};

export const useUpdateServiceCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => serviceCategoryService.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: SERVICE_CATEGORY_QUERY_KEYS.all(),
      });
      queryClient.invalidateQueries({
        queryKey: SERVICE_CATEGORY_QUERY_KEYS.detail(variables.id),
      });
      toast.success("Cập nhật danh mục dịch vụ thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Không thể cập nhật danh mục dịch vụ";
      toast.error(message);
    },
  });
};

export const useDeleteServiceCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: serviceCategoryService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SERVICE_CATEGORY_QUERY_KEYS.all(),
      });
      toast.success("Xóa danh mục dịch vụ thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Không thể xóa danh mục dịch vụ";
      toast.error(message);
    },
  });
};
