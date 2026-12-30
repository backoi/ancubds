'use client'
import type { Draft } from './constants'

const DIEM = '/api/nhap-tin'

export function guiNhapLenTaiKhoan(userId: string, draft: Draft): void {
  try {
    const than = JSON.stringify({ cuaAi: userId, draft })
    const ok = navigator.sendBeacon?.(DIEM, new Blob([than], { type: 'application/json' }))
    if (!ok) {
      void fetch(DIEM, { method: 'POST', body: than, keepalive: true }).catch(() => {})
    }
  } catch {  }
}

export function xoaNhapTrenTaiKhoan(userId: string): void {
  try {
    void fetch(`${DIEM}?cua=${encodeURIComponent(userId)}`, { method: 'DELETE', keepalive: true })
      .catch(() => {})
  } catch {  }
}
