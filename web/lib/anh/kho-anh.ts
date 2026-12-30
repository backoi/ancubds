import 'server-only'
import path from 'node:path'

export const THU_MUC_ANH = process.env.UPLOAD_DIR ?? path.join(process.cwd(), '.uploads')

export const TIEN_TO_URL = '/api/anh/'

export function tenAnhHopLe(ten: string): boolean {
  return /^[0-9a-f]{64}\.webp$/.test(ten)
}

export function duongDanTep(ten: string): string {
  return path.join(THU_MUC_ANH, ten)
}

export function urlCuaAnh(ten: string): string {
  return TIEN_TO_URL + ten
}

export function tenTuUrl(url: string): string | null {
  if (!url.startsWith(TIEN_TO_URL)) return null
  const ten = url.slice(TIEN_TO_URL.length)
  return tenAnhHopLe(ten) ? ten : null
}
