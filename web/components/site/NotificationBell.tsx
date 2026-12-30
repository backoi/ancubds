'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { timeAgo } from '@/lib/domain/format'
import { Bell, BadgeCheck, FileText, Phone, ShieldUser, CheckCheck, MessageSquareText } from 'lucide-react'
import { LOAI_THONG_BAO, doanLoai, type LoaiThongBao } from '@/lib/domain/thong-bao'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

const ICON: Record<LoaiThongBao, typeof Bell> = {
  TIN_DANG: FileText,
  PHAP_LY: BadgeCheck,
  LIEN_HE: Phone,
  TAI_KHOAN: ShieldUser,
  NOI_BO: MessageSquareText,
}

export type ThongBao = {
  id: string
  kind: string
  title: string
  body: string
  link: string | null
  readAt: string | null
  createdAt: string
}

export function NotificationBell({ items, tongChuaDoc }: { items: ThongBao[]; tongChuaDoc: number }) {
  const [mo, setMo] = useState(false)
  const [chiChuaDoc, setChiChuaDoc] = useState(false)
  const [tab, setTab] = useState<'TAT_CA' | LoaiThongBao>('TAT_CA')
  const [vuaDoc, setVuaDoc] = useState<Set<string>>(new Set())
  const [docHet, setDocHet] = useState(false)
  const [, start] = useTransition()
  const boc = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const danhSach = items.map((n) => ({
    ...n,
    readAt: n.readAt ?? (docHet || vuaDoc.has(n.id) ? n.createdAt : null),
    nhom: doanLoai(n.kind, n.title),
  }))

  useEffect(() => {
    if (!mo) return
    const ngoai = (e: MouseEvent) => {
      if (boc.current && !boc.current.contains(e.target as Node)) setMo(false)
    }
    const phim = (e: KeyboardEvent) => { if (e.key === 'Escape') setMo(false) }
    document.addEventListener('mousedown', ngoai)
    document.addEventListener('keydown', phim)
    return () => {
      document.removeEventListener('mousedown', ngoai)
      document.removeEventListener('keydown', phim)
    }
  }, [mo])

  const vuaDocChuaLuu = items.filter((n) => !n.readAt && (docHet || vuaDoc.has(n.id))).length
  const chuaDoc = docHet ? 0 : Math.max(0, tongChuaDoc - vuaDocChuaLuu)
  const chuaDocTheoNhom = (Object.keys(LOAI_THONG_BAO) as LoaiThongBao[])
    .map((k) => [k, danhSach.filter((n) => n.nhom === k && !n.readAt).length] as const)
  const nhomCoDuLieu = (Object.keys(LOAI_THONG_BAO) as LoaiThongBao[])
    .filter((k) => danhSach.some((n) => n.nhom === k))
  const hien = danhSach
    .filter((n) => tab === 'TAT_CA' || n.nhom === tab)
    .filter((n) => !chiChuaDoc || !n.readAt)

  function danhDau(id?: string) {
    if (id) setVuaDoc((s) => new Set(s).add(id))
    else setDocHet(true)
    start(async () => {
      await fetch('/api/thong-bao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(id ? { id } : { tatCa: true }),
      })
      router.refresh()
    })
  }

  return (
    <div ref={boc} className="relative">
      <button
        type="button"
        onClick={() => setMo((v) => !v)}
        aria-label={chuaDoc > 0 ? `Thông báo, ${chuaDoc} chưa đọc` : 'Thông báo'}
        aria-expanded={mo}
        aria-haspopup="dialog"
        className="relative grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-[var(--bg-muted)]"
        style={{ color: 'var(--text-muted)' }}
      >
        <Bell size={CO_ICON.rong} strokeWidth={NET_ICON} aria-hidden="true" />
        {chuaDoc > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full px-1 text-micro font-bold text-white"
            style={{ background: 'var(--accent)' }}
          >
            {chuaDoc > 99 ? '99+' : chuaDoc}
          </span>
        )}
      </button>

      {mo && (
        <div
          role="dialog"
          aria-label="Thông báo"
          className={
            'hien-xuong z-[80] overflow-hidden rounded-xl bg-white '
            + 'fixed right-3 top-[calc(var(--header-h)+0.5rem)] w-[min(35rem,calc(100vw-1.5rem))] '
            + 'lg:absolute lg:right-0 lg:top-[calc(100%+0.5rem)] lg:w-[35rem]'
          }
          style={{ border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}
        >
          <div className="flex items-center justify-between gap-2 border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
            <strong className="text-title">Thông báo</strong>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={chiChuaDoc}
                onClick={() => setChiChuaDoc((v) => !v)}
                className="flex items-center gap-1.5 text-body font-semibold"
                style={{ color: chiChuaDoc ? 'var(--primary-text)' : 'var(--text-muted)' }}
              >
                <span
                  className="relative h-[1.125rem] w-8 rounded-full transition-colors"
                  style={{ background: chiChuaDoc ? 'var(--primary)' : 'var(--border-strong)' }}
                >
                  <span
                    className="absolute top-[2px] h-[0.875rem] w-[0.875rem] rounded-full bg-white transition-transform"
                    style={{ left: 2, transform: chiChuaDoc ? 'translateX(0.875rem)' : 'none' }}
                  />
                </span>
                Chưa đọc
              </button>
              {chuaDoc > 0 && (
                <button
                  type="button"
                  onClick={() => danhDau()}
                  title="Đánh dấu tất cả đã đọc"
                  aria-label="Đánh dấu tất cả đã đọc"
                  className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-[var(--bg-muted)]"
                  style={{ color: 'var(--primary-text)' }}
                >
                  <CheckCheck size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {nhomCoDuLieu.length > 1 && (
            <div role="tablist" aria-label="Lọc theo nhóm"
                 className="flex flex-wrap gap-x-1 border-b px-2" style={{ borderColor: 'var(--border)' }}>
              {(['TAT_CA', ...nhomCoDuLieu] as const).map((k) => {
                const on = tab === k
                const n = k === 'TAT_CA' ? chuaDoc : (chuaDocTheoNhom.find(([x]) => x === k)?.[1] ?? 0)
                return (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setTab(k)}
                    className="relative shrink-0 whitespace-nowrap px-2.5 py-2.5 text-body font-semibold transition-colors"
                    style={{ color: on ? 'var(--primary-text)' : 'var(--text-muted)' }}
                  >
                    {k === 'TAT_CA' ? 'Tất cả' : LOAI_THONG_BAO[k]}
                    {n > 0 && (
                      <span className="ml-1 rounded-full px-1.5 py-[1px] text-micro font-bold text-white"
                            style={{ background: 'var(--accent)' }}>{n}</span>
                    )}
                    <span aria-hidden className="absolute inset-x-1.5 -bottom-px h-[2px] rounded-full"
                          style={{ background: 'var(--primary)', opacity: on ? 1 : 0 }} />
                  </button>
                )
              })}
            </div>
          )}

          <div className="max-h-[24rem] overflow-y-auto">
            {hien.length === 0 ? (
              <p className="px-4 py-8 text-center text-base" style={{ color: 'var(--text-subtle)' }}>
                {chiChuaDoc ? 'Không có thông báo chưa đọc.'
                  : tab === 'TAT_CA' ? 'Chưa có thông báo nào.'
                  : `Chưa có thông báo nhóm ${LOAI_THONG_BAO[tab].toLowerCase()}.`}
              </p>
            ) : (
              <ul>
                {hien.map((n) => {
                  const noiDung = (
                    <>
                      <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full"
                            style={{ background: n.nhom === 'PHAP_LY' ? 'var(--verified-soft)' : 'var(--bg-muted)' }}>
                        {(() => {
                          const I = ICON[n.nhom]
                          return <I size={CO_ICON.vua} strokeWidth={NET_ICON}
                                    color={n.nhom === 'PHAP_LY' ? 'var(--verified)' : 'var(--text-muted)'}
                                    aria-hidden="true" />
                        })()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-bold leading-snug">{n.title}</span>
                        <span className="mt-0.5 block text-body leading-snug" style={{ color: 'var(--text-muted)' }}>{n.body}</span>
                        <span className="mt-1 block text-meta" style={{ color: 'var(--text-subtle)' }}>{timeAgo(n.createdAt)}</span>
                      </span>
                      {!n.readAt && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ background: 'var(--accent)' }} aria-label="chưa đọc" />
                      )}
                    </>
                  )
                  const lop = 'flex w-full gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]'
                  return (
                    <li key={n.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                      {n.link ? (
                        <Link href={n.link} className={lop} onClick={() => { danhDau(n.id); setMo(false) }}>
                          {noiDung}
                        </Link>
                      ) : (
                        <button type="button" className={lop} onClick={() => danhDau(n.id)}>
                          {noiDung}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {tongChuaDoc > items.length && (
            <p className="border-t px-4 py-2.5 text-center text-meta"
               style={{ borderColor: 'var(--border)', color: 'var(--text-subtle)' }}>
              Đang hiện {items.length} thông báo gần nhất
            </p>
          )}
        </div>
      )}
    </div>
  )
}
