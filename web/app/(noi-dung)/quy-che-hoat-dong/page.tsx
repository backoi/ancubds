import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Quy chế hoạt động sàn giao dịch',
  description: 'Điều kiện đăng tin, quy trình thẩm định pháp lý, quyền và nghĩa vụ các bên, cơ chế xử lý khiếu nại.',
  alternates: { canonical: '/quy-che-hoat-dong' },
}

export default function RulesPage() {
  return (
    <>
      <h1 className="text-head-lg font-bold leading-tight sm:text-display">Quy chế hoạt động</h1>

      <h2>1. Điều kiện đăng tài sản</h2>
      <ul>
        <li>· Người đăng phải hoàn tất định danh điện tử.</li>
        <li>· Tài sản phải có giấy tờ chứng minh quyền sở hữu hoặc quyền được bán/cho thuê.</li>
        <li>· Môi giới đăng hộ phải được chủ sở hữu uỷ quyền.</li>
        <li>· Mỗi tài sản chỉ tồn tại một bản ghi trên sàn.</li>
      </ul>

      <h2>2. Quy trình thẩm định pháp lý</h2>
      <p>
        Hồ sơ đi qua hai tầng: kiểm tra tự động (đủ giấy tờ, đối chiếu dữ liệu, phát hiện trùng lặp)
        rồi tới chuyên viên thẩm định. Kết quả có thể là duyệt, yêu cầu bổ sung, chuyển cấp cao hơn,
        hoặc từ chối. Từ chối và yêu cầu bổ sung <strong>bắt buộc nêu lý do</strong>.
      </p>

      <h2>3. Hiển thị và xếp hạng</h2>
      <p>
        Tin chưa qua thẩm định vẫn được hiển thị nhưng gắn nhãn phân biệt và xếp hạng thấp hơn.
        Thứ hạng do mức độ xác thực, độ đầy đủ thông tin và độ mới quyết định.
        <strong> Sàn không bán thứ hạng.</strong> Vị trí quảng cáo được bán riêng và luôn gắn nhãn.
      </p>

      <h2>4. Nghĩa vụ của người đăng</h2>
      <ul>
        <li>· Thông tin và hình ảnh phải đúng với tài sản thật.</li>
        <li>· Cập nhật ngay khi tài sản đã bán, đã cho thuê hoặc đổi giá.</li>
        <li>· Không dùng lại ảnh của tin đăng khác.</li>
        <li>· Chịu trách nhiệm về nội dung mô tả mình đã xác nhận.</li>
      </ul>

      <h2>5. Xử lý vi phạm</h2>
      <p>
        Tin bị báo cáo vượt ngưỡng sẽ tạm ẩn để rà soát. Tuỳ mức độ, sàn có thể gỡ tin,
        thu hồi nhãn xác thực, hạ uy tín hoặc đình chỉ tài khoản. Người bị xử lý có quyền khiếu nại.
      </p>

      <h2>6. Khiếu nại</h2>
      <p>
        Khiếu nại được xử lý bởi cấp thẩm định cao hơn người ra quyết định ban đầu, dựa trên
        nhật ký thẩm định đã lưu. Xem <Link href="/lien-he" className="link">trang liên hệ</Link>.
      </p>

      <aside className="card mt-7 p-4" style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)' }}>
        <p className="text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          <strong>Bản demo:</strong> quy chế này là bản nháp thể hiện cấu trúc, chưa được pháp chế
          ban hành và chưa có hiệu lực áp dụng.
        </p>
      </aside>
    </>
  )
}
