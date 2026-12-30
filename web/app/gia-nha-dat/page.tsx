import type { Metadata } from 'next'
import Link from 'next/link'
import { db } from '@/lib/db'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { getPriceBenchmarkTheoPhuong } from '@/lib/data/listings'
import { formatDecimal, formatInt } from '@/lib/domain/format'

export async function generateMetadata({
  searchParams,
}: { searchParams: Promise<{ loai?: string }> }): Promise<Metadata> {
  const sp = await searchParams
  const thue = sp.loai === 'RENT'
  return {
    title: thue
      ? 'Mặt bằng giá thuê nhà đất Hà Nội theo phường/xã'
      : 'Mặt bằng giá nhà đất Hà Nội theo phường/xã',
    description: thue
      ? 'Tiền thuê trung vị mỗi tháng theo từng phường/xã tại Hà Nội, tính từ tin đăng thật trên sàn. Có khoảng phân vị 25–75% và diện tích trung vị để bạn biết mức giá nào là hợp lý.'
      : 'Giá trung vị mỗi m² theo từng phường/xã tại Hà Nội, tính từ tin đăng thật trên sàn. Có khoảng phân vị 25–75% để bạn biết mức giá nào là hợp lý.',
    alternates: { canonical: thue ? '/gia-nha-dat?loai=RENT' : '/gia-nha-dat' },
  }
}
export const revalidate = 3600

