'use client'
import { useEffect, useRef } from 'react'

const KHOA = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const ID_SCRIPT = 'cf-turnstile'
const NGUON = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

type Turnstile = {
  render: (el: HTMLElement, opts: {
    sitekey: string
    callback: (the: string) => void
    'error-callback'?: () => void
    theme?: 'light' | 'dark' | 'auto'
  }) => void
}

export function OCapcha({ onThe, onLoi }: { onThe: (the: string) => void; onLoi?: () => void }) {
  const o = useRef<HTMLDivElement>(null)
  const goiLai = useRef(onThe)
  const goiLoi = useRef(onLoi)

  useEffect(() => {
    goiLai.current = onThe
    goiLoi.current = onLoi
  })

  useEffect(() => {
    if (!KHOA) return

    const ve = () => {
      const t = (window as unknown as { turnstile?: Turnstile }).turnstile
      if (!t || !o.current || o.current.childElementCount > 0) return
      t.render(o.current, {
        sitekey: KHOA,
        theme: 'auto',
        callback: (the) => goiLai.current(the),
        'error-callback': () => goiLoi.current?.(),
      })
    }

    const san = document.getElementById(ID_SCRIPT)
    if (san) { ve(); return }

    const s = document.createElement('script')
    s.id = ID_SCRIPT
    s.src = NGUON
    s.async = true
    s.onload = ve
    s.onerror = () => goiLoi.current?.()
    document.head.appendChild(s)
  }, [])

  if (!KHOA) return null
  return <div ref={o} className="flex justify-center" />
}
