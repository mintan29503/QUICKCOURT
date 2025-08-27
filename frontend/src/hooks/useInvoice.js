import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invoiceService } from "@/services/invoice.service";
import { toast } from "sonner";

export const useInvoices = (params = {}, options = {}) => {
  return useQuery({
    queryKey: ["invoices", params],
    queryFn: () => invoiceService.getAll(params),
    ...options,
  });
};

export const useInvoice = (id, options = {}) => {
  return useQuery({
    queryKey: ["invoices", id],
    queryFn: () => invoiceService.getById(id),
    enabled: !!id,
    ...options,
  });
};

export const useInvoicesBySportCenter = (
  sportCenterId,
  params = {},
  options = {}
) => {
  return useQuery({
    queryKey: ["invoices", "sportCenter", sportCenterId, params],
    queryFn: () => invoiceService.getBySportCenter(sportCenterId, params),
    enabled: !!sportCenterId,
    ...options,
  });
};

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: invoiceService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success("Tạo hóa đơn thành công!");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Lỗi khi tạo hóa đơn";
      toast.error(message);
    },
  });
};

export const useCreateServiceInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: invoiceService.createServiceInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success("Tạo hóa đơn dịch vụ thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Lỗi khi tạo hóa đơn dịch vụ";
      toast.error(message);
    },
  });
};

export const useUpdateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => invoiceService.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoices", variables.id] });
      toast.success("Cập nhật hóa đơn thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Lỗi khi cập nhật hóa đơn";
      toast.error(message);
    },
  });
};

export const useDeleteInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: invoiceService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      toast.success("Xóa hóa đơn thành công!");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Lỗi khi xóa hóa đơn";
      toast.error(message);
    },
  });
};

export const usePrintInvoice = () => {
  return useMutation({
    mutationFn: invoiceService.getById,
    onSuccess: (data) => {
      toast.success("Lấy dữ liệu hóa đơn thành công!");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Lỗi khi lấy dữ liệu hóa đơn";
      toast.error(message);
    },
  });
};
