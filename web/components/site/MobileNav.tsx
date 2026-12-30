'use client'
import Link from 'next/link'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useHopThoai } from '@/components/ui/useHopThoai'
import type { SessionUser } from '@/lib/auth/roles'
import { Menu, X } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

export function MobileNav({
  nav, user, isInternal,
}: {
  nav: { href: string; label: string }[]
  user: SessionUser | null
  isInternal: boolean
}) {
  const [open, setOpen] = useState(false)
  const khung = useHopThoai(open, () => setOpen(false))

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Mở menu"
        className="btn btn-sm btn-ghost min-[1180px]:hidden"
      >
        <Menu size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
      </button>

      {open && createPortal((
        <div ref={khung} role="dialog" aria-modal="true" aria-label="Danh mục"
             className="fixed inset-0 z-[100] min-[1180px]:hidden">
          <button
            aria-label="Đóng menu"
            onClick={() => setOpen(false)}
            className="hien-nen absolute inset-0"
            style={{ background: 'rgba(8,12,22,.55)' }}
          />
          <nav
            className="hien-phai absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col overflow-y-auto p-4"
            style={{ background: 'var(--surface)' }}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-bold">Danh mục</span>
              <button onClick={() => setOpen(false)} aria-label="Đóng" className="btn btn-sm btn-ghost">
                <X size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
              </button>
            </div>

            <Link href="/dang-tin" onClick={() => setOpen(false)} className="btn btn-primary mb-3">
              Đăng tin bất động sản
            </Link>

            <div className="flex flex-col">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="border-b py-3 text-base font-semibold"
                  style={{ borderColor: 'var(--border)' }}
                >
                  {n.label}
                </Link>
              ))}
            </div>

            {isInternal && (
              <div className="mt-4 flex flex-col gap-2">
                <Link href="/quan-tri" onClick={() => setOpen(false)} className="btn btn-outline">
                  Nội bộ sàn
                </Link>
              </div>
            )}

            {!user && (
              <div className="mt-4 flex flex-col gap-2">
                <Link href="/dang-nhap" onClick={() => setOpen(false)} className="btn btn-primary">
                  Đăng nhập
                </Link>
                <Link href="/dang-ky" onClick={() => setOpen(false)} className="btn btn-outline">
                  Đăng ký
                </Link>
              </div>
            )}
          </nav>
        </div>
      ), document.body)}
    </>
  )
}
