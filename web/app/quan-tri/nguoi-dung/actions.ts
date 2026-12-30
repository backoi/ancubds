'use server'
import { revalidatePath } from 'next/cache'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { VAI_TRO_DUOC_XOA, xoaNguoiDung, type KetQuaXoa } from '@/lib/data/quan-tri-xoa'

export type { KetQuaXoa }

export async function xoaTaiKhoanNguoiDung(userId: string, lyDo: string): Promise<KetQuaXoa> {
  const user = await getSessionUser()
  if (!hasRole(user, ...VAI_TRO_DUOC_XOA)) {
    return { ok: false, loi: 'Chỉ quản trị vận hành và thẩm định cấp cao mới xoá được tài khoản' }
  }
  const r = await xoaNguoiDung(userId, { id: user!.id, roles: user!.roles }, lyDo)
  if (r.ok) {
    revalidatePath('/quan-tri/nguoi-dung')
    revalidatePath('/quan-tri')
  }
  return r
}
