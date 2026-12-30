'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export type MucCon = { href: string; label: string }

export function NavDropdown({
  href, label, muc, className, style,
}: {
  href: string
  label: string
  muc: MucCon[]
  className?: string
  style?: React.CSSProperties
}) {
  const [mo, setMo] = useState(false)
  const boc = useRef<HTMLDivElement>(null)
  const hen = useRef<ReturnType<typeof setTimeout> | null>(null)

  const moRa = () => {
    if (hen.current) clearTimeout(hen.current)
    setMo(true)
  }
  const dongLai = () => {
    if (hen.current) clearTimeout(hen.current)
    hen.current = setTimeout(() => setMo(false), 120)
  }

  useEffect(() => {
    if (!mo) return
    const phim = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMo(false)
      boc.current?.querySelector<HTMLAnchorElement>('a')?.focus()
    }
    document.addEventListener('keydown', phim)
    return () => document.removeEventListener('keydown', phim)
  }, [mo])

  useEffect(() => () => { if (hen.current) clearTimeout(hen.current) }, [])

  return (
    <div
      ref={boc}
      className="relative"
      onMouseEnter={moRa}
      onMouseLeave={dongLai}
      onFocusCapture={moRa}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) dongLai()
      }}
    >
      <Link
        href={href}
        className={className}
        style={style}
        aria-expanded={mo}
        aria-haspopup="menu"
      >
        {label}
      </Link>

      {mo && (
        <div
          role="menu"
          aria-label={label}
          className="hien-xuong absolute left-0 top-full z-10 min-w-[15rem] overflow-hidden rounded-xl border py-1.5"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {muc.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              role="menuitem"
              onClick={() => setMo(false)}
              className="block whitespace-nowrap px-3.5 py-2 text-base font-medium transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--primary-text)]"
              style={{ color: 'var(--text-muted)' }}
            >
              {m.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
