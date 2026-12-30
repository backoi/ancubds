import Link from 'next/link'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { batBuocNoiBo } from '@/lib/auth/guard'
import { XEM_NGUOI_DUNG } from '@/lib/auth/quyen-quan-tri'
import { hasRole } from '@/lib/auth/session'
import { ROLE_LABELS } from '@/lib/auth/roles'
import { VAI_TRO_DUOC_XOA } from '@/lib/data/quan-tri-xoa'
import { formatDate, formatInt, maskPhone } from '@/lib/domain/format'

import { NutXoaNguoiDung } from './NutXoa'

export const metadata: Metadata = { title: 'Người dùng', robots: { index: false, follow: false } }

const VAI_TRO_NOI_BO = ['VERIFIER', 'VERIFIER_SENIOR', 'OPS_ADMIN', 'DPO', 'AUDITOR', 'FINANCE']
const laNoiBo = (roles: string) => roles.split(',').some((r) => VAI_TRO_NOI_BO.includes(r.trim()))

export default async function Page({
  searchParams,
}: { searchParams: Promise<{ q?: string; loc?: string }> }) {
  const user = await batBuocNoiBo(XEM_NGUOI_DUNG)
  const duocXoa = hasRole(user, ...VAI_TRO_DUOC_XOA)
  const sp = await searchParams
  const q = sp.q?.trim()
  const loc = sp.loc

  const users = await db.user.findMany({
    where: {
      ...(q
        ? { OR: [
            { fullName: { contains: q } },
            { phone: { contains: q } },
            { username: { contains: q } },
            { email: { contains: q } },
          ] }
        : {}),
      ...(loc === 'da-xoa' ? { anonymizedAt: { not: null } } : {}),
      ...(loc === 'cho-xoa' ? { deletionRequestedAt: { not: null }, anonymizedAt: null } : {}),
    },
    select: {
      id: true, fullName: true, username: true, phone: true, email: true, roles: true,
      kycStatus: true, createdAt: true, anonymizedAt: true, deletionRequestedAt: true,
      _count: { select: { listings: true, properties: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })

  const [tong, soChoXoa, soDaXoa] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { deletionRequestedAt: { not: null }, anonymizedAt: null } }),
    db.user.count({ where: { anonymizedAt: { not: null } } }),
  ])

  const url = (p: { q?: string; loc?: string }) => {
    const u = new URLSearchParams()
    for (const [k, v] of Object.entries({ q, loc, ...p })) if (v) u.set(k, v)
    const s = u.toString()
    return `/quan-tri/nguoi-dung${s ? `?${s}` : ''}`
  }

  return (
    <div className="container-app py-6">
      <h1 className="text-head font-bold">Người dùng</h1>
      <p className="mt-1 max-w-3xl text-base" style={{ color: 'var(--text-muted)' }}>
        Xoá ở đây là <strong>xoá danh tính</strong>, không phải xoá dòng dữ liệu: sổ kiểm tra,
        hồ sơ thẩm định, giao dịch và bản ghi đồng ý vẫn còn nhưng không còn chỉ về ai —
        đúng theo Luật Bảo vệ dữ liệu cá nhân 91/2025 Điều 19. Tin đăng của người đó cũng
        mất thông tin liên hệ ngay.
      </p>

      <div className="card mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
        <form className="flex items-center gap-2" action="/quan-tri/nguoi-dung">
          {loc && <input type="hidden" name="loc" value={loc} />}
          <input
            name="q" defaultValue={q} placeholder="Tìm theo tên, số điện thoại, tài khoản"
            aria-label="Tìm người dùng" className="input w-72"
          />
          <button type="submit" className="btn btn-sm btn-outline">Tìm</button>
        </form>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Chip href={url({ loc: undefined })} on={!loc} nhan="Tất cả" so={tong} />
          <Chip href={url({ loc: 'cho-xoa' })} on={loc === 'cho-xoa'} nhan="Đang chờ xoá" so={soChoXoa} />
          <Chip href={url({ loc: 'da-xoa' })} on={loc === 'da-xoa'} nhan="Đã xoá" so={soDaXoa} />
        </div>
      </div>

      {users.length === 0 ? (
        <div className="card mt-4 p-8 text-center">
          <h2 className="text-title-lg font-bold">Không có tài khoản nào khớp</h2>
          <Link href="/quan-tri/nguoi-dung" className="btn btn-primary mt-4">Xoá bộ lọc</Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {users.map((u) => {
            const noiBo = laNoiBo(u.roles)
            return (
              <li key={u.id} className="card flex flex-wrap items-start gap-x-4 gap-y-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-title">{u.fullName}</strong>
                    {noiBo && <span className="badge badge-primary">Nội bộ</span>}
                    {u.anonymizedAt && <span className="badge badge-danger">Đã xoá</span>}
                    {!u.anonymizedAt && u.deletionRequestedAt && (
                      <span className="badge badge-pending">Đang chờ xoá</span>
                    )}
                    {u.kycStatus === 'PASSED' && <span className="badge badge-verified">Đã eKYC</span>}
                  </div>
                  <dl className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-body" style={{ color: 'var(--text-muted)' }}>
                    {u.username && <Dong nhan="Tài khoản" giaTri={u.username} />}
                    {u.phone && <Dong nhan="Điện thoại" giaTri={maskPhone(u.phone)} />}
                    <Dong nhan="Vai trò" giaTri={u.roles.split(',').map((r) => ROLE_LABELS[r.trim()] ?? r).join(' · ')} />
                    <Dong nhan="Tham gia" giaTri={formatDate(u.createdAt)} />
                    <div>
                      <dt className="inline font-semibold">Tin đăng: </dt>
                      <dd className="inline">
                        <Link href={`/quan-tri/nguoi-dung/${u.id}`} className="font-semibold hover:underline" style={{ color: 'var(--primary-text)' }}>
                          {formatInt(u._count.listings)} — xem tất cả →
                        </Link>
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="shrink-0">
                  {u.anonymizedAt ? (
                    <span className="text-body" style={{ color: 'var(--text-subtle)' }}>
                      Đã xoá {formatDate(u.anonymizedAt)}
                    </span>
                  ) : noiBo ? (
                    <span className="text-body" style={{ color: 'var(--text-subtle)' }}>
                      Tài khoản nội bộ — không xoá ở màn này
                    </span>
                  ) : duocXoa ? (
                    <NutXoaNguoiDung userId={u.id} ten={u.fullName} soTin={u._count.listings} />
                  ) : (
                    <span className="text-body" style={{ color: 'var(--text-subtle)' }}>
                      Cần quyền quản trị vận hành
                    </span>
                  )}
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

function Chip({ href, on, nhan, so }: { href: string; on: boolean; nhan: string; so: number }) {
  return (
    <Link
      href={href}
      aria-current={on ? 'page' : undefined}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-body font-semibold transition-colors"
      style={{
        borderColor: on ? 'var(--primary)' : 'var(--border-strong)',
        background: on ? 'var(--primary-soft)' : 'transparent',
        color: on ? 'var(--primary-text)' : 'var(--text-muted)',
      }}
    >
      {nhan}
      <span className="so-cot" style={{ color: 'var(--text-subtle)' }}>{so}</span>
    </Link>
  )
}
