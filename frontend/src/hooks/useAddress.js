import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/utils/AxiosInstance";

const fetchProvinces = async () => {
  const response = await axiosInstance.get("/address/provinces");
  if (!response.data.success) {
    throw new Error("Failed to fetch provinces");
  }
  return response.data.data;
};

const fetchWardsByProvinceCode = async (provinceCode) => {
  if (!provinceCode) return [];

  const response = await axiosInstance.get(
    `/address/wards/province/${provinceCode}`
  );
  if (!response.data.success) {
    throw new Error("Failed to fetch wards");
  }
  return response.data.data;
};

const searchAddresses = async (query) => {
  if (!query || query.trim() === "") {
    return { provinces: [], wards: [] };
  }

  const response = await axiosInstance.get(
    `/address/search?q=${encodeURIComponent(query)}`
  );
  if (!response.data.success) {
    throw new Error("Failed to search addresses");
  }
  return response.data.data;
};

export const useProvinces = () => {
  return useQuery({
    queryKey: ["provinces"],
    queryFn: fetchProvinces,
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });
};

export const useWards = (provinceCode) => {
  return useQuery({
    queryKey: ["wards", provinceCode],
    queryFn: () => fetchWardsByProvinceCode(provinceCode),
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
    enabled: !!provinceCode,
  });
};

export const useSearchAddress = (query) => {
  return useQuery({
    queryKey: ["address-search", query],
    queryFn: () => searchAddresses(query),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    enabled: !!query && query.trim() !== "",
  });
};
