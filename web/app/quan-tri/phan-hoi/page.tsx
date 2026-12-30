import Link from 'next/link'
import type { Metadata } from 'next'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { timeAgo } from '@/lib/domain/format'
import {
  danhSachPhanHoi, demTheoTrangThai,
  LOAI_PHAN_HOI, TRANG_THAI_PHAN_HOI,
  VAI_TRO_NHAN_PHAN_HOI,
  type LoaiPhanHoi, type TrangThaiPhanHoi,
} from '@/lib/data/phan-hoi'
import { NutDoiTrangThai, NutXemHet } from './RowActions'
import { Star, MessageSquareText, LifeBuoy } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export const metadata: Metadata = { title: 'Phản hồi người dùng', robots: { index: false, follow: false } }

const laTrangThai = (v?: string): v is TrangThaiPhanHoi => !!v && v in TRANG_THAI_PHAN_HOI
const laLoai = (v?: string): v is LoaiPhanHoi => !!v && v in LOAI_PHAN_HOI

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ trang_thai?: string; loai?: string }>
}) {
  await batBuocNoiBo(VAI_TRO_NHAN_PHAN_HOI)

  const sp = await searchParams
  const trangThai = laTrangThai(sp.trang_thai) ? sp.trang_thai : undefined
  const loai = laLoai(sp.loai) ? sp.loai : undefined

  const [items, dem] = await Promise.all([
    danhSachPhanHoi({ trangThai, loai }),
    demTheoTrangThai(),
  ])
  const soMoi = dem.MOI ?? 0
  const tong = Object.values(dem).reduce((s, n) => s + n, 0)

  const url = (p: { trang_thai?: string; loai?: string }) => {
    const u = new URLSearchParams()
    const gop = { trang_thai: trangThai, loai, ...p }
    for (const [k, v] of Object.entries(gop)) if (v) u.set(k, v)
    const s = u.toString()
    return `/quan-tri/phan-hoi${s ? `?${s}` : ''}`
  }

  return (
    <div className="container-app py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-head font-bold">Phản hồi người dùng</h1>
          <p className="mt-1 max-w-3xl text-base" style={{ color: 'var(--text-muted)' }}>
            Đánh giá trải nghiệm và yêu cầu hỗ trợ gửi từ cụm trợ giúp ở góc màn hình.
            Người gửi <strong>không cần đăng nhập</strong>, nên nhiều phản hồi không kèm
            tên — phần lớn giá trị nằm ở lời nhắn và ở trang họ đang đứng lúc gửi.
          </p>
        </div>
        <NutXemHet soMoi={soMoi} />
      </div>

      <div className="card mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
        <span className="text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>
          Trạng thái
        </span>
        <div className="flex flex-wrap gap-1.5">
          <Chip href={url({ trang_thai: undefined })} dangChon={!trangThai} nhan="Tất cả" so={tong} />
          {(Object.keys(TRANG_THAI_PHAN_HOI) as TrangThaiPhanHoi[]).map((k) => (
            <Chip key={k} href={url({ trang_thai: k })} dangChon={trangThai === k}
                  nhan={TRANG_THAI_PHAN_HOI[k]} so={dem[k] ?? 0} />
          ))}
        </div>

        <span className="ml-auto text-body font-bold uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>
          Loại
        </span>
        <div className="flex flex-wrap gap-1.5">
          <Chip href={url({ loai: undefined })} dangChon={!loai} nhan="Cả hai" />
          {(Object.keys(LOAI_PHAN_HOI) as LoaiPhanHoi[]).map((k) => (
            <Chip key={k} href={url({ loai: k })} dangChon={loai === k} nhan={LOAI_PHAN_HOI[k]} />
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full" style={{ background: 'var(--bg-muted)' }}>
            <MessageSquareText size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-title-lg font-bold">
            {tong === 0 ? 'Chưa có phản hồi nào' : 'Không có phản hồi nào khớp bộ lọc'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-base" style={{ color: 'var(--text-muted)' }}>
            {tong === 0
              ? 'Khi có người gửi đánh giá hoặc yêu cầu hỗ trợ, phản hồi sẽ hiện ở đây và chuông thông báo của bạn sẽ báo.'
              : 'Thử bỏ bớt một bộ lọc.'}
          </p>
          {tong > 0 && (
            <Link href="/quan-tri/phan-hoi" className="btn btn-primary mt-4">Xoá bộ lọc</Link>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((f) => {
            const laDanhGia = f.kind === 'DANH_GIA'
            return (
              <li key={f.id} className="card p-4">
                <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
                        style={{ background: laDanhGia ? 'var(--primary-soft)' : 'var(--pending-soft)',
                                 color: laDanhGia ? 'var(--primary-text)' : 'var(--pending)' }}>
                    {laDanhGia
                      ? <Star size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
                      : <LifeBuoy size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-title">{LOAI_PHAN_HOI[f.kind as LoaiPhanHoi] ?? f.kind}</strong>
                      {f.score != null && <SaoDanhGia diem={f.score} />}
                      <NhanTrangThai ma={f.status} />
                      <span className="text-meta" style={{ color: 'var(--text-subtle)' }}>
                        {timeAgo(f.createdAt)}
                      </span>
                    </div>

                    {f.message ? (
                      <p className="mt-1.5 whitespace-pre-line text-base leading-relaxed">{f.message}</p>
                    ) : (
                      <p className="mt-1.5 text-base italic" style={{ color: 'var(--text-subtle)' }}>
                        {laDanhGia ? 'Chấm sao, không kèm lời nhắn' : 'Không mô tả thêm'}
                      </p>
                    )}

                    <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-body" style={{ color: 'var(--text-muted)' }}>
                      <Dong nhan="Người gửi" giaTri={
                        f.user ? `${f.user.fullName} (tài khoản)` : f.name ?? 'Không để lại tên'
                      } />
                      {(f.phone || f.user?.phone) && (
                        <Dong nhan="Điện thoại" giaTri={f.phone ?? f.user!.phone!} />
                      )}
                      {f.email && <Dong nhan="Email" giaTri={f.email} />}
                      {f.path && (
                        <div className="flex min-w-0 gap-1.5">
                          <dt className="shrink-0">Gửi từ</dt>
                          <dd className="min-w-0 break-all">
                            <Link href={f.path} className="link">{f.path}</Link>
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-start gap-2">
                    {f.status === 'MOI' && (
                      <NutDoiTrangThai id={f.id} moi="DA_XEM" nhan="Đã xem" />
                    )}
                    {f.status !== 'DA_XU_LY' && (
                      <NutDoiTrangThai id={f.id} moi="DA_XU_LY" nhan="Đã xử lý" chinh={f.status === 'DA_XEM'} />
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Dong({ nhan, giaTri }: { nhan: string; giaTri: string }) {
  return (
    <div className="flex min-w-0 gap-1.5">
      <dt className="shrink-0">{nhan}</dt>
      <dd className="min-w-0 break-all" style={{ color: 'var(--text)' }}>{giaTri}</dd>
    </div>
  )
}

function Chip({ href, dangChon, nhan, so }: { href: string; dangChon: boolean; nhan: string; so?: number }) {
  return (
    <Link
      href={href}
      aria-current={dangChon ? 'page' : undefined}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-body font-semibold transition-colors"
      style={{
        borderColor: dangChon ? 'var(--primary)' : 'var(--border-strong)',
        background: dangChon ? 'var(--primary-soft)' : 'transparent',
        color: dangChon ? 'var(--primary-text)' : 'var(--text-muted)',
      }}
    >
      {nhan}
      {so !== undefined && <span className="so-cot" style={{ color: 'var(--text-subtle)' }}>{so}</span>}
    </Link>
  )
}

function NhanTrangThai({ ma }: { ma: string }) {
  const lop = ma === 'MOI' ? 'badge-pending' : ma === 'DA_XU_LY' ? 'badge-verified' : 'badge-info'
  return <span className={`badge ${lop}`}>{TRANG_THAI_PHAN_HOI[ma as TrangThaiPhanHoi] ?? ma}</span>
}

function SaoDanhGia({ diem }: { diem: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${diem} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i} size={CO_ICON.nho} aria-hidden="true"
          fill={i <= diem ? 'currentColor' : 'none'}
          stroke="currentColor"
          style={{ color: i <= diem ? 'var(--accent)' : 'var(--border-strong)' }}
        />
      ))}
    </span>
  )
}
