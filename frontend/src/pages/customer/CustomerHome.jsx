import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAllSportCenters } from "@/hooks/useSportCenter";
import { useRecommendations } from "@/hooks/useRecommendation";
import { useProvinces, useWards } from "@/hooks/useAddress";
import { useCourtTypes } from "@/hooks/useCourtType";
import { AddressCombobox } from "@/components/AddressCombobox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Search, Star, TrendingUp, Sparkles } from "lucide-react";
import { IconBolt, IconLocationPin } from "@tabler/icons-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCustomerStore } from "@/store/CustomerStore";

import { Trophy, Award, Flame } from "lucide-react";
import { MapPin } from "lucide-react";

const SCROLL_POSITION_KEY = "customer-home-scroll-position";

export default function CustomerHome() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useCustomerStore();

  const {
    data: sportCentersData,
    isLoading: isLoadingSportCenters,
    isError: isErrorSportCenters,
  } = useAllSportCenters();

  const { data: recommendationsData, isLoading: isLoadingRecommendations } =
    useRecommendations({
      enabled: !!user,
    });

  const { data: courtTypesData, isLoading: isLoadingCourtTypes } =
    useCourtTypes();

  const [sportCenters, setSportCenters] = useState([]);
  const [courtTypes, setCourtTypes] = useState([]);

  const [filters, setFilters] = useState({
    courtTypeId: "all",
    province: "",
    ward: "",
    search: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const hasInitialized = useRef(false);
  const initialFiltersRef = useRef(null);
  const hasRestoredScroll = useRef(false);
  const isReadyToRestoreScroll = useRef(false);

  const { data: provinces = [], isLoading: loadingProvinces } = useProvinces();

  const { data: wards = [], isLoading: loadingWards } = useWards(
    filters.province
  );

  const mainContainerRef = useRef(null);
  const [filterPosition, setFilterPosition] = useState({ top: 50, left: 50 });

  console.warn("🔍 RENDER:", {
    currentPage,
    urlPage: searchParams.get("page"),
    hasInitialized: hasInitialized.current,
    hasRestoredScroll: hasRestoredScroll.current,
  });

  const saveScrollPosition = () => {
    const scrollPosition = {
      x: window.pageXOffset || document.documentElement.scrollLeft,
      y: window.pageYOffset || document.documentElement.scrollTop,
      timestamp: Date.now(),
    };

    try {
      sessionStorage.setItem(
        SCROLL_POSITION_KEY,
        JSON.stringify(scrollPosition)
      );
      console.warn("💾 SCROLL SAVED:", scrollPosition);
    } catch (error) {
      console.warn("❌ Failed to save scroll position:", error);
    }
  };

  const restoreScrollPosition = () => {
    if (hasRestoredScroll.current) return;

    try {
      const savedPosition = sessionStorage.getItem(SCROLL_POSITION_KEY);
      if (savedPosition) {
        const position = JSON.parse(savedPosition);

        if (Date.now() - position.timestamp < 5 * 60 * 1000) {
          console.warn("🔄 RESTORING SCROLL to:", position);

          setTimeout(() => {
            window.scrollTo({
              left: position.x,
              top: position.y,
              behavior: "smooth",
            });
            hasRestoredScroll.current = true;

            setTimeout(() => {
              sessionStorage.removeItem(SCROLL_POSITION_KEY);
              console.warn("✅ SCROLL RESTORED and cleaned");
            }, 1000);
          }, 200);
        } else {
          sessionStorage.removeItem(SCROLL_POSITION_KEY);
          console.warn("🗑️ Old scroll position cleaned");
        }
      }
    } catch (error) {
      console.warn("❌ Failed to restore scroll position:", error);
    }
  };

  useEffect(() => {
    if (hasInitialized.current) return;

    const pageFromUrl = parseInt(searchParams.get("page")) || 1;

    const courtTypeFromUrl = searchParams.get("courtType") || "all";
    const provinceFromUrl = searchParams.get("province") || "";
    const wardFromUrl = searchParams.get("ward") || "";
    const searchFromUrl = searchParams.get("search") || "";

    const initialFilters = {
      courtTypeId: courtTypeFromUrl,
      province: provinceFromUrl,
      ward: wardFromUrl,
      search: searchFromUrl,
    };

    console.warn("🏁 INITIAL SETUP from URL:", {
      page: pageFromUrl,
      filters: initialFilters,
    });

    initialFiltersRef.current = initialFilters;

    setCurrentPage(pageFromUrl);
    setFilters(initialFilters);

    hasInitialized.current = true;
    isReadyToRestoreScroll.current = true;
  }, []);

  useEffect(() => {
    if (!hasInitialized.current) return;

    const pageFromUrl = parseInt(searchParams.get("page")) || 1;

    if (pageFromUrl !== currentPage) {
      console.warn(
        "🔄 BROWSER NAVIGATION: Sync page from",
        currentPage,
        "to",
        pageFromUrl
      );
      setCurrentPage(pageFromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    if (
      isReadyToRestoreScroll.current &&
      !hasRestoredScroll.current &&
      sportCenters.length > 0 &&
      !isLoadingSportCenters &&
      !isLoadingCourtTypes &&
      (!user || !isLoadingRecommendations)
    ) {
      console.warn("📋 DATA READY - Attempting to restore scroll");
      restoreScrollPosition();
    }
  }, [
    sportCenters,
    isLoadingSportCenters,
    isLoadingCourtTypes,
    isLoadingRecommendations,
    user,
  ]);

  useEffect(() => {
    function calculateFilterPosition() {
      if (mainContainerRef.current && window.innerWidth >= 768) {
        const rect = mainContainerRef.current.getBoundingClientRect();
        const paddingLeft = 16;
        setFilterPosition({
          top: 96,
          left: rect.left + paddingLeft,
          width: rect.width * (2 / 12) - paddingLeft,
        });
      }
    }

    calculateFilterPosition();
    window.addEventListener("resize", calculateFilterPosition);

    return () => {
      window.removeEventListener("resize", calculateFilterPosition);
    };
  }, []);

  useEffect(() => {
    if (sportCentersData?.success && Array.isArray(sportCentersData.data)) {
      let processedSportCenters = [...sportCentersData.data];

      if (user) {
        if (
          recommendationsData?.success &&
          Array.isArray(recommendationsData.data) &&
          recommendationsData.data.length > 0
        ) {
          const recommendations = recommendationsData.data;

          const recommendedIds = recommendations.slice(0, 8).map((rec) => {
            return typeof rec.sportCenterId === "object"
              ? rec.sportCenterId._id
              : rec.sportCenterId;
          });

          console.log(
            "📊 User logged in - ML Recommended IDs:",
            recommendedIds
          );

          const recommendedCenters = [];
          const otherCenters = [];

          processedSportCenters.forEach((center) => {
            if (recommendedIds.includes(center._id)) {
              const recommendIndex = recommendedIds.indexOf(center._id);
              recommendedCenters[recommendIndex] = center;
            } else {
              otherCenters.push(center);
            }
          });

          const validRecommendedCenters = recommendedCenters.filter(Boolean);

          otherCenters.sort((a, b) => {
            const ratingA = a.avgRating || 0;
            const ratingB = b.avgRating || 0;

            if (ratingB !== ratingA) {
              return ratingB - ratingA;
            }

            const dateA = new Date(a.createdAt || 0);
            const dateB = new Date(b.createdAt || 0);

            return dateB - dateA;
          });

          processedSportCenters = [...validRecommendedCenters, ...otherCenters];

          console.log("✅ Using ML Recommendations");
          console.log(
            "📊 ML Recommended Centers Found:",
            validRecommendedCenters.length
          );
          console.log(
            "📊 Others sorted by rating & createdAt:",
            otherCenters.length
          );
        } else {
          console.log(
            "⚠️ User logged in but no ML recommendations data - Using fallback logic with 'Đề xuất' tag"
          );

          processedSportCenters.sort(
            (a, b) =>
              (b.recommendationScore || 0) - (a.recommendationScore || 0)
          );

          const topRatedCenters = processedSportCenters.slice(0, 8);
          const otherCenters = processedSportCenters.slice(8);

          otherCenters.sort((a, b) => {
            const ratingA = a.avgRating || 0;
            const ratingB = b.avgRating || 0;

            if (ratingB !== ratingA) {
              return ratingB - ratingA;
            }

            const dateA = new Date(a.createdAt || 0);
            const dateB = new Date(b.createdAt || 0);

            return dateB - dateA;
          });

          processedSportCenters = [...topRatedCenters, ...otherCenters];

          console.log("📊 Fallback - Top Rated Centers as 'Đề xuất': 8");
          console.log(
            "📊 Others sorted by rating & createdAt:",
            otherCenters.length
          );
        }
      } else {
        processedSportCenters.sort(
          (a, b) => (b.recommendationScore || 0) - (a.recommendationScore || 0)
        );

        const topRatedCenters = processedSportCenters.slice(0, 8);
        const otherCenters = processedSportCenters.slice(8);

        otherCenters.sort((a, b) => {
          const ratingA = a.avgRating || 0;
          const ratingB = b.avgRating || 0;

          if (ratingB !== ratingA) {
            return ratingB - ratingA;
          }

          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);

          return dateB - dateA;
        });

        processedSportCenters = [...topRatedCenters, ...otherCenters];

        console.log("📊 Guest user - Top Rated Centers as 'Nổi bật': 8");
        console.log(
          "📊 Others sorted by rating & createdAt:",
          otherCenters.length
        );
      }

      setSportCenters(processedSportCenters);
    }
  }, [sportCentersData, recommendationsData, user]);

  useEffect(() => {
    if (courtTypesData?.success && Array.isArray(courtTypesData.data)) {
      setCourtTypes(courtTypesData.data);
    }
  }, [courtTypesData]);

  useEffect(() => {
    if (filters.province) {
      setFilters((prev) => ({ ...prev, ward: "" }));
    }
  }, [filters.province]);

  const handleCourtTypeChange = (courtTypeId) => {
    setFilters((prev) => ({ ...prev, courtTypeId }));
  };

  const handleProvinceChange = (code, option) => {
    setFilters((prev) => ({ ...prev, province: code }));
  };

  const handleWardChange = (code, option) => {
    setFilters((prev) => ({ ...prev, ward: code }));
  };

  const handleSearchChange = (e) => {
    setFilters((prev) => ({ ...prev, search: e.target.value }));
  };

  const resetFilters = () => {
    setFilters({
      courtTypeId: "all",
      province: "",
      ward: "",
      search: "",
    });
  };

  const handleSportCenterClick = (centerId) => {
    saveScrollPosition();

    const currentSearchParams = searchParams.toString();
    const queryString = currentSearchParams ? `?${currentSearchParams}` : "";

    console.warn(
      "🔗 NAVIGATION: Going to",
      `/customer/sportcenterdetail/${centerId}${queryString}`
    );
    console.warn("🔗 CURRENT URL PARAMS:", currentSearchParams);

    navigate(`/customer/sportcenterdetail/${centerId}${queryString}`);
  };

  const renderRating = (rating) => {
    const ratingValue = rating || 0;
    const stars = [];
    const fullStars = Math.floor(ratingValue);
    const hasHalfStar = ratingValue % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <Star
            key={i}
            className="w-3 h-3 fill-yellow-400/50 text-yellow-400"
          />
        );
      } else {
        stars.push(<Star key={i} className="w-3 h-3 text-gray-300" />);
      }
    }

    return (
      <div className="flex items-center gap-1 mb-1">
        <div className="flex">{stars}</div>
        <span className="text-xs text-gray-600">
          ({ratingValue.toFixed(1)})
        </span>
      </div>
    );
  };

  const filteredSportCenters = sportCenters.filter((center) => {
    const hasCourts = center.courts && center.courts.length > 0;

    const matchesCourtType =
      filters.courtTypeId === "all" ||
      (hasCourts &&
        center.courts.some(
          (court) =>
            court.courtTypeId && court.courtTypeId._id === filters.courtTypeId
        ));

    const matchesProvince =
      !filters.province ||
      (center.address?.province &&
        provinces.find((p) => p.code === filters.province)?.name ===
          center.address.province);

    const matchesWard =
      !filters.ward ||
      (center.address?.ward &&
        wards.find((w) => w.code === filters.ward)?.name ===
          center.address.ward);

    const searchLower = filters.search.toLowerCase();
    const matchesSearch =
      !filters.search ||
      center.name.toLowerCase().includes(searchLower) ||
      center.description?.toLowerCase().includes(searchLower);

    return matchesCourtType && matchesProvince && matchesWard && matchesSearch;
  });

  useEffect(() => {
    if (!hasInitialized.current || !initialFiltersRef.current) return; // Bỏ qua khi chưa khởi tạo xong

    const isFiltersChanged =
      filters.courtTypeId !== initialFiltersRef.current.courtTypeId ||
      filters.province !== initialFiltersRef.current.province ||
      filters.ward !== initialFiltersRef.current.ward ||
      filters.search !== initialFiltersRef.current.search;

    console.warn("🔍 FILTERS COMPARISON:", {
      current: filters,
      initial: initialFiltersRef.current,
      hasChanged: isFiltersChanged,
    });

    if (isFiltersChanged) {
      console.warn("🔄 FILTER CHANGED - Reset to page 1", filters);

      setCurrentPage(1);

      const newParams = new URLSearchParams(searchParams);
      newParams.delete("page");
      setSearchParams(newParams, { replace: true });
    }
  }, [filters]);

  const totalPages = Math.ceil(filteredSportCenters.length / itemsPerPage);

  const paginatedSportCenters = filteredSportCenters.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  console.warn("📊 PAGINATION CALC:", {
    totalCenters: filteredSportCenters.length,
    currentPage,
    totalPages,
    startIndex: (currentPage - 1) * itemsPerPage,
    endIndex: currentPage * itemsPerPage,
    itemsOnCurrentPage: paginatedSportCenters.length,
    hasInitialized: hasInitialized.current,
  });

  const handlePageChange = (pageNumber) => {
    console.warn("📄 PAGE CHANGE: From", currentPage, "to", pageNumber);

    setCurrentPage(pageNumber);

    const newParams = new URLSearchParams(searchParams);
    if (pageNumber === 1) {
      newParams.delete("page");
    } else {
      newParams.set("page", pageNumber.toString());
    }

    setSearchParams(newParams, { replace: true });

    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 100);
  };

  const PaginationComponent = () => {
    if (totalPages <= 1) return null;

    const pageNumbers = [];

    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);

    if (endPage - startPage < 4) {
      if (startPage === 1) {
        endPage = Math.min(5, totalPages);
      } else if (endPage === totalPages) {
        startPage = Math.max(1, totalPages - 4);
      }
    }

    if (startPage > 1) {
      pageNumbers.push(1);
      if (startPage > 2) {
        pageNumbers.push("...");
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pageNumbers.push("...");
      }
      pageNumbers.push(totalPages);
    }

    return (
      <div className="flex justify-center items-center mt-8 mb-4">
        <div className="flex flex-wrap gap-2">
          {/* Nút Previous */}
          <button
            onClick={() => currentPage > 1 && handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`px-3 py-2 rounded-md text-sm ${
              currentPage === 1
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-300"
            }`}
          >
            Trước
          </button>

          {/* Các số trang */}
          {pageNumbers.map((number, index) => (
            <button
              key={index}
              onClick={() =>
                typeof number === "number" && handlePageChange(number)
              }
              disabled={number === "..."}
              className={`px-3 py-2 rounded-md text-sm ${
                number === currentPage
                  ? "bg-[#00e6ad] text-white"
                  : number === "..."
                  ? "bg-white text-gray-500 cursor-default"
                  : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-300"
              }`}
            >
              {number}
            </button>
          ))}

          {/* Nút Next */}
          <button
            onClick={() =>
              currentPage < totalPages && handlePageChange(currentPage + 1)
            }
            disabled={currentPage === totalPages}
            className={`px-3 py-2 rounded-md text-sm ${
              currentPage === totalPages
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-300"
            }`}
          >
            Tiếp
          </button>
        </div>
      </div>
    );
  };

  if (
    isLoadingSportCenters ||
    isLoadingCourtTypes ||
    (user && isLoadingRecommendations)
  ) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (isErrorSportCenters) {
    return (
      <div className="flex justify-center items-center h-96">
        <p className="text-red-500">Đã xảy ra lỗi khi tải dữ liệu</p>
      </div>
    );
  }

  return (
    <div className="w-full py-8" ref={mainContainerRef}>
      <div className="flex flex-col md:flex-row gap-6 px-4 mt-20">
        {/* Trên mobile: hiển thị bình thường */}
        <div className="w-full md:hidden bg-white rounded-lg p-5 shadow-sm h-fit relative">
          {/* Ô tìm kiếm trên mobile - đã sửa để loại bỏ hiệu ứng focus */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-3">Tìm kiếm</h2>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500 pointer-events-none" />
              <Input
                type="text"
                placeholder="Tìm kiếm sân bóng..."
                className="pl-9 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-transparent focus-visible:border-transparent"
                value={filters.search}
                onChange={handleSearchChange}
              />
            </div>
          </div>

          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-3">Loại sân</h2>
            <div className="space-y-2">
              {isLoadingCourtTypes ? (
                <div className="flex items-center justify-center py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : (
                <Select
                  value={filters.courtTypeId}
                  onValueChange={handleCourtTypeChange}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Tất cả loại sân" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả loại sân</SelectItem>
                    {courtTypes.map((courtType) => (
                      <SelectItem key={courtType._id} value={courtType._id}>
                        <div className="flex items-center gap-2">
                          {courtType.imageIcon && (
                            <img
                              src={courtType.imageIcon}
                              alt={courtType.name}
                              className="w-4 h-4 object-contain"
                            />
                          )}
                          <span>{courtType.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <div className="mb-6">
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-sm text-gray-500">Tỉnh/Thành phố</p>
                <AddressCombobox
                  options={provinces}
                  value={filters.province}
                  onSelect={handleProvinceChange}
                  placeholder="Chọn tỉnh/thành phố"
                  searchPlaceholder="Tìm tỉnh/thành phố..."
                  loading={loadingProvinces}
                />
              </div>
              <div>
                <p className="mb-1 text-sm text-gray-500">Phường/Xã</p>
                <AddressCombobox
                  options={wards}
                  value={filters.ward}
                  onSelect={handleWardChange}
                  placeholder="Chọn phường/xã"
                  searchPlaceholder="Tìm phường/xã..."
                  disabled={!filters.province}
                  loading={loadingWards}
                />
              </div>
            </div>
          </div>

          <Button variant="outline" className="w-full" onClick={resetFilters}>
            Xóa bộ lọc
          </Button>
        </div>

        {/* Trên desktop: sử dụng fixed position */}
        {window.innerWidth >= 768 && (
          <div
            className="hidden md:block bg-white rounded-lg p-5 shadow-sm h-fit"
            style={{
              position: "fixed",
              top: 100,
              left: 15,
              width: filterPosition.width,
              maxHeight: "calc(100vh - 120px)",
              overflowY: "auto",
              zIndex: 40,
            }}
          >
            <div className="absolute top-4 right-4 bg-[#00e6ad] text-black font-semibold px-3 py-1 text-[14px]">
              {filteredSportCenters.length} Sân
            </div>

            {/* Ô tìm kiếm trên desktop - đã sửa để loại bỏ hiệu ứng focus */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-3">Tìm kiếm</h2>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500 pointer-events-none" />
                <Input
                  type="text"
                  placeholder="Tìm kiếm sân bóng..."
                  className="pl-9 focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-transparent focus-visible:border-transparent"
                  value={filters.search}
                  onChange={handleSearchChange}
                />
              </div>
            </div>

            <div className="mb-3">
              <h2 className="text-lg font-semibold mb-3">Loại sân</h2>
              <div className="space-y-2">
                {isLoadingCourtTypes ? (
                  <div className="flex items-center justify-center py-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                ) : (
                  <Select
                    value={filters.courtTypeId}
                    onValueChange={handleCourtTypeChange}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Tất cả loại sân" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả loại sân</SelectItem>
                      {courtTypes.map((courtType) => (
                        <SelectItem key={courtType._id} value={courtType._id}>
                          <div className="flex items-center gap-2">
                            {courtType.imageIcon && (
                              <img
                                src={courtType.imageIcon}
                                alt={courtType.name}
                                className="w-4 h-4 object-contain"
                              />
                            )}
                            <span>{courtType.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-3">Khu vực</h2>
              <div className="space-y-3">
                <div>
                  <AddressCombobox
                    options={provinces}
                    value={filters.province}
                    onSelect={handleProvinceChange}
                    placeholder="Chọn tỉnh/thành phố"
                    searchPlaceholder="Tìm tỉnh/thành phố..."
                    loading={loadingProvinces}
                  />
                </div>
                <div>
                  <AddressCombobox
                    options={wards}
                    value={filters.ward}
                    onSelect={handleWardChange}
                    placeholder="Chọn phường/xã"
                    searchPlaceholder="Tìm phường/xã..."
                    disabled={!filters.province}
                    loading={loadingWards}
                  />
                </div>
              </div>
            </div>

            <Button variant="outline" className="w-full" onClick={resetFilters}>
              Xóa bộ lọc
            </Button>
          </div>
        )}

        {/* Phần nội dung chính - giữ nguyên không thay đổi */}
        <div className="hidden md:block w-2/12"></div>

        <div className="w-full md:w-10/12">
          {filteredSportCenters.length === 0 ? (
            <div className="text-center p-12 bg-white rounded-lg shadow-sm">
              <h3 className="text-lg font-medium">
                Không tìm thấy sân thể thao
              </h3>
              <p className="text-gray-500 mt-2">
                Hãy thử điều chỉnh bộ lọc của bạn
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {paginatedSportCenters.map((center, index) => {
                  const isTopCenter = sportCenters.indexOf(center) < 8;

                  let badgeInfo = null;

                  if (isTopCenter) {
                    if (user) {
                      badgeInfo = {
                        label: "Đề xuất",
                        icon: Sparkles,
                        className:
                          "bg-gradient-to-r from-violet-500 to-fuchsia-500 border border-fuchsia-300 border-opacity-50",
                      };
                    } else {
                      badgeInfo = {
                        label: "Nổi bật",
                        icon: Flame,
                        className:
                          "bg-gradient-to-r from-yellow-400 to-red-500 border border-yellow-300 border-opacity-50",
                      };
                    }
                  }

                  return (
                    <Card
                      key={center._id}
                      className="overflow-hidden flex flex-col rounded-xl border border-gray-300 shadow-sm hover:shadow-lg transition-all duration-200 hover:scale-[1.02] p-0 group cursor-pointer relative"
                      onClick={() => handleSportCenterClick(center._id)}
                    >
                      {/* Hiển thị badge nếu là top center */}
                      {isTopCenter && (
                        <div
                          className={`absolute top-2 right-2 z-20 ${badgeInfo.className} text-white text-xs font-medium px-3 py-1 rounded-full shadow-md flex items-center gap-1.5 backdrop-blur-sm border-opacity-50`}
                        >
                          <badgeInfo.icon className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>{badgeInfo.label}</span>
                        </div>
                      )}

                      {/* Nội dung card - giữ nguyên */}
                      <div className="bg-white">
                        <div className="relative w-full">
                          <img
                            src={
                              center.bigImage ||
                              "/placeholders/sport-center-bg.jpg"
                            }
                            alt={center.name}
                            className="w-full h-40 object-cover rounded-t-xl"
                          />
                          <div className="absolute top-3 left-3 z-10">
                            <div className="w-12 h-12 rounded-md border-2 border-white overflow-hidden bg-white flex items-center justify-center shadow">
                              <img
                                src={
                                  center.avatarImage ||
                                  "/placeholders/sport-center-avatar.jpg"
                                }
                                alt={`${center.name} logo`}
                                className="w-full h-full object-contain"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="px-4 py-3 flex flex-col items-center transition-colors duration-200 group-hover:bg-[#00e6ad] border-b border-gray-200">
                          <span className="flex items-center gap-1 text-gray-600 text-sm font-medium group-hover:text-[#115C3A] transition-colors duration-200">
                            <IconBolt className="w-4 h-4 text-gray-600 group-hover:text-[#115C3A] transition-colors duration-200" />
                            Đặt sân ngay
                          </span>
                        </div>

                        <div className="px-4 pt-0 pb-3 mt-2 mb-1">
                          <div className="text-base font-semibold truncate mb-1">
                            {center.name}
                          </div>

                          {/* Rating */}
                          {renderRating(center.avgRating)}

                          {/* Địa chỉ - chỉ hiển thị province và ward */}
                          <div className="text-xs text-gray-500 flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-black stroke-[1]" />
                            <span>
                              {center.address?.ward &&
                                `${center.address.ward}, `}
                              {center.address?.province}
                            </span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Hiển thị component phân trang */}
              <PaginationComponent />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
