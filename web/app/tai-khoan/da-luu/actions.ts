'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'

const TOI_DA = 30

type KetQua = { ok: boolean; loi?: string }

function duongDanHopLe(d: string): boolean {
  if (!d.startsWith('/') || d.startsWith('//')) return false
  if (d.length > 500) return false
  return true
}

export async function luuBoLoc(ten: string, duongDan: string): Promise<KetQua> {
  const user = await getSessionUser()
  if (!user) return { ok: false, loi: 'Cần đăng nhập để lưu bộ lọc' }

  const t = ten.trim().replace(/\s+/g, ' ')
  if (t.length < 2) return { ok: false, loi: 'Đặt tên cho bộ lọc (tối thiểu 2 ký tự)' }
  if (t.length > 80) return { ok: false, loi: 'Tên bộ lọc tối đa 80 ký tự' }
  if (!duongDanHopLe(duongDan)) return { ok: false, loi: 'Đường dẫn không hợp lệ' }

  const dem = await db.savedSearch.count({ where: { userId: user.id } })
  if (dem >= TOI_DA) {
    return { ok: false, loi: `Bạn đã lưu ${TOI_DA} bộ lọc — bỏ bớt một cái trước khi lưu thêm.` }
  }

  const trung = await db.savedSearch.findFirst({
    where: { userId: user.id, queryJson: JSON.stringify({ duongDan }) },
    select: { id: true },
  })
  if (trung) return { ok: false, loi: 'Bộ lọc này đã có trong danh sách của bạn' }

  await db.savedSearch.create({
    data: { userId: user.id, name: t, queryJson: JSON.stringify({ duongDan }) },
  })
  revalidatePath('/tai-khoan/da-luu')
  return { ok: true }
}

export async function xoaBoLoc(id: string): Promise<KetQua> {
  const user = await getSessionUser()
  if (!user) return { ok: false, loi: 'Cần đăng nhập' }
  const kq = await db.savedSearch.deleteMany({ where: { id, userId: user.id } })
  if (kq.count === 0) return { ok: false, loi: 'Không tìm thấy bộ lọc này' }
  revalidatePath('/tai-khoan/da-luu')
  return { ok: true }
}

export async function doiTanSuat(id: string, tanSuat: string): Promise<KetQua> {
  const user = await getSessionUser()
  if (!user) return { ok: false, loi: 'Cần đăng nhập' }
  if (!['INSTANT', 'DAILY', 'WEEKLY', 'OFF'].includes(tanSuat)) {
    return { ok: false, loi: 'Tần suất không hợp lệ' }
  }
  const kq = await db.savedSearch.updateMany({ where: { id, userId: user.id }, data: { alertFreq: tanSuat } })
  if (kq.count === 0) return { ok: false, loi: 'Không tìm thấy bộ lọc này' }
  revalidatePath('/tai-khoan/da-luu')
  return { ok: true }
}
