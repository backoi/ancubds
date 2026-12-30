import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, Minus } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export const metadata: Metadata = {
  title: 'Nhãn "Đã xác thực" nghĩa là gì',
  description:
    'Sàn kiểm tra những gì và KHÔNG kiểm tra những gì trước khi gắn nhãn xác thực cho một tài sản. Đọc kỹ trước khi đặt cọc.',
  alternates: { canonical: '/xac-thuc-nghia-la-gi' },
}

const DID = [
  { t: 'Giấy tờ sở hữu hợp lệ', d: 'Chuyên viên đối chiếu bản chụp giấy chứng nhận với dữ liệu người đăng nhập, kiểm tra số thửa, số tờ bản đồ, diện tích và thời hạn sử dụng.' },
  { t: 'Chủ sở hữu khớp CCCD', d: 'Tên trên giấy chứng nhận phải khớp với danh tính đã định danh bằng eKYC của người đăng tin, hoặc có giấy uỷ quyền hợp lệ.' },
  { t: 'Đối chiếu dữ liệu quốc gia', d: 'Khi tài sản có mã định danh trong hệ thống thông tin nhà ở và thị trường bất động sản quốc gia, chúng tôi tra cứu và so sánh thông tin.' },
  { t: 'Không trùng lặp trên sàn', d: 'Kiểm tra tài sản này chưa được đăng bởi người khác, không dùng lại ảnh của tin đăng khác.' },
]

const DID_NOT = [
  { t: 'Không thẩm định giá trị tài sản', d: 'Nhãn xác thực không nói giá đang rao là đắt hay rẻ. Muốn có con số có giá trị pháp lý, bạn cần chứng thư của đơn vị thẩm định giá.' },
  { t: 'Không bảo đảm chất lượng xây dựng', d: 'Chúng tôi không kiểm tra kết cấu, chống thấm, điện nước hay tình trạng thực tế bên trong. Hãy đến xem trực tiếp.' },
  { t: 'Không thay thế công chứng', d: 'Giao dịch chuyển nhượng bất động sản vẫn phải công chứng theo quy định pháp luật để có hiệu lực.' },
  { t: 'Không dự báo tranh chấp tương lai', d: 'Tình trạng pháp lý được kiểm tra ở thời điểm thẩm định. Thay đổi phát sinh sau đó (thế chấp mới, tranh chấp mới) có thể chưa cập nhật ngay.' },
]

export default function VerifyExplainerPage() {
  return (
    <div className="container-page py-6">
      <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>Nhãn xác thực</span>
      </nav>

      <div className="mx-auto max-w-[51.25rem]">
        <span className="badge badge-verified">Đã xác thực</span>
        <h1 className="mt-3 text-head-lg font-bold leading-tight sm:text-display">
          Nhãn &ldquo;Đã xác thực&rdquo; nghĩa là gì
        </h1>
        <p className="mt-3 text-title leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Chúng tôi viết trang này để bạn biết chính xác mình đang được bảo vệ đến đâu.
          Một nhãn tin cậy chỉ có giá trị khi nói rõ cả phần nó <strong>không</strong> bao gồm.
        </p>

        <section className="mt-7">
          <h2 className="flex items-center gap-2 text-head font-bold" style={{ color: 'var(--verified)' }}>
            <span className="grid h-7 w-7 place-items-center rounded-full" style={{ background: 'var(--verified)' }}>
              <Check size={CO_ICON.vua} strokeWidth={NET_ICON} aria-hidden="true" />
            </span>
            Sàn ĐÃ kiểm tra
          </h2>
          <ul className="mt-3 space-y-3">
            {DID.map((x) => (
              <li key={x.t} className="card p-4" style={{ background: 'var(--verified-soft)', borderColor: 'var(--verified)' }}>
                <h3 className="text-title font-bold">{x.t}</h3>
                <p className="mt-1 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>{x.d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-head font-bold" style={{ color: 'var(--pending)' }}>
            <span className="grid h-7 w-7 place-items-center rounded-full" style={{ background: 'var(--pending)' }}>
              <Minus size={CO_ICON.vua} strokeWidth={NET_ICON} stroke="#fff" aria-hidden="true" />
            </span>
            Sàn KHÔNG kiểm tra
          </h2>
          <ul className="mt-3 space-y-3">
            {DID_NOT.map((x) => (
              <li key={x.t} className="card p-4" style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)' }}>
                <h3 className="text-title font-bold">{x.t}</h3>
                <p className="mt-1 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>{x.d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-head font-bold">Tin chưa xác thực thì sao?</h2>
          <p className="mt-2 text-title leading-relaxed">
            Chúng tôi vẫn hiển thị tin chưa qua thẩm định, nhưng ghi rõ bằng nhãn
            {' '}<span className="badge badge-muted">Chưa xác thực</span>{' '}
            và cho xếp hạng thấp hơn trong kết quả tìm kiếm. Nếu chỉ muốn xem tài sản đã kiểm tra,
            hãy bật bộ lọc <strong>&ldquo;Chỉ tài sản đã xác thực&rdquo;</strong>.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/nha-dat-ban?xac-thuc=1" className="btn btn-primary">Xem tin đã xác thực</Link>
            <Link href="/tin-tuc?danh-muc=WIKI" className="btn btn-outline">Đọc kiến thức pháp lý</Link>
          </div>
        </section>

        <aside className="card mt-8 p-4" style={{ background: 'var(--info-soft)', borderColor: 'var(--info)' }}>
          <h2 className="text-title font-bold" style={{ color: 'var(--info)' }}>Mọi bước đều lưu vết</h2>
          <p className="mt-1.5 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Ai nộp hồ sơ, chuyên viên nào duyệt, căn cứ gì, vào lúc nào — tất cả được ghi vào nhật ký
            không sửa được, kể cả bởi quản trị viên. Khi có tranh chấp, hồ sơ này tra cứu được.
          </p>
        </aside>
      </div>
    </div>
  )
}
