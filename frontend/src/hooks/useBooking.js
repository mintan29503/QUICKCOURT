import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "@/services/booking.service";
import { toast } from "sonner";

export const useBookings = (params = {}, options = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.append(key, value);
    }
  });

  return useQuery({
    queryKey: ["bookings", params],
    queryFn: () =>
      bookingService.getAll(
        queryParams.toString() ? `?${queryParams.toString()}` : ""
      ),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    ...options,
  });
};

export const useBookingsBySportCenter = (sportCenterId) => {
  return useQuery({
    queryKey: ["bookings", "sportCenter", sportCenterId],
    queryFn: () => bookingService.getBySportCenter(sportCenterId),
    enabled: !!sportCenterId,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useBookingsByCourt = (courtId) => {
  return useQuery({
    queryKey: ["bookings", "court", courtId],
    queryFn: () => bookingService.getByCourt(courtId),
    enabled: !!courtId,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useCreateBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: bookingService.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Lỗi khi tạo booking";
      toast.error(message);
      throw error;
    },
  });
};

export const useUpdateBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }) => {
      console.log("Hook - ID:", id);
      console.log("Hook - Data:", data);
      return bookingService.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Cập nhật booking thành công!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Lỗi khi cập nhật booking";
      toast.error(message);
      throw error;
    },
  });
};

export const useUpdateBookingStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }) => bookingService.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Lỗi khi cập nhật trạng thái";
      toast.error(message);
      throw error;
    },
  });
};

export const useDeleteBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: bookingService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Xóa booking thành công!");
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Lỗi khi xóa booking";
      toast.error(message);
      throw error;
    },
  });
};

export const useCheckAvailability = () => {
  return useMutation({
    mutationFn: bookingService.checkAvailability,
    onError: (error) => {
      const message =
        error.response?.data?.message || "Lỗi khi kiểm tra availability";
      toast.error(message);
    },
  });
};

export const useCreateWalkInBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: bookingService.create, // Dùng chung service create
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["courtOverview"] });
      return data;
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Lỗi khi tạo booking walk-in";
      toast.error(message);
      throw error;
    },
  });
};
