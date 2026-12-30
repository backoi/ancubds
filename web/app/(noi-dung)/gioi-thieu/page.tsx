import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Giới thiệu An Cư',
  description: 'An Cư là sàn giao dịch bất động sản kiểm tra hồ sơ pháp lý tài sản trước khi đưa vào giao dịch.',
  alternates: { canonical: '/gioi-thieu' },
}

export default function AboutPage() {
  return (
    <>
      <h1 className="text-head-lg font-bold leading-tight sm:text-display">Về An Cư</h1>
      <p style={{ color: 'var(--text-muted)' }}>
        An Cư là <strong>sàn giao dịch bất động sản</strong>, không phải trang rao vặt.
        Khác biệt nằm ở chỗ chúng tôi chịu trách nhiệm với thông tin pháp lý của tài sản
        được đăng, thay vì để người dùng tự chịu.
      </p>

      <h2>Vì sao chúng tôi làm khác</h2>
      <p>
        Người mua nhà ở Việt Nam mất rất nhiều thời gian cho những tin không có thật, giá không đúng,
        hoặc tài sản đang thế chấp mà không ai nói. Cách duy nhất để sửa việc đó là kiểm tra hồ sơ
        <em> trước khi</em> tin được hiển thị, chứ không phải xử lý sau khi có người khiếu nại.
      </p>

      <h2>Chúng tôi làm gì với mỗi tài sản</h2>
      <ul>
        <li>· Đối chiếu giấy chứng nhận quyền sử dụng đất và quyền sở hữu nhà.</li>
        <li>· Xác minh chủ sở hữu bằng định danh điện tử, so tên trên giấy tờ với CCCD.</li>
        <li>· Tra mã định danh bất động sản trong hệ thống thông tin quốc gia khi có.</li>
        <li>· Kiểm tra trùng lặp để một tài sản chỉ tồn tại một bản ghi trên sàn.</li>
        <li>· Ghi lại toàn bộ quá trình vào nhật ký không sửa được.</li>
      </ul>
      <p>
        Xem chi tiết tại{' '}
        <Link href="/xac-thuc-nghia-la-gi" className="link">Nhãn xác thực nghĩa là gì</Link>.
      </p>

      <h2>Chúng tôi không bán thứ hạng</h2>
      <p>
        Thứ tự hiển thị trong kết quả tìm kiếm do mức độ xác thực, độ đầy đủ thông tin và độ mới
        của tin quyết định. Chúng tôi có bán vị trí quảng cáo, nhưng mọi quảng cáo đều gắn nhãn
        <strong> &ldquo;Quảng cáo&rdquo;</strong> và không ảnh hưởng tới kết quả tìm kiếm.
      </p>

      <aside className="card mt-7 p-4" style={{ background: 'var(--info-soft)', borderColor: 'var(--info)' }}>
        <p className="text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          <strong>Đây là bản demo.</strong> Toàn bộ tin đăng, dự án và môi giới trên trang là dữ liệu
          mẫu phục vụ trình bày, không phải tài sản thật đang được giao dịch.
        </p>
      </aside>
    </>
  )
}
