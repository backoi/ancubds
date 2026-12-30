import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Liên hệ',
  description: 'Kênh liên hệ hỗ trợ người dùng, khiếu nại kết quả thẩm định và yêu cầu về dữ liệu cá nhân.',
  alternates: { canonical: '/lien-he' },
}

const CHANNELS = [
  { t: 'Hỗ trợ người dùng', d: 'Thắc mắc về tài khoản, đăng tin, tìm kiếm.', sla: 'Trong giờ làm việc, phản hồi trong 4 giờ' },
  { t: 'Khiếu nại kết quả thẩm định', d: 'Hồ sơ bị từ chối và bạn cho rằng chưa đúng. Khiếu nại được xử lý bởi cấp cao hơn người đã quyết định.', sla: '3 ngày làm việc' },
  { t: 'Báo tin sai, tin ảo', d: 'Dùng nút “Báo cáo tin này” ngay trên tin đăng để chúng tôi xử lý nhanh nhất.', sla: 'Rà soát trong 4 giờ nếu nghiêm trọng' },
  { t: 'Yêu cầu về dữ liệu cá nhân', d: 'Xem, xuất, sửa, xoá dữ liệu hoặc rút đồng ý. Gửi qua Trung tâm quyền riêng tư để được xác minh danh tính.', sla: 'Theo thời hạn luật định' },
]

export default function ContactPage() {
  return (
    <>
      <h1 className="text-head-lg font-bold leading-tight sm:text-display">Liên hệ</h1>
      <p style={{ color: 'var(--text-muted)' }}>
        Chọn đúng kênh để yêu cầu của bạn đến người xử lý được nhanh nhất.
      </p>

      <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
        {CHANNELS.map((c) => (
          <section key={c.t} className="card p-4">
            <h2 className="!mt-0 text-title font-bold">{c.t}</h2>
            <p className="!mt-1.5 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>{c.d}</p>
            <p className="!mt-2 text-meta font-semibold" style={{ color: 'var(--primary-text)' }}>{c.sla}</p>
          </section>
        ))}
      </div>

      <h2>Trung tâm quyền riêng tư</h2>
      <p>
        Mọi yêu cầu liên quan dữ liệu cá nhân nên gửi qua đây để chúng tôi xác minh được bạn là
        chủ thể dữ liệu — tránh việc người khác mạo danh bạn để lấy hoặc xoá dữ liệu.
      </p>
      <p>
        <Link href="/tai-khoan/quyen-rieng-tu" className="btn btn-primary">Mở Trung tâm quyền riêng tư</Link>
      </p>

      <aside className="card mt-7 p-4" style={{ background: 'var(--info-soft)', borderColor: 'var(--info)' }}>
        <p className="text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          <strong>Bản demo:</strong> chưa có số điện thoại hay email hỗ trợ thật. Thông tin liên hệ
          chính thức sẽ được bổ sung khi nền tảng mở cho người dùng.
        </p>
      </aside>
    </>
  )
}
