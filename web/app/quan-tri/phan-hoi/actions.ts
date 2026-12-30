'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { VAI_TRO_NHAN_PHAN_HOI, type TrangThaiPhanHoi } from '@/lib/data/phan-hoi'

export type KetQua = { ok: true; thongBao: string } | { ok: false; loi: string }

async function kiemQuyen() {
  const user = await getSessionUser()
  if (!hasRole(user, ...VAI_TRO_NHAN_PHAN_HOI)) {
    throw new Error('Không đủ quyền xem phản hồi')
  }
  return user!
}

const THU_TU: Record<string, number> = { MOI: 0, DA_XEM: 1, DA_XU_LY: 2 }

export async function doiTrangThai(id: string, moi: TrangThaiPhanHoi): Promise<KetQua> {
  await kiemQuyen()

  const hienTai = await db.feedback.findUnique({ where: { id }, select: { status: true } })
  if (!hienTai) return { ok: false, loi: 'Không tìm thấy phản hồi này' }
  if (THU_TU[moi] <= THU_TU[hienTai.status]) {
    return { ok: false, loi: 'Không lùi được trạng thái đã đi qua' }
  }

  await db.feedback.update({ where: { id }, data: { status: moi } })
  revalidatePath('/quan-tri/phan-hoi')
  revalidatePath('/quan-tri')
  return { ok: true, thongBao: moi === 'DA_XEM' ? 'Đã đánh dấu đã xem' : 'Đã đánh dấu đã xử lý' }
}

export async function xemHetPhanHoiMoi(): Promise<KetQua> {
  await kiemQuyen()
  const { count } = await db.feedback.updateMany({
    where: { status: 'MOI' },
    data: { status: 'DA_XEM' },
  })
  revalidatePath('/quan-tri/phan-hoi')
  revalidatePath('/quan-tri')
  return { ok: true, thongBao: count ? `Đã đánh dấu đã xem ${count} phản hồi` : 'Không còn phản hồi mới' }
}
