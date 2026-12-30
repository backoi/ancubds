import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Chính sách bảo vệ dữ liệu cá nhân',
  description: 'Chúng tôi thu thập dữ liệu gì, dùng cho mục đích nào, lưu bao lâu và bạn có những quyền gì.',
  alternates: { canonical: '/chinh-sach-bao-mat' },
  robots: { index: true, follow: true },
}

const PURPOSES = [
  ['Vận hành tài khoản', 'Số điện thoại, họ tên, email', 'Thực hiện hợp đồng dịch vụ', 'Đến khi xoá tài khoản'],
  ['Định danh điện tử (eKYC)', 'Ảnh CCCD, ảnh chân dung, số CCCD', 'Đồng ý + nghĩa vụ của sàn', 'Ảnh xoá sau thời hạn chính sách; dữ liệu trích xuất theo thời hạn hồ sơ'],
  ['Thẩm định pháp lý tài sản', 'Giấy chứng nhận, giấy tờ liên quan', 'Đồng ý + nghĩa vụ của sàn', 'Theo thời hạn lưu hồ sơ giao dịch'],
  ['Chia sẻ cho môi giới', 'Thông tin liên hệ', 'Đồng ý riêng, tắt được', 'Đến khi bạn rút đồng ý'],
  ['Tiếp thị qua SMS/Email/Zalo', 'Liên hệ, sở thích tìm kiếm', 'Đồng ý riêng theo từng kênh', 'Đến khi bạn rút đồng ý'],
  ['Phân tích để cải thiện sản phẩm', 'Lịch sử tìm kiếm, hành vi', 'Đồng ý, tắt được', 'Ẩn danh sau 24 tháng'],
]

export default function PrivacyPage() {
  return (
    <>
      <h1 className="text-head-lg font-bold leading-tight sm:text-display">
        Chính sách bảo vệ dữ liệu cá nhân
      </h1>
      <p style={{ color: 'var(--text-muted)' }}>
        Nền tảng này xử lý những dữ liệu rất nhạy cảm: giấy tờ nhà đất và giấy tờ định danh.
        Trang này nói rõ chúng tôi làm gì với chúng.
      </p>

      <h2>Nguyên tắc</h2>
      <ul>
        <li>· <strong>Đồng ý theo từng mục đích.</strong> Mỗi mục đích một ô riêng, không tick sẵn, không gộp.</li>
        <li>· <strong>Rút đồng ý dễ như cho đồng ý.</strong> Cùng số bước, tại Trung tâm quyền riêng tư.</li>
        <li>· <strong>Thu thập tối thiểu.</strong> Không hỏi dữ liệu chưa cần đến.</li>
        <li>· <strong>Giấy tờ không bao giờ để công khai.</strong> Lưu riêng, mã hoá, truy cập qua đường dẫn có thời hạn ngắn và ghi log từng lượt đọc.</li>
        <li>· <strong>Mọi lượt đọc dữ liệu nhạy cảm đều được ghi lại</strong>, kể cả của nhân viên nội bộ.</li>
      </ul>

      <h2>Chúng tôi xử lý dữ liệu gì, để làm gì</h2>
      <div className="card mt-3 overflow-x-auto scroll-thin">
        <table className="w-full text-base">
          <thead>
            <tr style={{ background: 'var(--bg-subtle)' }}>
              {['Mục đích', 'Dữ liệu', 'Cơ sở', 'Thời hạn lưu'].map((h) => (
                <th key={h} className="px-3 py-2.5 text-left text-body font-bold" style={{ color: 'var(--text-muted)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PURPOSES.map((r) => (
              <tr key={r[0]} className="border-t align-top" style={{ borderColor: 'var(--border)' }}>
                <td className="px-3 py-2.5 font-semibold">{r[0]}</td>
                <td className="px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{r[1]}</td>
                <td className="px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{r[2]}</td>
                <td className="px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{r[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Quyền của bạn</h2>
      <ul>
        <li>· Biết dữ liệu nào đang được xử lý và vì mục đích gì.</li>
        <li>· Truy cập và <strong>xuất</strong> dữ liệu của mình.</li>
        <li>· Yêu cầu <strong>sửa</strong> dữ liệu sai.</li>
        <li>· Yêu cầu <strong>xoá</strong> dữ liệu, hoặc hạn chế xử lý.</li>
        <li>· <strong>Rút đồng ý</strong> bất cứ lúc nào.</li>
        <li>· Phản đối việc xử lý, và khiếu nại.</li>
      </ul>

      <h3>Một điểm cần nói thẳng về quyền xoá</h3>
      <p>
        Sàn giao dịch có nghĩa vụ lưu hồ sơ giao dịch theo quy định pháp luật. Vì vậy khi bạn
        yêu cầu xoá, chúng tôi sẽ xoá dữ liệu tiếp thị và hành vi, nhưng <strong>giữ lại hồ sơ
        giao dịch và hồ sơ thẩm định pháp lý</strong> theo thời hạn luật định, ở dạng hạn chế
        truy cập. Chúng tôi sẽ nói rõ với bạn phần nào được xoá và phần nào phải giữ.
      </p>

      <aside className="card mt-7 p-4" style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)' }}>
        <p className="text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          <strong>Bản demo:</strong> văn bản này là bản nháp do đội kỹ thuật soạn để thể hiện cấu trúc,
          <strong> chưa được luật sư rà soát</strong> và chưa có hiệu lực. Nội dung chính thức sẽ do
          bộ phận pháp chế ban hành trước khi nền tảng mở cho người dùng thật.
        </p>
      </aside>

      <p className="mt-5">
        <Link href="/tai-khoan/quyen-rieng-tu" className="btn btn-primary">Mở Trung tâm quyền riêng tư</Link>
      </p>
    </>
  )
}
