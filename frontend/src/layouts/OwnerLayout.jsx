import { Dock, DockIcon } from "@/components/magicui/dock";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  IconChartDots,
  IconUserSquareRounded,
  IconUsersGroup,
  IconSoccerField,
  IconCreditCard,
  IconBuildingStore,
  IconTrendingUp,
  IconLogout,
  IconHomeExclamation,
  IconBasketCheck,
} from "@tabler/icons-react";
import { useState, useEffect } from "react";
import { useOwnerLogout, useOwnerProfile } from "@/hooks/useOwnerAuth";
import { useOwnerStore } from "@/store/OwnerStore";
import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  IconUser,
  IconEdit,
  IconCamera,
  IconX,
  IconEye,
  IconEyeOff,
  IconLock,
} from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ownerService } from "@/services/owner.service";
import { toast } from "sonner";
import Loading from "@/components/Loading";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function OwnerLayout() {
  const [activeIcon, setActiveIcon] = useState("sportcenter");
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const logoutMutation = useOwnerLogout();
  const { user, isLoading } = useOwnerStore();
  const navigate = useNavigate();
  const location = useLocation();

  const { isLoading: profileLoading, error: profileError } = useOwnerProfile();

  useEffect(() => {
    if (profileError?.response?.status === 401) {
      navigate("/owner/login");
    }
  }, [profileError, navigate]);

  useEffect(() => {
    const path = location.pathname;
    if (path.includes("dashboard")) setActiveIcon("dashboard");
    else if (path.includes("managecourt")) setActiveIcon("court");
    else if (path.includes("manageemployee")) setActiveIcon("employee");
    else if (path.includes("sportscenterinfo")) setActiveIcon("info");
    else if (path.includes("manageservice")) setActiveIcon("payment");
    else if (path.includes("revenueforecast")) setActiveIcon("revenue");
    else if (path.includes("profile")) setActiveIcon("profile");
  }, [location.pathname]);

  const handleNavigation = (page, route) => {
    setActiveIcon(page);
    navigate(route);
  };

  const handleLogoutClick = () => {
    setLogoutDialogOpen(true);
  };

  const handleLogoutConfirm = () => {
    logoutMutation.mutate();
    setLogoutDialogOpen(false);
  };

  const handleProfileDialogOpen = () => {
    setProfileDialogOpen(true);
  };

  const handleProfileDialogClose = () => {
    setProfileDialogOpen(false);
  };

  return (
    <div className="relative min-h-screen w-full bg-[#f8fafc]">
      <div className="absolute bottom-0 left-0 right-0 top-0 bg-[linear-gradient(to_right,#0000001a_1px,transparent_1px),linear-gradient(to_bottom,#0000001a_1px,transparent_1px)] bg-[size:20px_20px] ">
        {/* Main content area - Chiếm hết trừ dock */}
        <div className="w-full h-full">
          <Outlet />
        </div>

        {/* Dock ở bottom */}
        <div className="fixed bottom-5 left-1/2 transform -translate-x-1/2 z-50">
          <TooltipProvider delayDuration={500}>
            <Dock
              className="bg-white shadow-xl border border-gray-400 p-2"
              iconSize={50}
              iconMagnification={80}
              iconDistance={40}
            >
              {/* Dashboard */}
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className="cursor-pointer relative"
                      onClick={() =>
                        handleNavigation("dashboard", "/owner/dashboard")
                      }
                    >
                      <IconChartDots
                        size={30}
                        color="black"
                        stroke={1}
                        strokeLinejoin="miter"
                      />
                      {activeIcon === "dashboard" && (
                        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-black rounded-full"></div>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Thống kê</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>

              {/* Quản lý sân */}
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className="cursor-pointer relative"
                      onClick={() =>
                        handleNavigation("court", "/owner/managecourt")
                      }
                    >
                      <IconSoccerField
                        size={30}
                        color="black"
                        stroke={1}
                        strokeLinejoin="miter"
                      />
                      {activeIcon === "court" && (
                        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-black rounded-full"></div>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Quản lý sân</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>

              {/* Nhân viên */}
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className="cursor-pointer relative"
                      onClick={() =>
                        handleNavigation("employee", "/owner/manageemployee")
                      }
                    >
                      <IconUsersGroup
                        size={30}
                        color="black"
                        stroke={1}
                        strokeLinejoin="miter"
                      />
                      {activeIcon === "employee" && (
                        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-black rounded-full"></div>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Quản lý nhân viên</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>

              {/* Thông tin trung tâm */}
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className="cursor-pointer relative"
                      onClick={() =>
                        handleNavigation("info", "/owner/sportscenterinfo")
                      }
                    >
                      <IconBuildingStore
                        size={30}
                        color="black"
                        stroke={1}
                        strokeLinejoin="miter"
                      />
                      {activeIcon === "info" && (
                        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-black rounded-full"></div>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Thông tin trung tâm</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>

              {/* Phương thức thanh toán */}
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className="cursor-pointer relative"
                      onClick={() =>
                        handleNavigation("payment", "/owner/manageservice")
                      }
                    >
                      <IconBasketCheck
                        size={30}
                        color="black"
                        stroke={1}
                        strokeLinejoin="miter"
                      />
                      {activeIcon === "payment" && (
                        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-black rounded-full"></div>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Quản lý dịch vụ</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>

              <div className="w-px h-8 bg-gray-700 mx-2" />

              {/* Profile */}
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className="cursor-pointer relative"
                      onClick={handleProfileDialogOpen}
                    >
                      <IconUserSquareRounded
                        size={30}
                        color="black"
                        stroke={1}
                        strokeLinejoin="miter"
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Cập nhật thông tin</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>

              {/* Logout */}
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className="cursor-pointer relative"
                      onClick={handleLogoutClick}
                    >
                      <IconLogout
                        size={30}
                        color={isLoading ? "gray" : "black"}
                        stroke={1}
                        strokeLinejoin="miter"
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Đăng xuất</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
            </Dock>
          </TooltipProvider>
        </div>
      </div>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận đăng xuất</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn đăng xuất khỏi hệ thống quản lý? Tất cả dữ
              liệu chưa lưu sẽ bị mất.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogoutConfirm}
              disabled={logoutMutation.isPending}
              className="bg-black hover:bg-gray-800"
            >
              {logoutMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center">
                    <Loading />
                  </div>
                  <span>Đang đăng xuất...</span>
                </div>
              ) : (
                "Đăng xuất"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Profile Dialog */}
      <ProfileDialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
      />
    </div>
  );
}

function ProfileDialog({ open, onOpenChange }) {
  const { user } = useOwnerStore();
  const [tab, setTab] = useState("info");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    avatarFile: null,
  });
  const [previewAvatar, setPreviewAvatar] = useState(null);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const queryClient = useQueryClient();

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || "",
        phone: user.phone || "",
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
        avatarFile: null,
      });
      setPreviewAvatar(null);
      setIsEditingProfile(false);
      setIsEditingPassword(false);
      setTab("info");
    }
  }, [user, open]);

  const updateProfileMutation = useMutation({
    mutationFn: (data) => {
      const formDataToSend = new FormData();
      formDataToSend.append("userId", user.id);
      formDataToSend.append("fullName", data.fullName || user.fullName || "");
      formDataToSend.append("phone", data.phone || user.phone || "");
      if (data.avatarFile) {
        formDataToSend.append("avatar", data.avatarFile);
      }
      return ownerService.updateProfile(formDataToSend);
    },
    onSuccess: (response) => {
      toast.success("Cập nhật thông tin thành công");
      setIsEditingProfile(false);
      setPreviewAvatar(null);
      queryClient.invalidateQueries({ queryKey: ["ownerProfile"] });
      useOwnerStore.setState({ user: response.data });
    },
    onError: (error) => {
      const message =
        error.response?.data?.message || "Lỗi khi cập nhật thông tin";
      console.log("LỖI LÀ", error);
      toast.error(message);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data) => {
      return ownerService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
    },
    onSuccess: () => {
      toast.success("Đổi mật khẩu thành công");
      setFormData((prev) => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      }));
      setIsEditingPassword(false);
    },
    onError: (error) => {
      const message = error.response?.data?.message || "Lỗi khi đổi mật khẩu";
      toast.error(message);
      console.log("Lỗi đổi mật khẩu", error);
    },
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Kích thước ảnh không được vượt quá 5MB");
        return;
      }
      if (!file.type.startsWith("image/")) {
        toast.error("Vui lòng chọn file ảnh");
        return;
      }
      setFormData((prev) => ({
        ...prev,
        avatarFile: file,
      }));
      const reader = new FileReader();
      reader.onload = (e) => setPreviewAvatar(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveAvatar = () => {
    setFormData((prev) => ({
      ...prev,
      avatarFile: null,
    }));
    setPreviewAvatar(null);
  };

  const handleSaveProfile = () => {
    if (formData.fullName && formData.fullName.trim() === "") {
      toast.error("Họ tên không được để trống");
      return;
    }
    updateProfileMutation.mutate(formData);
  };

  const handleChangePassword = () => {
    if (!formData.currentPassword) {
      toast.error("Vui lòng nhập mật khẩu hiện tại");
      return;
    }
    if (!formData.newPassword) {
      toast.error("Vui lòng nhập mật khẩu mới");
      return;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }
    if (formData.newPassword.length < 6) {
      toast.error("Mật khẩu mới phải có ít nhất 6 ký tự");
      return;
    }
    changePasswordMutation.mutate(formData);
  };

  const handleCancelProfile = () => {
    setFormData((prev) => ({
      ...prev,
      fullName: user?.fullName || "",
      phone: user?.phone || "",
      avatarFile: null,
    }));
    setPreviewAvatar(null);
    setIsEditingProfile(false);
  };

  const handleCancelPassword = () => {
    setFormData((prev) => ({
      ...prev,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    }));
    setIsEditingPassword(false);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { label: "Hoạt động", variant: "default" },
      warning: { label: "Cảnh báo", variant: "destructive" },
      banned: { label: "Bị cấm", variant: "secondary" },
    };
    return statusConfig[status] || statusConfig.active;
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  if (!user) return null;

  const statusInfo = getStatusBadge(user.status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md h-[85vh] flex flex-col overflow-hidden scrollbar-hide">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <IconUser size={20} />
            Cập nhật thông tin
          </DialogTitle>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={setTab}
          className="flex-1 flex flex-col"
        >
          <TabsList className="w-full grid grid-cols-2 mb-4">
            <TabsTrigger value="info" className="font-medium">
              Thông tin
            </TabsTrigger>
            <TabsTrigger value="password" className="font-medium">
              Mật khẩu
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto scrollbar-hide px-1">
            <TabsContent value="info" className="mt-0 h-full">
              <div className="space-y-6 h-full flex flex-col">
                {/* Avatar Section */}
                <div className="flex flex-col items-center space-y-4 flex-shrink-0">
                  <div className="relative">
                    <div className="relative overflow-visible">
                      <Avatar className="w-20 h-20">
                        <AvatarImage
                          src={previewAvatar || user.avatarUrl}
                          alt={user.fullName}
                        />
                        <AvatarFallback className="text-lg">
                          {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      {isEditingProfile && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full">
                          <label
                            htmlFor="avatar-upload"
                            className="cursor-pointer"
                          >
                            <IconCamera size={20} className="text-white" />
                          </label>
                          <input
                            id="avatar-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarChange}
                            className="hidden"
                          />
                        </div>
                      )}
                    </div>
                    {isEditingProfile && previewAvatar && (
                      <Button
                        size="sm"
                        className="absolute -bottom-2 -right-5 w-6 h-6 rounded-full p-0 bg-black hover:bg-gray-700 text-white z-10"
                        onClick={handleRemoveAvatar}
                      >
                        <IconX size={12} />
                      </Button>
                    )}
                  </div>
                  <div className="text-center">
                    <h3 className="font-medium text-lg">{user.fullName}</h3>
                    <p className="text-sm text-gray-600">{user.email}</p>
                    <Badge variant={statusInfo.variant} className="mt-1">
                      {statusInfo.label}
                    </Badge>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="space-y-4 flex-1">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Họ và tên</Label>
                    <Input
                      id="fullName"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      disabled={!isEditingProfile}
                      className={!isEditingProfile ? "bg-gray-50" : ""}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      value={user.email}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Số điện thoại</Label>
                    <Input
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      disabled={!isEditingProfile}
                      className={!isEditingProfile ? "bg-gray-50" : ""}
                      placeholder="Nhập số điện thoại"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4 flex-shrink-0">
                  {!isEditingProfile ? (
                    <Button
                      onClick={() => setIsEditingProfile(true)}
                      className="flex-1 bg-black hover:bg-gray-800"
                      variant="default"
                    >
                      <IconEdit size={16} className="mr-2" />
                      Chỉnh sửa thông tin
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={handleCancelProfile}
                        variant="outline"
                        className="flex-1"
                        disabled={updateProfileMutation.isPending}
                      >
                        Hủy
                      </Button>
                      <Button
                        onClick={handleSaveProfile}
                        className="flex-1 bg-black hover:bg-gray-800"
                        disabled={updateProfileMutation.isPending}
                      >
                        {updateProfileMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4">
                              <Loading />
                            </div>
                            <span>Đang lưu...</span>
                          </div>
                        ) : (
                          "Lưu thông tin"
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="password" className="mt-0 h-full">
              <div className="space-y-6 h-full flex flex-col">
                {/* Avatar Section - Giống tab thông tin */}
                <div className="flex flex-col items-center space-y-4 flex-shrink-0">
                  <div className="relative">
                    <Avatar className="w-20 h-20">
                      <AvatarImage
                        src={previewAvatar || user.avatarUrl}
                        alt={user.fullName}
                      />
                      <AvatarFallback className="text-lg">
                        {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="text-center">
                    <h3 className="font-medium text-lg">{user.fullName}</h3>
                    <p className="text-sm text-gray-600">{user.email}</p>
                    <Badge variant={statusInfo.variant} className="mt-1">
                      {statusInfo.label}
                    </Badge>
                  </div>
                </div>

                {/* Password Fields */}
                <div className="space-y-4 flex-1">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Mật khẩu hiện tại</Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        name="currentPassword"
                        type={showPasswords.current ? "text" : "password"}
                        value={formData.currentPassword}
                        onChange={handleInputChange}
                        disabled={!isEditingPassword}
                        className={!isEditingPassword ? "bg-gray-50" : ""}
                        placeholder="Nhập mật khẩu hiện tại"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => togglePasswordVisibility("current")}
                        tabIndex={-1}
                      >
                        {showPasswords.current ? (
                          <IconEyeOff size={16} />
                        ) : (
                          <IconEye size={16} />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">Mật khẩu mới</Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        name="newPassword"
                        type={showPasswords.new ? "text" : "password"}
                        value={formData.newPassword}
                        onChange={handleInputChange}
                        disabled={!isEditingPassword}
                        className={!isEditingPassword ? "bg-gray-50" : ""}
                        placeholder="Nhập mật khẩu mới"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => togglePasswordVisibility("new")}
                        tabIndex={-1}
                      >
                        {showPasswords.new ? (
                          <IconEyeOff size={16} />
                        ) : (
                          <IconEye size={16} />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">
                      Xác nhận mật khẩu mới
                    </Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showPasswords.confirm ? "text" : "password"}
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        disabled={!isEditingPassword}
                        className={!isEditingPassword ? "bg-gray-50" : ""}
                        placeholder="Nhập lại mật khẩu mới"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => togglePasswordVisibility("confirm")}
                        tabIndex={-1}
                      >
                        {showPasswords.confirm ? (
                          <IconEyeOff size={16} />
                        ) : (
                          <IconEye size={16} />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4 flex-shrink-0">
                  {!isEditingPassword ? (
                    <Button
                      onClick={() => setIsEditingPassword(true)}
                      className="flex-1 bg-black hover:bg-gray-800"
                      variant="default"
                    >
                      <IconEdit size={16} className="mr-2" />
                      Đổi mật khẩu
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={handleCancelPassword}
                        variant="outline"
                        className="flex-1"
                        disabled={changePasswordMutation.isPending}
                      >
                        Hủy
                      </Button>
                      <Button
                        onClick={handleChangePassword}
                        className="flex-1 bg-black hover:bg-gray-800"
                        disabled={changePasswordMutation.isPending}
                      >
                        {changePasswordMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4">
                              <Loading />
                            </div>
                            <span>Đang đổi...</span>
                          </div>
                        ) : (
                          "Lưu mật khẩu"
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
