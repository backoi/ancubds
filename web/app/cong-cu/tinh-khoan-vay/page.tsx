import type { Metadata } from 'next'
import Link from 'next/link'
import { MortgageCalc } from '@/components/listing/MortgageCalc'

export const metadata: Metadata = {
  title: 'Tính khoản vay mua nhà',
  description:
    'Ước tính số tiền trả hằng tháng, tổng lãi và tổng phải trả khi vay mua nhà. Hỗ trợ cả dư nợ giảm dần và gốc + lãi đều.',
  alternates: { canonical: '/cong-cu/tinh-khoan-vay' },
}

export default function MortgageToolPage() {
  return (
    <div className="container-page py-6">
      <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>Tính khoản vay</span>
      </nav>

      <div className="mx-auto max-w-[56.25rem]">
        <h1 className="text-head-lg font-bold sm:text-display">Tính khoản vay mua nhà</h1>
        <p className="mt-2 text-title leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Nhập giá nhà và điều chỉnh các thông số để xem mỗi tháng phải trả bao nhiêu.
          Số liệu để tham khảo — lãi suất thực tế do ngân hàng quyết định theo hồ sơ của bạn.
        </p>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <section className="card p-5">
              <h2 className="text-title-lg font-bold">Hai cách trả nợ khác nhau thế nào</h2>
              <dl className="mt-3 space-y-3 text-base leading-relaxed">
                <div>
                  <dt className="font-bold">Dư nợ giảm dần</dt>
                  <dd style={{ color: 'var(--text-muted)' }}>
                    Gốc chia đều mỗi tháng, lãi tính trên số còn nợ nên giảm dần. Tháng đầu trả nhiều nhất,
                    càng về sau càng nhẹ. Tổng lãi <strong>thấp hơn</strong>.
                  </dd>
                </div>
                <div>
                  <dt className="font-bold">Gốc + lãi đều</dt>
                  <dd style={{ color: 'var(--text-muted)' }}>
                    Mỗi tháng trả một số tiền như nhau suốt kỳ hạn, dễ lập kế hoạch chi tiêu.
                    Tổng lãi <strong>cao hơn đáng kể</strong>: với khoản vay 20 năm ở mức
                    lãi 10%/năm, cách này tốn thêm khoảng <strong>30%</strong> tiền lãi, và
                    kỳ hạn càng dài thì chênh càng lớn.
                  </dd>
                </div>
              </dl>
            </section>

            <section className="card p-5">
              <h2 className="text-title-lg font-bold">Những khoản dễ bị bỏ sót</h2>
              <ul className="mt-2.5 space-y-2 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                <li>· <strong>Phí thu xếp vốn</strong> và phí thẩm định tài sản khi giải ngân.</li>
                <li>· <strong>Bảo hiểm khoản vay</strong>, thường bắt buộc, tính theo dư nợ.</li>
                <li>· <strong>Phí trả nợ trước hạn</strong> nếu bạn tất toán sớm trong thời gian ưu đãi.</li>
                <li>· <strong>Lãi suất sau ưu đãi</strong> — thường cao hơn nhiều mức quảng cáo ban đầu. Hãy hỏi rõ biên độ.</li>
                <li>· Thuế thu nhập cá nhân 2%, lệ phí trước bạ 0,5%, phí công chứng khi sang tên.</li>
              </ul>
            </section>

            <aside className="card p-4" style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)' }}>
              <h2 className="text-base font-bold" style={{ color: 'var(--pending)' }}>Ngưỡng an toàn</h2>
              <p className="mt-1.5 text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Tổng tiền trả nợ hằng tháng nên dưới <strong>40% thu nhập</strong> của gia đình.
                Vượt mức này, một biến động nhỏ về thu nhập hoặc lãi suất đã đủ gây khó.
              </p>
            </aside>
          </div>

          <div className="lg:sticky lg:top-[5.5rem] lg:h-fit">
            <MortgageCalc priceVnd={3_500_000_000} choNhapGia />
            <p className="mt-2 text-meta" style={{ color: 'var(--text-subtle)' }}>
              Điền sẵn 3,5 tỷ — sửa lại theo căn bạn đang nhắm. Mở một tin đăng cụ thể
              để tính theo đúng giá tài sản đó.
            </p>
            <Link href="/nha-dat-ban" className="btn btn-outline mt-3 w-full">Xem nhà đất đang bán</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