export default async function PriceBenchmarkPage({
  searchParams,
}: { searchParams: Promise<{ loai?: string }> }) {
  const sp = await searchParams
  const tx = sp.loai === 'RENT' ? 'RENT' : 'SALE'
  const duongDanDs = tx === 'RENT' ? '/nha-dat-cho-thue' : '/nha-dat-ban'

  const [bench, districts, total] = await Promise.all([
    getPriceBenchmarkTheoPhuong(tx),
    db.location.findMany({ where: { level: 'WARD' }, select: { name: true, slug: true } }).then(xepTheoTen),
    db.listing.count({ where: { status: 'PUBLISHED', transactionType: tx } }),
  ])

  const slugOf = (name: string) => districts.find((d) => d.name === name)?.slug ?? ''
  const theoThang = tx === 'RENT'
  const lay = (b: { p25: number; p75: number; median: number; p25Tong: number; p75Tong: number; medianTong: number }) =>
    theoThang
      ? { p25: b.p25Tong, p75: b.p75Tong, median: b.medianTong }
      : { p25: b.p25, p75: b.p75, median: b.median }

  const bang = theoThang
    ? [...bench].sort((a, b) => b.medianTong - a.medianTong)
    : bench

  const lo0 = Math.min(...bang.map((b) => lay(b).p25))
  const hi0 = Math.max(...bang.map((b) => lay(b).p75))
  const pad = (hi0 - lo0) * 0.08 || 1
  const lo = lo0 - pad
  const span = hi0 + pad - lo || 1
  const pos = (v: number) => ((v - lo) / span) * 100
  const unit = theoThang ? 'tr/tháng' : 'tr/m²'
  const scale = (v: number) => v / 1e6

  return (
    <div className="container-page py-5">
      <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
        <Link href="/" className="hover:text-[var(--primary-text)]">Trang chủ</Link>
        <span>/</span><span style={{ color: 'var(--text)' }}>Mặt bằng giá</span>
      </nav>

      <h1 className="text-head font-bold sm:text-head-lg">
        Mặt bằng giá {tx === 'SALE' ? 'nhà đất bán' : 'cho thuê'} tại Hà Nội
      </h1>
      <p className="mt-1.5 max-w-3xl text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Tính từ <strong>{formatInt(total)}</strong> tin đang hiển thị trên sàn. Đây là <em>giá chào bán</em>,
        không phải giá giao dịch thật — giá giao dịch thật chỉ có sau khi sàn tích luỹ đủ dữ liệu sang tên.
        Cột giữa là trung vị, dải màu là khoảng 25–75% số tin.
      </p>

      <div className="mt-4 flex gap-2">
        {([['SALE', 'Nhà đất bán'], ['RENT', 'Cho thuê']] as const).map(([code, label]) => (
          <Link
            key={code}
            href={code === 'SALE' ? '/gia-nha-dat' : '/gia-nha-dat?loai=RENT'}
            className="rounded-full border px-3.5 py-1.5 text-body font-semibold transition-colors"
            style={{
              borderColor: tx === code ? 'var(--primary)' : 'var(--border-strong)',
              background: tx === code ? 'var(--primary-soft)' : 'transparent',
              color: tx === code ? 'var(--primary-text)' : 'var(--text-muted)',
            }}
          >
            {label}
          </Link>
        ))}
      </div>

      <section className="card mt-5 p-4 sm:p-5">
        <h2 className="text-title font-bold">{theoThang ? 'Xếp theo tiền thuê trung vị mỗi tháng' : 'Xếp theo giá trung vị mỗi m²'}</h2>
        <ul className="mt-4 space-y-3.5">
          {bang.map((b) => {
            const v = lay(b)
            const left = pos(v.p25)
            const width = pos(v.p75) - pos(v.p25)
            const medianPos = pos(v.median)
            return (
              <li key={b.wardName}>
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                  <Link href={`${duongDanDs}?phuong=${slugOf(b.wardName)}`} className="text-base font-bold hover:text-[var(--primary-text)]">
                    {b.wardName}
                  </Link>
                  <span className="text-body" style={{ color: 'var(--text-muted)' }}>
                    <strong style={{ color: 'var(--text)' }}>{formatDecimal(scale(v.median))} {unit}</strong>
                    {' · '}{formatDecimal(scale(v.p25))}–{formatDecimal(scale(v.p75))}
                    {theoThang && <>{' · '}nhà cỡ {formatDecimal(b.medianDienTich, 0)} m²</>}
                    {' · '}{b.count} tin
                  </span>
                </div>
                <div className="relative h-6 overflow-hidden rounded-full" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border)' }}>
                  <div className="absolute inset-y-0 rounded-full"
                       style={{ left: `${left}%`, width: `${Math.max(width, 2)}%`, background: 'var(--primary-mid)' }} />
                  <div className="absolute inset-y-0 w-[3px] rounded-full"
                       style={{ left: `${medianPos}%`, background: 'var(--primary-hover)' }} />
                </div>
              </li>
            )
          })}
        </ul>
        <div className="relative mt-3 h-4" aria-hidden>
          {[0, 25, 50, 75, 100].map((t) => {
            const v = lo + (span * t) / 100
            return (
              <span
                key={t}
                className="absolute -translate-x-1/2 text-caption"
                style={{ left: `${t}%`, color: 'var(--text-subtle)' }}
              >
                {formatDecimal(scale(v), 0)}
              </span>
            )
          })}
        </div>
        <p className="mt-2 text-meta" style={{ color: 'var(--text-subtle)' }}>
          Vạch đậm = trung vị · vùng đậm nhạt = khoảng 25–75% số tin. Đơn vị {unit}.
          {theoThang && ' Tiền thuê cả căn phụ thuộc diện tích, nên dòng nào cũng kèm diện tích trung vị — phường có nhiều nhà lớn sẽ cao hơn dù giá mỗi m² ngang nhau.'}
          Trục bắt đầu từ mức thấp nhất, không từ 0, để thấy rõ chênh lệch giữa các phường/xã.
          Phường/xã có ít tin thì số liệu kém tin cậy hơn.
        </p>
      </section>

      <section className="mt-5">
        <h2 className="mb-2.5 text-title font-bold">Bảng chi tiết</h2>
        <div className="card overflow-x-auto scroll-thin">
          <table className="w-full text-base">
            <thead>
              <tr style={{ background: 'var(--bg-subtle)' }}>
                {(theoThang
                  ? ['Phường / Xã', 'P25', 'Trung vị', 'P75', 'Diện tích trung vị', 'Giá mỗi m²', 'Số tin', '']
                  : ['Phường / Xã', 'Thấp nhất', 'P25', 'Trung vị', 'P75', 'Cao nhất', 'Số tin', '']
                ).map((h) => (
                  <th key={h} className="whitespace-nowrap px-3 py-2.5 text-left text-body font-bold" style={{ color: 'var(--text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bang.map((b) => (
                <tr key={b.wardName} className="border-t" style={{ borderColor: 'var(--border)' }}>
                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold">{b.wardName}</td>
                  {theoThang ? (
                    <>
                      <td className="px-3 py-2.5">{formatDecimal(scale(b.p25Tong))}</td>
                      <td className="px-3 py-2.5 font-bold" style={{ color: 'var(--accent)' }}>{formatDecimal(scale(b.medianTong))}</td>
                      <td className="px-3 py-2.5">{formatDecimal(scale(b.p75Tong))}</td>
                      <td className="px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{formatDecimal(b.medianDienTich, 0)} m²</td>
                      <td className="px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{formatDecimal(b.median / 1e3)} ng</td>
                    </>
                  ) : (
                    <>
                      <td className="px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{formatDecimal(scale(b.min))}</td>
                      <td className="px-3 py-2.5">{formatDecimal(scale(b.p25))}</td>
                      <td className="px-3 py-2.5 font-bold" style={{ color: 'var(--accent)' }}>{formatDecimal(scale(b.median))}</td>
                      <td className="px-3 py-2.5">{formatDecimal(scale(b.p75))}</td>
                      <td className="px-3 py-2.5" style={{ color: 'var(--text-muted)' }}>{formatDecimal(scale(b.max))}</td>
                    </>
                  )}
                  <td className="px-3 py-2.5">{b.count}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <Link href={`${duongDanDs}?phuong=${slugOf(b.wardName)}`} className="link text-body">Xem tin →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-meta" style={{ color: 'var(--text-subtle)' }}>
          Đơn vị: {unit}{theoThang ? ' · cột "Giá mỗi m²" tính bằng nghìn đồng mỗi m² mỗi tháng' : ''}
        </p>
      </section>

      <aside className="card mt-5 p-4" style={{ background: 'var(--pending-soft)', borderColor: 'var(--pending)' }}>
        <h2 className="text-base font-bold" style={{ color: 'var(--pending)' }}>Đọc số liệu này thế nào</h2>
        <ul className="mt-2 space-y-1.5 text-body leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          <li>· Đây là giá <strong>chào bán</strong> trên tin đăng, thường cao hơn giá chốt thực tế.</li>
          <li>· Trung vị đáng tin hơn trung bình vì không bị vài tin giá cực đoan kéo lệch.</li>
          <li>· Trong cùng một phường/xã, giá còn phụ thuộc mặt đường, pháp lý và tình trạng nhà.</li>
          <li>· Số liệu này <strong>không phải chứng thư thẩm định giá</strong>, không dùng làm căn cứ vay vốn.</li>
        </ul>
      </aside>
    </div>
  )
}
