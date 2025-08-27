import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  IconMail,
  IconPhone,
  IconMapPin,
  IconCheck,
  IconSoccerField,
  IconBallTennis,
  IconBallBasketball,
  IconBallVolleyball,
  IconBrandFacebook,
  IconBrandZulip,
} from "@tabler/icons-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function Contact() {
  const stats = [
    { icon: IconSoccerField, label: "Sân Bóng Đá", count: "500+" },
    { icon: IconBallTennis, label: "Sân Tennis", count: "300+" },
    { icon: IconBallBasketball, label: "Sân Bóng Rổ", count: "150+" },
    { icon: IconBallVolleyball, label: "Sân Bóng Chuyền", count: "100+" },
  ];

  const benefits = [
    "Tăng doanh thu lên đến 40% nhờ tối ưu hóa lịch đặt",
    "Giảm 70% thời gian quản lý thủ công",
    "Tiếp cận hàng nghìn khách hàng tiềm năng",
    "Thanh toán online an toàn, nhanh chóng",
    "Hỗ trợ 24/7 từ đội ngũ chuyên nghiệp",
    "Miễn phí thiết lập và đào tạo sử dụng",
  ];

  return (
    <div className="w-full bg-white">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white py-20 relative overflow-hidden pt-36">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="z-10">
              <Badge className="bg-green-500 hover:bg-green-600 text-white mb-4">
                Dự án luận văn
              </Badge>
              <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
                QuickCourt
              </h1>
              <h2 className="text-2xl md:text-3xl mb-6 text-gray-300">
                Nền tảng quản lý sân thể thao thông minh
              </h2>
              <p className="text-xl text-gray-300 mb-8 leading-relaxed">
                Kết nối chủ sân với hàng nghìn người chơi thể thao. Tự động hóa
                quy trình đặt sân, thanh toán và quản lý - giúp tăng doanh thu
                và tiết kiệm thời gian.
              </p>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center">
                    <stat.icon
                      size={32}
                      className="mx-auto mb-2 text-green-400"
                    />

                    <div className="text-sm text-gray-400">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10">
              <div className="bg-gradient-to-br from-green-500/20 to-blue-500/20 rounded-2xl p-8 backdrop-blur-sm border border-white/10">
                <div className="text-center">
                  <h3 className="text-2xl font-bold mb-4">Dashboard Quản Lý</h3>
                  <p className="text-gray-300 mb-6">
                    Giao diện trực quan, dễ sử dụng cho mọi chủ sân
                  </p>
                  <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Background Effects */}
        <div className="absolute left-0 top-0 w-full h-full pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-green-500 opacity-10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-blue-500 opacity-10 rounded-full blur-3xl"></div>
        </div>
      </div>

      {/* Benefits Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Tại Sao Chọn QuickCourt?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Ý tưởng dự án nhằm giải quyết các vấn đề quản lý sân thể thao hiện
              tại
            </p>
            <Separator className="w-24 h-1 bg-green-500 mx-auto mt-6" />
          </div>

          <div className="bg-gray-50 rounded-2xl p-8">
            <h3 className="text-2xl font-bold text-center mb-8">
              Lợi Ích Dự Kiến Của Hệ Thống
            </h3>
            <div className="grid md:grid-cols-2 gap-6">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <IconCheck size={16} className="text-white" />
                  </div>
                  <span className="text-gray-700">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Quy Trình Hoạt Động Dự Kiến
            </h2>
            <Separator className="w-24 h-1 bg-green-500 mx-auto" />
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-white">1</span>
              </div>
              <h3 className="text-xl font-semibold mb-4">
                Đăng Ký & Thiết Lập
              </h3>
              <p className="text-gray-600">
                Tạo tài khoản, thêm thông tin sân và cấu hình giá cả, khung giờ
                hoạt động
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-white">2</span>
              </div>
              <h3 className="text-xl font-semibold mb-4">Tiếp Nhận Đặt Sân</h3>
              <p className="text-gray-600">
                Khách hàng tìm kiếm và đặt sân trực tuyến. Hệ thống tự động xử
                lý và thông báo
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-white">3</span>
              </div>
              <h3 className="text-xl font-semibold mb-4">
                Quản Lý & Phát Triển
              </h3>
              <p className="text-gray-600">
                Theo dõi doanh thu, quản lý lịch đặt và phân tích để tối ưu hóa
                kinh doanh
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Company Info Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Về Dự Án QuickCourt
            </h2>
            <Separator className="w-24 h-1 bg-green-500 mx-auto" />
          </div>

          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Project Info */}
            <div>
              <h3 className="text-2xl font-bold mb-6">Thông Tin Dự Án</h3>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                QuickCourt là dự án luận văn tốt nghiệp về nền tảng quản lý sân
                thể thao, được phát triển nhằm giải quyết các vấn đề thực tế
                trong việc quản lý và đặt sân thể thao hiện nay.
              </p>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <IconPhone size={24} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Số điện thoại</h4>
                    <p className="text-gray-600">0123 456 789</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <IconMail size={24} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Email</h4>
                    <p className="text-gray-600">contact@quickcourt.vn</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <IconBrandZulip size={24} className="text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Zalo</h4>
                    <p className="text-gray-600">0123 456 789</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <IconBrandFacebook size={24} className="text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Facebook</h4>
                    <p className="text-gray-600">fb.com/quickcourt.vn</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <IconMapPin size={24} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Địa chỉ</h4>
                    <p className="text-gray-600">Mỹ Lợi, Tiền Giang</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Mission & Vision */}
            <div>
              <Card className="shadow-lg mb-6">
                <CardHeader>
                  <CardTitle className="text-xl">Mục Tiêu Dự Án</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">
                    Xây dựng một nền tảng số hóa việc quản lý sân thể thao, giúp
                    chủ sân tối ưu hóa doanh thu và mang đến trải nghiệm tuyệt
                    vời cho người chơi thể thao.
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-lg mb-6">
                <CardHeader>
                  <CardTitle className="text-xl">Tầm Nhìn</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">
                    Phát triển thành một giải pháp hoàn chỉnh cho việc quản lý
                    sân thể thao, có thể áp dụng rộng rãi trong thực tế.
                  </p>
                </CardContent>
              </Card>

              <div className="p-6 bg-green-50 rounded-lg">
                <h4 className="font-semibold text-green-800 mb-2">
                  📚 Trạng Thái Dự Án
                </h4>
                <p className="text-green-700">
                  Dự án đang trong giai đoạn phát triển và hoàn thiện các tính
                  năng cốt lõi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="bg-gradient-to-r from-green-500 to-green-600 text-white py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            QuickCourt - Dự Án Luận Văn
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Cảm ơn bạn đã quan tâm đến dự án của chúng tôi
          </p>
          <div className="text-lg space-y-2">
            <p>📞 Điện thoại: 0123 456 789</p>
            <p>📧 Email: contact@quickcourt.vn</p>
            <p>💬 Zalo: 0123 456 789</p>
          </div>
        </div>
      </section>
    </div>
  );
}
