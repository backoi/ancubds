export type MucDich = {
  ma: string
  ten: string
  moTa: string
  coSo: string
  batBuoc: boolean
}

export const MUC_DICH: MucDich[] = [
  {
    ma: 'ACCOUNT_CORE',
    ten: 'Vận hành tài khoản',
    moTa: 'Họ tên, số điện thoại, email để đăng nhập, liên hệ về tin đăng và hỗ trợ bạn.',
    coSo: 'Hợp đồng — cần thiết để cung cấp dịch vụ',
    batBuoc: true,
  },
  {
    ma: 'PROPERTY_LEGAL_CHECK',
    ten: 'Thẩm định pháp lý tài sản',
    moTa: 'Giấy chứng nhận, giấy tờ sở hữu để đối chiếu trước khi tin được gắn nhãn xác thực.',
    coSo: 'Nghĩa vụ luật định của sàn giao dịch',
    batBuoc: true,
  },
  {
    ma: 'KYC_IDENTITY',
    ten: 'Định danh chủ sở hữu',
    moTa: 'Căn cước công dân và ảnh chân dung để xác minh bạn đúng là chủ tài sản.',
    coSo: 'Nghĩa vụ luật định — chỉ áp dụng khi bạn đăng tin',
    batBuoc: true,
  },
  {
    ma: 'ANALYTICS',
    ten: 'Phân tích hành vi',
    moTa: 'Thống kê cách người dùng sử dụng trang để cải thiện sản phẩm.',
    coSo: 'Sự đồng ý của bạn',
    batBuoc: false,
  },
  {
    ma: 'MARKETING',
    ten: 'Tiếp thị',
    moTa: 'Gửi tin về dự án mới, chương trình ưu đãi qua điện thoại, email hoặc Zalo.',
    coSo: 'Sự đồng ý của bạn',
    batBuoc: false,
  },
  {
    ma: 'SHARE_AGENT',
    ten: 'Chia sẻ cho môi giới',
    moTa: 'Khi bạn đặt lịch xem nhà, chuyển thông tin liên hệ cho môi giới phụ trách.',
    coSo: 'Sự đồng ý của bạn',
    batBuoc: false,
  },
]

export const MUC_DICH_THEO_MA = Object.fromEntries(MUC_DICH.map((m) => [m.ma, m]))
