import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCourts,
  createCourt,
  updateCourt,
  deleteCourt,
  getCourtOverviewData,
} from "@/services/court.service";
import { timeSlotPolicyService } from "@/services/timeSlotPolicy.service";

export const COURT_QUERY_KEYS = {
  all: ["courts"],
  lists: () => [...COURT_QUERY_KEYS.all, "list"],
  list: (sportCenterId) => [...COURT_QUERY_KEYS.lists(), sportCenterId],
  details: () => [...COURT_QUERY_KEYS.all, "detail"],
  detail: (id) => [...COURT_QUERY_KEYS.details(), id],
  timeSlotPolicies: (courtId) => [
    ...COURT_QUERY_KEYS.all,
    "timeSlotPolicies",
    courtId,
  ],
  overview: (sportCenterId, date) => [
    ...COURT_QUERY_KEYS.all,
    "overview",
    sportCenterId,
    date,
  ],
};

export const useCourts = (sportCenterId, options = {}) => {
  return useQuery({
    queryKey: COURT_QUERY_KEYS.list(sportCenterId),
    queryFn: () => getCourts(sportCenterId),
    enabled: !!sportCenterId,
    ...options,
  });
};

export const useCreateCourt = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCourt,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: COURT_QUERY_KEYS.lists() });
    },
  });
};

export const useUpdateCourt = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => updateCourt(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: COURT_QUERY_KEYS.lists() });
      queryClient.invalidateQueries({
        queryKey: COURT_QUERY_KEYS.detail(variables.id),
      });
    },
  });
};

export const useDeleteCourt = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCourt,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COURT_QUERY_KEYS.lists() });
    },
  });
};

export const useTimeSlotPolicies = (courtId, options = {}) => {
  return useQuery({
    queryKey: COURT_QUERY_KEYS.timeSlotPolicies(courtId),
    queryFn: () => timeSlotPolicyService.getByCourt(courtId),
    enabled: !!courtId,
    ...options,
  });
};

export const useBulkCreateTimeSlotPolicies = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ courtId, policies }) =>
      timeSlotPolicyService.bulkCreate(courtId, policies),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: COURT_QUERY_KEYS.timeSlotPolicies(variables.courtId),
      });
    },
  });
};

export const useDeleteTimeSlotPolicy = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: timeSlotPolicyService.delete,
    onSuccess: (data, policyId) => {
      queryClient.invalidateQueries({
        queryKey: COURT_QUERY_KEYS.timeSlotPolicies(),
      });
    },
    onError: (error) => {
      console.error("Delete policy error:", error);
    },
  });
};

export const useBulkDeleteTimeSlotPolicies = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: timeSlotPolicyService.bulkDelete,
    onSuccess: (data, policyIds) => {
      queryClient.invalidateQueries({
        queryKey: COURT_QUERY_KEYS.timeSlotPolicies(),
      });
    },
    onError: (error) => {
      console.error("Bulk delete policies error:", error);
    },
  });
};

export const useCourtOverviewData = (sportCenterId, date, options = {}) => {
  return useQuery({
    queryKey: ["court-overview", sportCenterId, date],
    queryFn: () => getCourtOverviewData(sportCenterId, date), // Sử dụng function đã import
    enabled: !!sportCenterId && !!date,
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: 3,
    ...options,
  });
};
