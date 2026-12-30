import type { Metadata } from 'next'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { NOI_BO_TAT_CA } from '@/lib/auth/quyen-quan-tri'
import { thongKeTinDang } from '@/lib/data/thong-ke'
import { formatInt } from '@/lib/domain/format'
import { BieuDoCot } from './BieuDoCot'

export const metadata: Metadata = { title: 'Thống kê tin đăng', robots: { index: false, follow: false } }

const THANG_VN = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']

export default async function Page() {
  await batBuocNoiBo(NOI_BO_TAT_CA)
  const tk = await thongKeTinDang()

  return (
    <div className="container-app py-6">
      <h1 className="text-head font-bold">Thống kê tin đăng</h1>
      <p className="mt-1 max-w-3xl text-base" style={{ color: 'var(--text-muted)' }}>
        Nhịp tin đăng vào sàn và nhịp duyệt tin ra sàn. Ngày tính theo{' '}
        <strong>giờ Việt Nam</strong>, không theo giờ máy chủ — nếu không thì ranh giới ngày
        rơi vào 7 giờ sáng và mọi kết luận về giờ cao điểm đều lệch.
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: 'Đăng hôm nay', v: tk.tomTat.homNay },
          { l: 'Bảy ngày qua', v: tk.tomTat.bayNgay },
          { l: 'Ba mươi ngày qua', v: tk.tomTat.bamuoiNgay },
          { l: 'Tổng tin từ trước tới nay', v: tk.tomTat.tong },
        ].map((x) => (
          <div key={x.l} className="card p-4">
            <dt className="so-lon text-head font-bold leading-none" style={{ color: 'var(--primary-text)' }}>
              {formatInt(x.v)}
            </dt>
            <dd className="mt-1 text-body font-semibold" style={{ color: 'var(--text-muted)' }}>{x.l}</dd>
          </div>
        ))}
      </dl>

      <section className="card mt-4 p-5">
        <h2 className="text-title-lg font-bold">Theo ngày — 30 ngày gần nhất</h2>
        <p className="mb-4 mt-0.5 text-body" style={{ color: 'var(--text-muted)' }}>
          Ngày không có tin nào vẫn giữ chỗ trên trục. Bỏ đi thì ba ngày vắng co lại thành
          một bước nhảy, nhìn như đăng đều.
        </p>
        <BieuDoCot
          diem={tk.theoNgay}
          donVi="tin"
          nhanMoc={(m) => `${m.slice(8)}/${m.slice(5, 7)}`}
        />
      </section>

      <section className="card mt-4 p-5">
        <h2 className="text-title-lg font-bold">Theo tháng — 12 tháng gần nhất</h2>
        <BieuDoCot
          diem={tk.theoThang}
          donVi="tin"
          nhanMoc={(m) => `${THANG_VN[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`}
        />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-title-lg font-bold">Tin theo trạng thái</h2>
          <ul className="mt-3 space-y-2">
            {tk.theoTrangThai.map((x) => {
              const lonNhat = tk.theoTrangThai[0]?.so || 1
              return (
                <li key={x.ma} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 text-base">{x.ten}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: 'var(--bg-muted)' }}>
                    <span className="block h-full rounded-full" style={{ width: `${(x.so / lonNhat) * 100}%`, background: 'var(--primary)' }} />
                  </span>
                  <span className="so-cot w-12 shrink-0 text-right text-base font-bold">{formatInt(x.so)}</span>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="text-title-lg font-bold">Tin đang hiển thị theo loại giao dịch</h2>
          <ul className="mt-3 space-y-2">
            {tk.theoGiaoDich.map((x) => {
              const tong = tk.theoGiaoDich.reduce((s, y) => s + y.so, 0) || 1
              return (
                <li key={x.ma} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 text-base">{x.ten}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: 'var(--bg-muted)' }}>
                    <span className="block h-full rounded-full" style={{ width: `${(x.so / tong) * 100}%`, background: 'var(--accent)' }} />
                  </span>
                  <span className="so-cot w-12 shrink-0 text-right text-base font-bold">{formatInt(x.so)}</span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
