import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Loading from "@/components/Loading";
import {
  IconCalendar,
  IconChartBar,
  IconCoins,
  IconStar,
  IconUser,
  IconChevronRight,
  IconMessage,
  IconTicket,
  IconTimelineEvent,
  IconChartPie,
  IconShoppingBag,
  IconSearch,
} from "@tabler/icons-react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { sportCenterService } from "@/services/sportCenter.service";
import { reportService } from "@/services/report.service";
import { useOwnerStore } from "@/store/OwnerStore";
import DatePicker from "@/components/DatePicker";
import { useCommentsBySportCenter, useCommentStats } from "@/hooks/useComment";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
} from "recharts";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884d8",
  "#82ca9d",
];

const NoDataDisplay = ({ icon, message }) => (
  <div className="flex flex-col items-center justify-center py-12 h-full">
    {icon}
    <p className="text-gray-500 mt-4 text-center">{message}</p>
  </div>
);

const MOCK_DATA = {
  revenue: {
    total: 0,
    trend: 0,
    data: [],
    rating: 0,
    reviews: 0,
  },
  serviceRevenue: {
    total: 0,
    trend: 0,
    data: [],
    categories: [],
    topServices: [],
  },
  bookings: {
    total: 0,
    trend: 0,
    data: [],
  },
  timeSlots: [],
  courtUsage: [],
  recentReviews: [],
  combinedRevenueData: [],
};

const stringToDate = (dateString) => {
  if (!dateString) return null;

  const parts = dateString.split("-");
  if (parts.length === 3) {
    return new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2]),
      12,
      0,
      0
    );
  }

  return null;
};

