import Link from 'next/link'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { LAM_KIEM_DUYET } from '@/lib/auth/quyen-quan-tri'
import { hasRole } from '@/lib/auth/session'
import { VAI_TRO_DUOC_XOA } from '@/lib/data/quan-tri-xoa'
import type { Metadata } from 'next'
import { layDanhSachKiemDuyet, LY_DO_BAO_CAO, TRANG_THAI_TIN } from '@/lib/data/moderation'
import { formatArea, formatPriceByTx, timeAgo } from '@/lib/domain/format'
import { NutAnTin, NutDongBaoCao, NutDuyetTin, NutXoaTin } from './RowActions'

export const metadata: Metadata = { title: 'Kiểm duyệt tin', robots: { index: false, follow: false } }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ trang_thai?: string; bao_cao?: string; q?: string; trang?: string }>
}) {
  const nguoiDung = await batBuocNoiBo(LAM_KIEM_DUYET)
  const duocXoa = hasRole(nguoiDung, ...VAI_TRO_DUOC_XOA)
  const sp = await searchParams
  const loc = {
    trangThai: sp.trang_thai,
    coBaoCao: sp.bao_cao === '1',
    tuKhoa: sp.q?.trim() || undefined,
    trang: Number(sp.trang) || 1,
  }
  const { items, tong, trang, soTrang, demTheoTrangThai, soBaoCaoMo } =
    await layDanhSachKiemDuyet(loc)

  const url = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    const gop = { trang_thai: sp.trang_thai, bao_cao: sp.bao_cao, q: sp.q, ...p }
    for (const [k, v] of Object.entries(gop)) if (v) u.set(k, v)
    const s = u.toString()
    return `/quan-tri/tin-dang${s ? `?${s}` : ''}`
  }

  return (
    <div className="container-app py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-head font-bold">Kiểm duyệt tin</h1>
          <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
            Duyệt tin mới trước khi lên trang chính thức, và xử lý tin đã lên sàn:
            ẩn tin sai sự thật, giải quyết báo cáo. Mọi thao tác đều ghi vào sổ kiểm tra.
            Việc ở đây là xem <strong>nội dung</strong> — đối chiếu giấy tờ là việc của
            màn thẩm định pháp lý và nó quyết định nhãn &ldquo;Đã xác thực&rdquo;.
          </p>
        </div>
        {demTheoTrangThai.CONTENT_REVIEW > 0 && (
          <Link href={url({ trang_thai: 'CONTENT_REVIEW', trang: undefined })} className="btn btn-primary">
            <span className="badge badge-pending">{demTheoTrangThai.CONTENT_REVIEW}</span> tin chờ duyệt
          </Link>
        )}
        {soBaoCaoMo > 0 && (
          <Link href={url({ bao_cao: '1', trang: undefined })} className="btn btn-outline">
            <span className="badge badge-danger">{soBaoCaoMo}</span> báo cáo đang mở
          </Link>
        )}
      </div>

      <div className="card mb-4 p-3">
        <form className="mb-3 flex flex-wrap gap-2">
          {sp.trang_thai && <input type="hidden" name="trang_thai" value={sp.trang_thai} />}
          {sp.bao_cao && <input type="hidden" name="bao_cao" value={sp.bao_cao} />}
          <input
            name="q" defaultValue={sp.q ?? ''} className="input max-w-sm"
            placeholder="Tìm theo tiêu đề, mã tin hoặc số điện thoại…"
          />
          <button className="btn btn-primary">Tìm</button>
          {(sp.q || sp.trang_thai || sp.bao_cao) && (
            <Link href="/quan-tri/tin-dang" className="btn btn-ghost">Xoá lọc</Link>
          )}
        </form>

        <div className="flex flex-wrap gap-1.5">
          <Chip href={url({ trang_thai: undefined, trang: undefined })} on={!sp.trang_thai}>
            Tất cả
          </Chip>
          {Object.entries(TRANG_THAI_TIN).map(([ma, nhan]) => (
            <Chip key={ma} href={url({ trang_thai: ma, trang: undefined })} on={sp.trang_thai === ma}>
              {nhan} <span style={{ opacity: 0.65 }}>{demTheoTrangThai[ma] ?? 0}</span>
            </Chip>
          ))}
          <Chip href={url({ bao_cao: sp.bao_cao ? undefined : '1', trang: undefined })} on={loc.coBaoCao} canh>
            Có báo cáo
          </Chip>
        </div>
      </div>

      <p className="mb-2 text-base" style={{ color: 'var(--text-muted)' }}>
        <strong>{tong.toLocaleString('vi-VN')}</strong> tin · trang {trang}/{soTrang}
      </p>

      {items.length === 0 ? (
        <p className="card p-8 text-center text-title" style={{ color: 'var(--text-subtle)' }}>
          Không có tin nào khớp bộ lọc.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((l) => {
            const an = l.status === 'HIDDEN'
            return (
              <li key={l.id} className="card p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-1.5">
                      <span className={`badge ${an ? 'badge-danger' : l.status === 'PUBLISHED' ? 'badge-verified' : 'badge-muted'}`}>
                        {TRANG_THAI_TIN[l.status as keyof typeof TRANG_THAI_TIN] ?? l.status}
                      </span>
                      <span className="font-mono text-body" style={{ color: 'var(--text-subtle)' }}>{l.code}</span>
                      {l.reports.length > 0 && (
                        <span className="badge badge-danger">{l.reports.length} báo cáo</span>
                      )}
                    </div>
                    <Link href={`/${l.slug}`} target="_blank" className="block text-title font-bold hover:underline">
                      {l.title}
                    </Link>
                    <p className="mt-1 text-base" style={{ color: 'var(--text-muted)' }}>
                      <strong style={{ color: 'var(--accent)' }}>
                        {formatPriceByTx(l.priceVnd, l.transactionType)}
                      </strong>
                      {' · '}{formatArea(l.property.areaSqm)}{' · '}{l.property.wardName}
                      {' · '}đăng bởi <strong>{l.createdBy.fullName}</strong> ({l.createdBy.phone})
                      {l.publishedAt ? ` · ${timeAgo(l.publishedAt)}` : ''}
                    </p>
                  </div>
                  {l.createdBy.id === nguoiDung.id
                    ? (
                      <p className="shrink-0 text-meta leading-snug" style={{ maxWidth: '12rem', color: 'var(--text-subtle)' }}>
                        Tin của bạn — cần đồng nghiệp khác duyệt.
                      </p>
                    )
                    : l.status === 'CONTENT_REVIEW'
                      ? <NutDuyetTin listingId={l.id} maTin={l.code} />
                      : <NutAnTin listingId={l.id} status={l.status} maTin={l.code} />}
                  {duocXoa && <NutXoaTin listingId={l.id} maTin={l.code} />}
                </div>

                {l.reports.length > 0 && (
                  <ul className="mt-3 space-y-1.5 rounded-[var(--radius-sm)] p-2.5" style={{ background: 'var(--danger-soft)' }}>
                    {l.reports.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-base">
                        <span className="min-w-0">
                          <strong style={{ color: 'var(--danger)' }}>
                            {LY_DO_BAO_CAO[r.reasonCode] ?? r.reasonCode}
                          </strong>
                          {r.note ? <> — {r.note}</> : null}
                          <span className="ml-1.5" style={{ color: 'var(--text-subtle)' }}>{timeAgo(r.createdAt)}</span>
                        </span>
                        <NutDongBaoCao reportId={r.id} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}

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
    <Link
      href={href}
      className="rounded-full border px-3 py-1.5 text-body font-semibold transition-colors"
      style={{
        borderColor: on ? (canh ? 'var(--danger)' : 'var(--primary)') : 'var(--border-strong)',
        background: on ? (canh ? 'var(--danger-soft)' : 'var(--primary-soft)') : 'var(--surface)',
        color: on ? (canh ? 'var(--danger)' : 'var(--primary-text)') : 'var(--text-muted)',
      }}
    >
      {children}
    </Link>
  )
}
