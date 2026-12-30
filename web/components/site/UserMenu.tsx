'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ROLE_LABELS, type SessionUser } from '@/lib/auth/roles'
import { ChevronDown } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export function UserMenu({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onEsc)
    }
  }, [open])

  if (!user) {
    return (
      <Link href="/dang-nhap" className="btn btn-sm btn-primary">
        Đăng nhập
      </Link>
    )
  }

  const initials = user.fullName.split(' ').slice(-2).map((s) => s[0]).join('')

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menu tài khoản"
        className="flex items-center gap-2 rounded-full border p-0.5 pr-2 transition-colors hover:bg-[var(--bg-muted)]"
        style={{ borderColor: 'var(--border)' }}
      >
        <span
          className="grid h-8 w-8 place-items-center rounded-full text-micro font-bold"
          style={{ background: 'var(--primary-soft)', color: 'var(--primary-text)' }}
        >
          {initials}
        </span>
        <ChevronDown size={CO_ICON.nho} strokeWidth={NET_ICON} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="card absolute right-0 top-full mt-2 w-64 overflow-hidden p-1.5"
          style={{ boxShadow: 'var(--shadow-lg)' }}
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-bold">{user.fullName}</p>
            {user.phone && (
              <p className="text-xs" style={{ color: 'var(--text-subtle)' }}>{user.phone}</p>
            )}
            <div className="mt-1.5 flex flex-wrap gap-1">
              {user.roles.map((r) => (
                <span key={r} className="badge badge-muted text-micro">{ROLE_LABELS[r] ?? r}</span>
              ))}
            </div>
            {user.orgName && (
              <p className="mt-1.5 truncate text-caption" style={{ color: 'var(--text-subtle)' }}>
                {user.orgName}
              </p>
            )}
          </div>
          <div className="divider my-1" />
          {[
            { href: '/tai-khoan/tin-dang', label: 'Tin đăng của tôi' },
            { href: '/tai-khoan/lich-xem', label: 'Lịch xem nhà' },
            { href: '/tai-khoan/da-luu', label: 'Tin & bộ lọc đã lưu' },
            { href: '/tai-khoan/quyen-rieng-tu', label: 'Quyền riêng tư' },
          ].map((i) => (
            <Link
              key={i.href}
              href={i.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block rounded-md px-2.5 py-2 text-meta font-medium transition-colors hover:bg-[var(--bg-muted)]"
            >
              {i.label}
            </Link>
          ))}
          <div className="divider my-1" />
          <form action="/api/dang-xuat" method="post">
            <button
              type="submit"
              className="w-full rounded-md px-2.5 py-2 text-left text-meta font-medium transition-colors hover:bg-[var(--bg-muted)]"
              style={{ color: 'var(--danger)' }}
            >
              Đăng xuất
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
