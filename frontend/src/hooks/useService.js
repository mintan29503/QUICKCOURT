import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { serviceService } from "@/services/service.service";
import { toast } from "sonner";

export const SERVICE_QUERY_KEYS = {
  all: () => ["services"],
  lists: () => [...SERVICE_QUERY_KEYS.all(), "list"],
  list: (filters) => [...SERVICE_QUERY_KEYS.lists(), { filters }],
  details: () => [...SERVICE_QUERY_KEYS.all(), "detail"],
  detail: (id) => [...SERVICE_QUERY_KEYS.details(), id],
  bySportCenter: (sportCenterId) => [
    ...SERVICE_QUERY_KEYS.all(),
    "sportCenter",
    sportCenterId,
  ],
  byCategory: (categoryId) => [
    ...SERVICE_QUERY_KEYS.all(),
    "category",
    categoryId,
  ],
};

export const useServices = (options = {}) => {
  return useQuery({
    queryKey: SERVICE_QUERY_KEYS.lists(),
    queryFn: serviceService.getAll,
    ...options,
  });
};

export const useService = (id, options = {}) => {
  return useQuery({
    queryKey: SERVICE_QUERY_KEYS.detail(id),
    queryFn: () => serviceService.getById(id),
    enabled: !!id,
    ...options,
  });
};

export const useServicesBySportCenter = (sportCenterId, options = {}) => {
  return useQuery({
    queryKey: SERVICE_QUERY_KEYS.bySportCenter(sportCenterId),
    queryFn: () => serviceService.getBySportCenter(sportCenterId),
    enabled: !!sportCenterId,
    ...options,
  });
};

export const useServicesByCategory = (categoryId, options = {}) => {
  return useQuery({
    queryKey: SERVICE_QUERY_KEYS.byCategory(categoryId),
    queryFn: () => serviceService.getByCategory(categoryId),
    enabled: !!categoryId,
    ...options,
  });
};

export const useCreateService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: serviceService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SERVICE_QUERY_KEYS.all(),
      });
      toast.success("Tạo dịch vụ thành công!");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Không thể tạo dịch vụ";
      toast.error(message);
    },
  });
};

export const useUpdateService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => serviceService.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: SERVICE_QUERY_KEYS.all(),
      });
      queryClient.invalidateQueries({
        queryKey: SERVICE_QUERY_KEYS.detail(variables.id),
      });
      toast.success("Cập nhật dịch vụ thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Không thể cập nhật dịch vụ";
      toast.error(message);
    },
  });
};

export const useDeleteService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: serviceService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: SERVICE_QUERY_KEYS.all(),
      });
      toast.success("Xóa dịch vụ thành công!");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Không thể xóa dịch vụ";
      toast.error(message);
    },
  });
};

export const useSearchServices = (query, options = {}) => {
  return useQuery({
    queryKey: [...SERVICE_QUERY_KEYS.lists(), "search", query],
    queryFn: () => serviceService.search(query),
    enabled: !!query && Object.keys(query).length > 0,
    ...options,
  });
};

export const useUpdateServiceQuantity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, quantity }) =>
      serviceService.updateQuantity(id, quantity),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: SERVICE_QUERY_KEYS.all(),
      });
      queryClient.invalidateQueries({
        queryKey: SERVICE_QUERY_KEYS.detail(variables.id),
      });
      toast.success("Cập nhật số lượng thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Không thể cập nhật số lượng";
      toast.error(message);
    },
  });
};