const dateToString = (date) => {
  if (!date || !(date instanceof Date)) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function OwnerDashBoard() {
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [shouldFetch, setShouldFetch] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [fetchCounter, setFetchCounter] = useState(0);

  const [imageModal, setImageModal] = useState({
    isOpen: false,
    images: [],
    currentIndex: 0,
  });

  const { user } = useOwnerStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    const currentDate = new Date();
    const firstDay = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1,
      12,
      0,
      0
    );
    const lastDay = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0,
      12,
      0,
      0
    );

    setStartDate(dateToString(firstDay));
    setEndDate(dateToString(lastDay));
  }, []);

  const { data: sportCentersResponse, isLoading: sportCenterLoading } =
    useQuery({
      queryKey: ["mySportCenters"],
      queryFn: () => sportCenterService.getByOwner(),
    });

  const sportCenter = sportCentersResponse?.data?.[0];
  const sportCenterId = sportCenter?._id || "";

  const { data: commentsResponse, isLoading: commentsLoading } =
    useCommentsBySportCenter(sportCenterId, {
      enabled: !!sportCenterId,
    });

  const { data: statsResponse, isLoading: statsLoading } = useCommentStats(
    sportCenterId,
    {
      enabled: !!sportCenterId,
    }
  );

  const allComments = commentsResponse?.data || [];
  const commentStats = {
    totalComments: statsResponse?.data?.totalComments || 0,
    averageRating: statsResponse?.data?.averageRating || 0,
    ratingCounts: {
      1: statsResponse?.data?.rating1 || 0,
      2: statsResponse?.data?.rating2 || 0,
      3: statsResponse?.data?.rating3 || 0,
      4: statsResponse?.data?.rating4 || 0,
      5: statsResponse?.data?.rating5 || 0,
    },
  };

  const allReviews = allComments.sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  useEffect(() => {
    if (sportCenterId && startDate && endDate && !initialLoadComplete) {
      setShouldFetch(true);
      setInitialLoadComplete(true);
      setFetchCounter((prev) => prev + 1);
    }
  }, [sportCenterId, initialLoadComplete]);

  const {
    data: dashboardData,
    isLoading: dashboardLoading,
    isError,
  } = useQuery({
    queryKey: ["dashboardData", sportCenterId, fetchCounter],
    queryFn: () => {
      console.log("Calling API with params:", {
        startDate,
        endDate,
        sportCenterId,
      });
      return reportService.getDashboardData(startDate, endDate, sportCenterId);
    },
    enabled: !!sportCenterId && !!startDate && !!endDate && shouldFetch,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    onError: (error) => {
      console.error("Lỗi khi lấy dữ liệu dashboard:", error);
      toast.error("Không thể lấy dữ liệu thống kê. Vui lòng thử lại sau.");
    },
  });

  const handleStartDateChange = (date) => {
    const dateString = dateToString(date);
    setStartDate(dateString);

    if (endDate && dateString) {
      const startDateObj = stringToDate(dateString);
      const endDateObj = stringToDate(endDate);

      if (startDateObj > endDateObj) {
        setEndDate(null);
        toast.warning("Ngày bắt đầu không thể lớn hơn ngày kết thúc");
      }
    }
  };

  const handleEndDateChange = (date) => {
    const dateString = dateToString(date);

    if (startDate && dateString) {
      const startDateObj = stringToDate(startDate);
      const endDateObj = stringToDate(dateString);

      if (endDateObj < startDateObj) {
        toast.warning("Ngày kết thúc không thể nhỏ hơn ngày bắt đầu");
        return;
      }
    }

    setEndDate(dateString);
  };

  const handleApplyDateRange = () => {
    if (!startDate || !endDate) {
      toast.error("Vui lòng chọn cả ngày bắt đầu và ngày kết thúc");
      return;
    }

    setFetchCounter((prev) => prev + 1);
    setShouldFetch(true);
    toast.success("Đang cập nhật dữ liệu...");
  };

  const revenue =
    {
      ...dashboardData?.data?.revenue,
      rating: commentStats.averageRating || 0,
      reviews: commentStats.totalComments || 0,
    } || MOCK_DATA.revenue;

  const bookings = dashboardData?.data?.bookings || MOCK_DATA.bookings;
  const serviceRevenue =
    dashboardData?.data?.serviceRevenue || MOCK_DATA.serviceRevenue;
  const courtUsage = dashboardData?.data?.courtUsage || MOCK_DATA.courtUsage;
  const timeSlots = dashboardData?.data?.timeSlots || MOCK_DATA.timeSlots;
  const combinedRevenueData = dashboardData?.data?.combinedRevenueData || [];

  const isLoading =
    sportCenterLoading || dashboardLoading || commentsLoading || statsLoading;

  if (isLoading) {
    return <Loading />;
  }

  const handleOpenImageGallery = (images, startIndex = 0) => {
    setImageModal({
      isOpen: true,
      images,
      currentIndex: startIndex,
    });
  };

  const handleCloseImageGallery = () => {
    setImageModal({
      isOpen: false,
      images: [],
      currentIndex: 0,
    });
  };

  const navigateImages = (direction) => {
    const { images, currentIndex } = imageModal;
    let newIndex;

    if (direction === "next") {
      newIndex = (currentIndex + 1) % images.length;
    } else {
      newIndex = (currentIndex - 1 + images.length) % images.length;
    }

    setImageModal((prev) => ({
      ...prev,
      currentIndex: newIndex,
    }));
  };

  return (
    <div className="h-full w-full p-6 pb-24 bg-gray-50 overflow-y-auto scrollbar-hide">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Xin chào, {user?.fullName || "Chủ sân"}
          </h1>
          <p className="text-gray-600 mt-1">
            Tổng quan hoạt động kinh doanh của{" "}
            {sportCenter?.name || "trung tâm thể thao"}
          </p>
        </div>

        {/* Bộ chọn khoảng thời gian */}
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="grid grid-cols-2 gap-4 flex-1">
                <div>
                  <Label htmlFor="startDate" className="mb-1 block">
                    Từ ngày
                  </Label>
                  <DatePicker
                    id="startDate"
                    value={startDate ? stringToDate(startDate) : null}
                    onValueChange={handleStartDateChange}
                    placeholder="Chọn ngày bắt đầu"
                  />
                </div>
                <div>
                  <Label htmlFor="endDate" className="mb-1 block">
                    Đến ngày
                  </Label>
                  <DatePicker
                    id="endDate"
                    value={endDate ? stringToDate(endDate) : null}
                    onValueChange={handleEndDateChange}
                    placeholder="Chọn ngày kết thúc"
                    minDate={startDate ? stringToDate(startDate) : null}
                  />
                </div>
              </div>
              <div className="self-end">
                <Button
                  onClick={handleApplyDateRange}
                  disabled={!startDate || !endDate}
                  className="flex items-center gap-2"
                >
                  <IconSearch size={16} />
                  Áp dụng
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Thẻ thống kê tổng quan */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Doanh thu */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Tổng doanh thu
                  </p>
                  <h3 className="text-2xl font-bold mt-1">
                    {revenue.total !== undefined
                      ? formatCurrency(revenue.total)
                      : "Không có dữ liệu"}
                  </h3>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <IconCoins className="text-blue-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Doanh thu dịch vụ */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Doanh thu dịch vụ
                  </p>
                  <h3 className="text-2xl font-bold mt-1">
                    {serviceRevenue.total !== undefined
                      ? formatCurrency(serviceRevenue.total)
                      : "Không có dữ liệu"}
                  </h3>
                </div>
                <div className="h-12 w-12 bg-pink-100 rounded-full flex items-center justify-center">
                  <IconShoppingBag className="text-pink-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Số lượng booking */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Đơn đặt sân
                  </p>
                  <h3 className="text-2xl font-bold mt-1">
                    {bookings.total !== undefined
                      ? bookings.total
                      : "Không có dữ liệu"}
                  </h3>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                  <IconTicket className="text-green-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Đánh giá trung bình
                  </p>
                  <h3 className="text-2xl font-bold mt-1 flex items-center">
                    {commentStats.averageRating > 0 ? (
                      <>
                        {commentStats.averageRating.toFixed(1)}
                        <IconStar
                          className="text-yellow-500 ml-1 inline"
                          size={20}
                        />
                      </>
                    ) : (
                      "Chưa có đánh giá"
                    )}
                  </h3>
                  <p className="text-xs flex items-center mt-1 text-gray-500">
                    <span className="flex items-center">
                      {commentStats.totalComments > 0
                        ? `${commentStats.totalComments} đánh giá`
                        : "Chưa có đánh giá"}
                    </span>
                  </p>
                </div>
                <div className="h-12 w-12 bg-yellow-100 rounded-full flex items-center justify-center">
                  <IconMessage className="text-yellow-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Biểu đồ chính */}
        <Tabs defaultValue="revenue" className="w-full">
          <div className="flex justify-between items-center mb-4">
            <TabsList>
              <TabsTrigger value="revenue" className="flex items-center gap-1">
                <IconChartBar size={16} />
                <span>Doanh thu</span>
              </TabsTrigger>
              <TabsTrigger value="services" className="flex items-center gap-1">
                <IconShoppingBag size={16} />
                <span>Dịch vụ</span>
              </TabsTrigger>
              <TabsTrigger value="bookings" className="flex items-center gap-1">
                <IconTicket size={16} />
                <span>Đặt sân</span>
              </TabsTrigger>
              <TabsTrigger value="analysis" className="flex items-center gap-1">
                <IconChartPie size={16} />
                <span>Phân tích</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="revenue" className="mt-0">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <IconCoins className="mr-2" size={18} />
                  Doanh thu theo ngày (Sân - Dịch vụ)
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2">
                {combinedRevenueData.length > 0 ? (
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={combinedRevenueData}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip
                          formatter={(value) => formatCurrency(value)}
                          labelFormatter={(label) => `Ngày: ${label}`}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="total"
                          name="Tổng doanh thu"
                          stroke="#0088FE"
                          strokeWidth={2}
                          activeDot={{ r: 8 }}
                        />
                        <Bar
                          dataKey="court"
                          name="Doanh thu sân"
                          fill="#82ca9d"
                          stackId="stack"
                        />
                        <Bar
                          dataKey="service"
                          name="Doanh thu dịch vụ"
                          fill="#8884d8"
                          stackId="stack"
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <NoDataDisplay
                    icon={<IconChartBar size={48} className="text-gray-300" />}
                    message="Không có dữ liệu doanh thu trong khoảng thời gian này"
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="services" className="mt-0">
            {/* Biểu đồ doanh thu dịch vụ theo ngày - chiếm toàn bộ chiều ngang */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <IconShoppingBag className="mr-2" size={18} />
                  Doanh thu dịch vụ theo ngày
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2">
                {serviceRevenue.data && serviceRevenue.data.length > 0 ? (
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={serviceRevenue.data}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip
                          formatter={(value) => formatCurrency(value)}
                          labelFormatter={(label) => `Ngày: ${label}`}
                        />
                        <Legend />
                        <Bar
                          dataKey="serviceRevenue"
                          name="Doanh thu dịch vụ"
                          fill="#8884d8"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <NoDataDisplay
                    icon={
                      <IconShoppingBag size={48} className="text-gray-300" />
                    }
                    message="Không có dữ liệu doanh thu dịch vụ trong khoảng thời gian này"
                  />
                )}
              </CardContent>
            </Card>

            {/* Phân loại dịch vụ và Top dịch vụ trên cùng một hàng */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              {/* Phân tích loại dịch vụ */}
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <IconChartPie className="mr-2" size={18} />
                    Phân bổ doanh thu theo loại dịch vụ
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {serviceRevenue.categories &&
                  serviceRevenue.categories.length > 0 ? (
                    <div className="h-80 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={serviceRevenue.categories}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            nameKey="name"
                            label={({ name, percent }) =>
                              `${name}: ${(percent * 100).toFixed(0)}%`
                            }
                          >
                            {serviceRevenue.categories.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value) => formatCurrency(value)}
                          />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <NoDataDisplay
                      icon={
                        <IconChartPie size={48} className="text-gray-300" />
                      }
                      message="Không có dữ liệu phân loại dịch vụ"
                    />
                  )}
                </CardContent>
              </Card>

              {/* Top dịch vụ - Cải thiện UI */}
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <IconShoppingBag className="mr-2" size={18} />
                    Top dịch vụ bán chạy
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {serviceRevenue.topServices &&
                  serviceRevenue.topServices.length > 0 ? (
                    <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                      {serviceRevenue.topServices.map((service, index) => (
                        <div
                          key={index}
                          className="flex gap-3 p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border bg-white">
                            {service.image ? (
                              <img
                                src={service.image}
                                alt={service.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                <IconShoppingBag
                                  size={24}
                                  className="text-gray-400"
                                />
                              </div>
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="font-medium text-base flex items-center gap-2">
                                  <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded-full">
                                    #{index + 1}
                                  </span>
                                  {service.name}
                                </div>
                                <div className="text-xs text-gray-600 mt-1 flex gap-2">
                                  <span className="bg-gray-100 px-2 py-0.5 rounded-full">
                                    {service.category}
                                  </span>
                                  {service.attribute && (
                                    <span className="bg-gray-100 px-2 py-0.5 rounded-full">
                                      {service.attribute}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-semibold text-blue-700">
                                  {formatCurrency(service.value)}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  {service.quantity} đã bán ×{" "}
                                  {formatCurrency(service.price)}
                                </div>
                              </div>
                            </div>
                            <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (service.value /
                                      serviceRevenue.topServices[0].value) *
                                      100
                                  )}%`,
                                }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <NoDataDisplay
                      icon={
                        <IconShoppingBag size={48} className="text-gray-300" />
                      }
                      message="Không có dữ liệu top dịch vụ"
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="bookings" className="mt-0">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <IconCalendar className="mr-2" size={18} />
                  Đơn đặt sân theo ngày
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2">
                {bookings.data && bookings.data.length > 0 ? (
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={bookings.data}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip
                          formatter={(value) => `${value} đơn`}
                          labelFormatter={(label) => `Ngày: ${label}`}
                        />
                        <Legend />
                        <Bar
                          dataKey="bookings"
                          name="Số đơn đặt sân"
                          fill="#00C49F"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <NoDataDisplay
                    icon={<IconCalendar size={48} className="text-gray-300" />}
                    message="Không có dữ liệu đặt sân trong khoảng thời gian này"
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analysis" className="mt-0">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <IconTimelineEvent className="mr-2" size={18} />
                    Phân bổ đặt sân theo giờ
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2">
                  {timeSlots && timeSlots.length > 0 ? (
                    <div className="h-80 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={timeSlots}
                          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                          layout="vertical"
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" />
                          <YAxis dataKey="time" type="category" width={80} />
                          <Tooltip
                            formatter={(value) => `${value} đơn`}
                            labelFormatter={(label) => `Khung giờ: ${label}`}
                          />
                          <Legend />
                          <Bar
                            dataKey="bookings"
                            name="Số đơn đặt sân"
                            fill="#8884d8"
                            radius={[0, 4, 4, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <NoDataDisplay
                      icon={
                        <IconTimelineEvent
                          size={48}
                          className="text-gray-300"
                        />
                      }
                      message="Không có dữ liệu phân bổ khung giờ"
                    />
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center">
                    <IconChartPie className="mr-2" size={18} />
                    Tỷ lệ sử dụng sân
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {courtUsage && courtUsage.length > 0 ? (
                    <div className="h-80 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={courtUsage}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            nameKey="name"
                            label={({ name, percent }) =>
                              `${name}: ${(percent * 100).toFixed(0)}%`
                            }
                          >
                            {courtUsage.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => `${value}`} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <NoDataDisplay
                      icon={
                        <IconChartPie size={48} className="text-gray-300" />
                      }
                      message="Không có dữ liệu về tỷ lệ sử dụng sân"
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center">
                <IconMessage className="mr-2" size={18} />
                Tất cả đánh giá ({allReviews.length})
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-2 py-0">
            {allReviews && allReviews.length > 0 ? (
              <div className="space-y-4 max-h-[500px] overflow-y-auto scrollbar-hide pr-2">
                {allReviews.map((review) => (
                  <div
                    key={review._id}
                    className="p-3 bg-white rounded-lg border hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                          {review.customerId?.avatarImage ? (
                            <img
                              src={review.customerId.avatarImage}
                              alt={review.customerId.name}
                              className="h-8 w-8 rounded-full object-cover"
                            />
                          ) : (
                            <IconUser size={16} className="text-blue-600" />
                          )}
                        </div>
                        <div>
                          <div className="font-medium">
                            {review.customerId?.name || "Không có tên"}
                          </div>
                          <div className="text-xs text-gray-500">
                            {review.createdAt
                              ? new Date(review.createdAt).toLocaleDateString(
                                  "vi-VN"
                                )
                              : "Không có thời gian"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array(5)
                          .fill(0)
                          .map((_, i) => (
                            <IconStar
                              key={i}
                              size={16}
                              className={
                                i < review.rating
                                  ? "text-yellow-500 fill-current"
                                  : "text-gray-300"
                              }
                            />
                          ))}
                      </div>
                    </div>

                    <p className="text-gray-600 text-sm mb-3">
                      {review.content || "Không có nội dung"}
                    </p>

                    {review.commentImages &&
                      review.commentImages.length > 0 && (
                        <div className="mb-3">
                          <div className="grid grid-cols-4 lg:grid-cols-5 gap-2 max-w-[300px]">
                            {review.commentImages
                              .slice(0, 4)
                              .map((image, index) => (
                                <div
                                  key={index}
                                  className="relative aspect-square cursor-pointer group"
                                  onClick={() =>
                                    handleOpenImageGallery(
                                      review.commentImages,
                                      index
                                    )
                                  }
                                >
                                  <img
                                    src={image}
                                    alt={`Comment image ${index + 1}`}
                                    className="w-full h-full object-cover rounded-md transition-transform group-hover:scale-105"
                                  />

                                  {/* Hover effect */}
                                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 rounded-md transition-all duration-200"></div>
                                </div>
                              ))}

                            {review.commentImages.length > 4 && (
                              <div
                                className="relative aspect-square bg-black bg-opacity-60 rounded-md flex items-center justify-center cursor-pointer"
                                onClick={() =>
                                  handleOpenImageGallery(
                                    review.commentImages,
                                    4
                                  )
                                }
                              >
                                <div className="text-white font-medium text-center">
                                  <span className="text-lg">
                                    +{review.commentImages.length - 4}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                    <div className="mt-2 text-xs text-gray-500 flex items-center">
                      <span>
                        {review.bookingId?.courtId?.name || "Không có tên sân"}
                      </span>
                      {review.bookingId?.courtId?.sportCenterId?.name && (
                        <>
                          <span className="mx-1">•</span>
                          <span>
                            {review.bookingId.courtId.sportCenterId.name}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8">
                <IconMessage size={40} className="text-gray-300 mb-2" />
                <p className="text-gray-500">Chưa có đánh giá nào</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={imageModal.isOpen}
        onOpenChange={(open) =>
          !open && setImageModal((prev) => ({ ...prev, isOpen: false }))
        }
      >
        <DialogContent className="max-w-4xl p-0 bg-black border-none overflow-hidden max-h-[90vh]">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Close button */}
            <button
              onClick={handleCloseImageGallery}
              className="absolute top-2 right-2 z-50 bg-black bg-opacity-50 rounded-full p-1 text-white hover:bg-opacity-70"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Navigation buttons */}
            {imageModal.images.length > 1 && (
              <>
                <button
                  onClick={() => navigateImages("prev")}
                  className="absolute left-2 z-50 bg-black bg-opacity-50 rounded-full p-2 text-white hover:bg-opacity-70"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={() => navigateImages("next")}
                  className="absolute right-2 z-50 bg-black bg-opacity-50 rounded-full p-2 text-white hover:bg-opacity-70"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            {/* Current image */}
            {imageModal.images.length > 0 && (
              <div className="w-full h-full flex items-center justify-center p-4">
                <img
                  src={imageModal.images[imageModal.currentIndex]}
                  alt={`Full view ${imageModal.currentIndex + 1}`}
                  className="max-w-full max-h-[80vh] object-contain"
                />
              </div>
            )}

            {/* Image counter */}
            <div className="absolute bottom-4 left-0 right-0 text-center text-white">
              {imageModal.currentIndex + 1} / {imageModal.images.length}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
