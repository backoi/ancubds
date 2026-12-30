import Link from 'next/link'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { XEM_SO_KIEM_TRA } from '@/lib/auth/quyen-quan-tri'
import type { Metadata } from 'next'
import { HANH_DONG_CAN_THIEP, NHAN_HANH_DONG, kiemChuoiBam, laySoAudit } from '@/lib/data/audit'
import { timeAgo } from '@/lib/domain/format'

export const metadata: Metadata = { title: 'Nhật ký kiểm tra', robots: { index: false, follow: false } }

const NHAN_LOAI: Record<string, string> = {
  Property: 'Tài sản', Listing: 'Tin đăng', LegalCase: 'Hồ sơ pháp lý',
  ListingReport: 'Báo cáo vi phạm', ConsentRecord: 'Đồng ý dữ liệu', User: 'Người dùng',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ hanh_dong?: string; loai?: string; q?: string; trang?: string }>
}) {
  await batBuocNoiBo(XEM_SO_KIEM_TRA)
  const sp = await searchParams
  const [{ items, tong, trang, soTrang, theoHanhDong, theoLoai }, chuoi] = await Promise.all([
    laySoAudit({
      hanhDong: sp.hanh_dong, loaiTaiNguyen: sp.loai,
      q: sp.q?.trim() || undefined, trang: Number(sp.trang) || 1,
    }),
    kiemChuoiBam(),
  ])

  const url = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    for (const [k, v] of Object.entries({ hanh_dong: sp.hanh_dong, loai: sp.loai, q: sp.q, ...p }))
      if (v) u.set(k, v)
    const s = u.toString()
    return `/quan-tri/audit${s ? `?${s}` : ''}`
  }

  const lanh = chuoi.dut === 0 && chuoi.thieuBam === 0

  return (
    <div className="container-app py-6">
      <div className="mb-4">
        <h1 className="text-head font-bold">Nhật ký kiểm tra</h1>
        <p className="mt-1 max-w-3xl text-base" style={{ color: 'var(--text-muted)' }}>
          Mọi thao tác ảnh hưởng tới tài sản, tin đăng và hồ sơ pháp lý đều ghi ở đây.
          Sổ chỉ ghi thêm, không sửa và không xoá được — đây là thứ sàn xuất trình khi có tranh chấp.
        </p>
      </div>

      <section
        className="card mb-4 flex flex-wrap items-center justify-between gap-3 p-3.5"
        style={{ background: lanh ? 'var(--verified-soft)' : 'var(--danger-soft)' }}
      >
        <div>
          <p className="text-title font-bold" style={{ color: lanh ? 'var(--verified)' : 'var(--danger)' }}>
            {lanh ? 'Chuỗi băm liền mạch' : `Phát hiện ${chuoi.dut} mắt xích đứt`}
          </p>
          <p className="mt-0.5 text-body" style={{ color: 'var(--text-muted)' }}>
            Đã kiểm {chuoi.daKiem.toLocaleString('vi-VN')} bản ghi gần nhất. Mỗi dòng băm cả nội dung
            của nó lẫn băm của dòng trước, nên sửa một dòng ở giữa là mọi dòng sau đó lệch.
            {!lanh && chuoi.dauTienDut && (
              <> Đứt đầu tiên ở mắt xích thứ <strong>{chuoi.dauTienDut.seq.toLocaleString('vi-VN')}</strong>{' '}
                (bản ghi <code>{chuoi.dauTienDut.id}</code>).</>
            )}
          </p>
        </div>
        <span className={`badge ${lanh ? 'badge-verified' : 'badge-danger'}`}>
          {tong.toLocaleString('vi-VN')} bản ghi
        </span>
      </section>

      <div className="card mb-4 p-3">
        <form className="mb-3 flex flex-wrap gap-2">
          {sp.hanh_dong && <input type="hidden" name="hanh_dong" value={sp.hanh_dong} />}
          {sp.loai && <input type="hidden" name="loai" value={sp.loai} />}
          <input name="q" defaultValue={sp.q ?? ''} className="input max-w-sm"
                 placeholder="Tìm theo mã tài nguyên hoặc lý do…" />
          <button className="btn btn-primary">Tìm</button>
          {(sp.q || sp.hanh_dong || sp.loai) && (
            <Link href="/quan-tri/audit" className="btn btn-ghost">Xoá lọc</Link>
          )}
        </form>

        <div className="mb-2 flex flex-wrap gap-1.5">
          <Chip href={url({ hanh_dong: undefined, trang: undefined })} on={!sp.hanh_dong}>Mọi hành động</Chip>
          {Object.entries(theoHanhDong)
            .sort((a, b) => b[1] - a[1])
            .map(([ma, n]) => (
              <Chip key={ma} href={url({ hanh_dong: ma, trang: undefined })} on={sp.hanh_dong === ma}
                    canh={HANH_DONG_CAN_THIEP.has(ma)}>
                {NHAN_HANH_DONG[ma] ?? ma} <span style={{ opacity: 0.65 }}>{n}</span>
              </Chip>
            ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip href={url({ loai: undefined, trang: undefined })} on={!sp.loai}>Mọi loại</Chip>
          {Object.entries(theoLoai).map(([ma, n]) => (
            <Chip key={ma} href={url({ loai: ma, trang: undefined })} on={sp.loai === ma}>
              {NHAN_LOAI[ma] ?? ma} <span style={{ opacity: 0.65 }}>{n}</span>
            </Chip>
          ))}
        </div>
      </div>

      <p className="mb-2 text-base" style={{ color: 'var(--text-muted)' }}>
        <strong>{tong.toLocaleString('vi-VN')}</strong> bản ghi · trang {trang}/{soTrang}
      </p>

      <div className="card overflow-x-auto">
        <table className="w-full text-base">
          <thead>
            <tr style={{ background: 'var(--bg-subtle)' }}>
              {['Thời điểm', 'Hành động', 'Đối tượng', 'Người thực hiện', 'Lý do'].map((h) => (
                <th key={h} className="px-3 py-2 text-left font-bold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-t align-top" style={{ borderColor: 'var(--border)' }}>
                <td className="whitespace-nowrap px-3 py-2" style={{ color: 'var(--text-muted)' }}>
                  {timeAgo(r.occurredAt)}
                </td>
                <td className="px-3 py-2">
                  <span className={`badge ${HANH_DONG_CAN_THIEP.has(r.action) ? 'badge-danger' : 'badge-muted'}`}>
                    {NHAN_HANH_DONG[r.action] ?? r.action}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span style={{ color: 'var(--text-muted)' }}>{NHAN_LOAI[r.resourceType] ?? r.resourceType}</span>{' '}
                  <code className="text-body">{r.resourceId.slice(0, 14)}</code>
                </td>
                <td className="px-3 py-2">
                  {r.actor
                    ? <>{r.actor.fullName}<br />
                        <span className="text-meta" style={{ color: 'var(--text-subtle)' }}>{r.actorRole}</span></>
                    : <span style={{ color: 'var(--text-subtle)' }}>hệ thống</span>}
                </td>
                <td className="px-3 py-2" style={{ color: 'var(--text-muted)' }}>{r.reason ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="p-8 text-center" style={{ color: 'var(--text-subtle)' }}>Không có bản ghi nào khớp bộ lọc.</p>
        )}
      </div>

      {soTrang > 1 && (
        <nav className="mt-4 flex flex-wrap gap-1.5" aria-label="Phân trang">
          {Array.from({ length: soTrang }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === soTrang || Math.abs(p - trang) <= 2)
            .map((p, i, arr) => (
              <span key={p} className="flex gap-1.5">
                {i > 0 && arr[i - 1] !== p - 1 && <span className="px-1" style={{ color: 'var(--text-subtle)' }}>…</span>}
                <Chip href={url({ trang: String(p) })} on={p === trang}>{p}</Chip>
              </span>
            ))}
        </nav>
      )}
    </div>
  )
}

function Chip({ href, on, canh, children }: {
  href: string; on: boolean; canh?: boolean; children: React.ReactNode
}) {
  return (
    <Link href={href}
          className="rounded-full border px-3 py-1.5 text-body font-semibold transition-colors"
          style={{
            borderColor: on ? (canh ? 'var(--danger)' : 'var(--primary)') : 'var(--border-strong)',
            background: on ? (canh ? 'var(--danger-soft)' : 'var(--primary-soft)') : 'var(--surface)',
            color: on ? (canh ? 'var(--danger)' : 'var(--primary-text)') : 'var(--text-muted)',
          }}>
      {children}
    </Link>
  )
}
