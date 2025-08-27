import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  IconUsers,
  IconBuilding,
  IconShoppingBag,
  IconCalendar,
  IconCoins,
  IconSearch,
  IconChartBar,
  IconChevronRight,
} from "@tabler/icons-react";
import { format, subDays } from "date-fns";
import { vi } from "date-fns/locale";
import { reportService } from "@/services/report.service";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import DatePicker from "@/components/DatePicker";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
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
} from "recharts";
import Loading from "@/components/Loading";

const NoDataDisplay = ({ icon, message }) => (
  <div className="flex flex-col items-center justify-center py-8">
    <div className="mb-2">{icon}</div>
    <p className="text-gray-500 text-center">{message}</p>
  </div>
);

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884d8",
  "#82ca9d",
];

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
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

export default function AdminDashBoard() {
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [shouldFetch, setShouldFetch] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [fetchCounter, setFetchCounter] = useState(0);

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState({ total: 0, data: [] });
  const [sportCenters, setSportCenters] = useState({
    total: 0,
    active: 0,
    banned: 0,
  });
  const [services, setServices] = useState({ total: 0, data: [] });
  const [bookings, setBookings] = useState({ total: 0, data: [] });
  const [revenue, setRevenue] = useState({ total: 0, data: [] });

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

  useEffect(() => {
    if (startDate && endDate && !initialLoadComplete) {
      setShouldFetch(true);
      setInitialLoadComplete(true);
      setFetchCounter((prev) => prev + 1);
    }
  }, [startDate, endDate, initialLoadComplete]);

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
    fetchDashboardData(startDate, endDate);
  };

  const fetchDashboardData = async (start, end) => {
    try {
      setLoading(true);
      const response = await reportService.getAdminDashboardData(start, end);

      if (response.success) {
        const { users, sportCenters, services, bookings, revenue } =
          response.data;
        setUsers(users || { total: 0, data: [] });
        setSportCenters(sportCenters || { total: 0, active: 0, banned: 0 });
        setServices(services || { total: 0, data: [] });
        setBookings(bookings || { total: 0, data: [] });
        setRevenue(revenue || { total: 0, data: [] });
      } else {
        toast.error("Không thể tải dữ liệu dashboard");
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Đã xảy ra lỗi khi tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startDate && endDate && shouldFetch) {
      fetchDashboardData(startDate, endDate);
      setShouldFetch(false);
    }
  }, [startDate, endDate, fetchCounter]);

  if (loading && initialLoadComplete) {
    return <Loading />;
  }

  return (
    <div className="h-full w-full p-6 pb-24 bg-gray-50 overflow-y-auto scrollbar-hide">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Dashboard quản trị
          </h1>
          <p className="text-gray-600 mt-1">Tổng quan hoạt động hệ thống</p>
        </div>

        {/* Date Range Picker */}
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
                  disabled={!startDate || !endDate || loading}
                  className="flex items-center gap-2"
                >
                  <IconSearch size={16} />
                  {loading ? "Đang tải..." : "Áp dụng"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Users Card */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Tổng số người dùng
                  </p>
                  <h3 className="text-2xl font-bold mt-1">
                    {users.total || 0}
                  </h3>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <IconUsers className="text-blue-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sport Centers Card */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Tổng số sân thể thao
                  </p>
                  <h3 className="text-2xl font-bold mt-1">
                    {sportCenters.total || 0}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {sportCenters.active || 0} đang hoạt động
                  </p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                  <IconBuilding className="text-green-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bookings Card */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Tổng số đặt sân
                  </p>
                  <h3 className="text-2xl font-bold mt-1">
                    {bookings.total || 0}
                  </h3>
                </div>
                <div className="h-12 w-12 bg-amber-100 rounded-full flex items-center justify-center">
                  <IconCalendar className="text-amber-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Revenue Card */}
          <Card className="shadow-md hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Doanh thu toàn hệ thống
                  </p>
                  <h3 className="text-2xl font-bold mt-1">
                    {formatCurrency(revenue.total || 0)}
                  </h3>
                </div>
                <div className="h-12 w-12 bg-red-100 rounded-full flex items-center justify-center">
                  <IconCoins className="text-red-600" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for detailed data */}
        <Tabs defaultValue="users" className="w-full">
          <div className="flex justify-between items-center mb-4">
            <TabsList>
              <TabsTrigger value="users" className="flex items-center gap-1">
                <IconUsers size={16} />
                <span>Người dùng</span>
              </TabsTrigger>
              <TabsTrigger
                value="sportCenters"
                className="flex items-center gap-1"
              >
                <IconBuilding size={16} />
                <span>Sân thể thao</span>
              </TabsTrigger>
              <TabsTrigger value="bookings" className="flex items-center gap-1">
                <IconCalendar size={16} />
                <span>Đặt sân</span>
              </TabsTrigger>
              <TabsTrigger value="revenue" className="flex items-center gap-1">
                <IconCoins size={16} />
                <span>Doanh thu</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Users Tab */}
          <TabsContent value="users" className="mt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <IconUsers className="mr-2" size={18} />
                    Phân bố người dùng theo vai trò
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {users.data && users.data.length > 0 ? (
                    <div className="h-80 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={users.data}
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
                            {users.data.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => value} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <NoDataDisplay
                      icon={<IconUsers size={48} className="text-gray-300" />}
                      message="Không có dữ liệu về người dùng"
                    />
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <IconUsers className="mr-2" size={18} />
                    Người dùng đăng ký theo ngày
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-2">
                  {users.registrationData &&
                  users.registrationData.length > 0 ? (
                    <div className="h-80 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={users.registrationData}
                          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" />
                          <YAxis />
                          <Tooltip
                            formatter={(value) => `${value} người dùng`}
                            labelFormatter={(label) => `Ngày: ${label}`}
                          />
                          <Legend />
                          <Bar
                            dataKey="count"
                            name="Số lượng đăng ký"
                            fill="#8884d8"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <NoDataDisplay
                      icon={<IconUsers size={48} className="text-gray-300" />}
                      message="Không có dữ liệu đăng ký người dùng"
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Sport Centers Tab */}
          <TabsContent value="sportCenters" className="mt-0">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <IconBuilding className="mr-2" size={18} />
                  Sân thể thao đăng ký theo ngày
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2">
                {sportCenters.registrationData &&
                sportCenters.registrationData.length > 0 ? (
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={sportCenters.registrationData}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip
                          formatter={(value) => `${value} sân`}
                          labelFormatter={(label) => `Ngày: ${label}`}
                        />
                        <Legend />
                        <Bar
                          dataKey="count"
                          name="Số lượng đăng ký"
                          fill="#00C49F"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <NoDataDisplay
                    icon={<IconBuilding size={48} className="text-gray-300" />}
                    message="Không có dữ liệu đăng ký sân thể thao"
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Bookings Tab */}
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
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip
                          formatter={(value) => `${value} đơn`}
                          labelFormatter={(label) => `Ngày: ${label}`}
                        />
                        <Legend />
                        <Bar
                          dataKey="count"
                          name="Số lượng đặt sân"
                          fill="#FFBB28"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <NoDataDisplay
                    icon={<IconCalendar size={48} className="text-gray-300" />}
                    message="Không có dữ liệu đặt sân"
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Revenue Tab */}
          <TabsContent value="revenue" className="mt-0">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  <IconCoins className="mr-2" size={18} />
                  Doanh thu toàn hệ thống theo ngày
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2">
                {revenue.data && revenue.data.length > 0 ? (
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={revenue.data}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip
                          formatter={(value) => formatCurrency(value)}
                          labelFormatter={(label) => `Ngày: ${label}`}
                        />
                        <Legend />
                        <Bar
                          dataKey="amount"
                          name="Doanh thu"
                          fill="#FF8042"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <NoDataDisplay
                    icon={<IconCoins size={48} className="text-gray-300" />}
                    message="Không có dữ liệu doanh thu"
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
