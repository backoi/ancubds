'use client'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { Cookie } from 'lucide-react'
import { CO_ICON, NET_ICON } from '@/components/ui/icon'

const KEY = 'bds_cookie_choice'

function docLuaChon(): string {
  try { return localStorage.getItem(KEY) ?? '' } catch { return 'KHONG-DOC-DUOC' }
}

const nguoiNghe = new Set<() => void>()
function dangKy(bao: () => void) {
  nguoiNghe.add(bao)
  return () => { nguoiNghe.delete(bao) }
}
function daDoi() { for (const bao of nguoiNghe) bao() }

export function CookieConsent() {
  const luu = useSyncExternalStore(dangKy, docLuaChon, () => 'SSR')

  const chon = (v: 'GRANT' | 'DECLINE') => {
    try { localStorage.setItem(KEY, v) } catch {  }
    daDoi()
  }

  if (luu !== '') return null

  return (
    <div
      role="dialog"
      aria-label="Lựa chọn về cookie"
      className="hien-khung fixed bottom-3 left-3 z-[90] w-[min(26.25rem,calc(100vw-1.5rem))] rounded-[var(--radius-lg)] border p-4"
      style={{ background: 'var(--surface)', borderColor: 'var(--border-strong)', boxShadow: 'var(--shadow-lg)' }}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: 'var(--bg-muted)' }}>
          <Cookie size={CO_ICON.lon} strokeWidth={NET_ICON} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-base leading-relaxed" style={{ color: 'var(--text)' }}>
            Chúng tôi dùng cookie để vận hành tài khoản và ghi nhớ lựa chọn của bạn.
            Cookie cho mục đích <strong>phân tích hành vi</strong> và <strong>tiếp thị</strong> chỉ
            bật khi bạn đồng ý, và tắt được bất cứ lúc nào.
          </p>
          <p className="mt-1.5 text-body" style={{ color: 'var(--text-muted)' }}>
            <Link href="/chinh-sach-bao-mat" className="link">Chính sách bảo vệ dữ liệu</Link>
            {' · '}
            <Link href="/tai-khoan/quyen-rieng-tu" className="link">Tuỳ chỉnh từng mục đích</Link>
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button onClick={() => chon('DECLINE')} className="btn btn-sm btn-outline flex-1">
              Chỉ cookie cần thiết
            </button>
            <button onClick={() => chon('GRANT')} className="btn btn-sm btn-primary flex-1">
              Đồng ý tất cả
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
