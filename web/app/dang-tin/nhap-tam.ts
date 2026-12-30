'use client'
import type { Draft } from './constants'

const TIEN_TO = 'ancu:nhap-tin'
const KHOA_CU = TIEN_TO
const HAN_MS = 1000 * 60 * 60 * 24 * 7

export type NhapTam = { luc: number; draft: Draft }

const khoaCua = (userId: string) => `${TIEN_TO}:${userId}`

export function donNhapNguoiKhac(userId: string): void {
  try {
    const giu = khoaCua(userId)
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i)
      if (!k) continue
      if (k === KHOA_CU || (k.startsWith(`${TIEN_TO}:`) && k !== giu)) {
        localStorage.removeItem(k)
      }
    }
  } catch {  }
}

export function docNhapTam(userId: string): NhapTam | null {
  try {
    donNhapNguoiKhac(userId)
    const raw = localStorage.getItem(khoaCua(userId))
    if (!raw) return null
    const n = JSON.parse(raw) as NhapTam
    if (!n?.draft || typeof n.luc !== 'number') return null
    if (Date.now() - n.luc > HAN_MS) { localStorage.removeItem(khoaCua(userId)); return null }
    return n
  } catch {
    return null
  }
}

export function ghiNhapTam(userId: string, draft: Draft): void {
  try {
    donNhapNguoiKhac(userId)
    localStorage.setItem(khoaCua(userId), JSON.stringify({ luc: Date.now(), draft }))
  } catch {  }
}

export function xoaNhapTam(userId: string): void {
  try { localStorage.removeItem(khoaCua(userId)) } catch {  }
}

export function docThoNhapTam(userId: string): string | null {
  try { return localStorage.getItem(khoaCua(userId)) } catch { return null }
}
