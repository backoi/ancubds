'use server'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { huyYeuCauXoa, yeuCauXoa } from '@/lib/data/xoa-tai-khoan'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { ipNguoiGui } from '@/lib/auth/ip'
import { writeAudit } from '@/lib/data/legal'
import { MUC_DICH_THEO_MA } from '@/lib/domain/consent'

export async function doiDongY(purposeCode: string, dongY: boolean) {
  const user = await getSessionUser()
  if (!user) return { ok: false as const, loi: 'Chưa đăng nhập' }

  const mucDich = MUC_DICH_THEO_MA[purposeCode]
  if (!mucDich) return { ok: false as const, loi: 'Mục đích không hợp lệ' }
  if (mucDich.batBuoc) {
    return { ok: false as const, loi: 'Mục đích này không rút lại được' }
  }

  await db.consentRecord.create({
    data: { userId: user.id, purposeCode, action: dongY ? 'GRANT' : 'WITHDRAW', channel: 'WEB' },
  })
  await writeAudit({
    actorId: user.id,
    action: dongY ? 'CONSENT_GRANT' : 'CONSENT_WITHDRAW',
    resourceType: 'ConsentRecord',
    resourceId: purposeCode,
    reason: mucDich.ten,
  })

  revalidatePath('/tai-khoan/quyen-rieng-tu')
  return { ok: true as const }
}

export async function guiYeuCauXoa(): Promise<{ ok: boolean; error?: string }> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Cần đăng nhập' }
  const r = await yeuCauXoa(user.id, await layIpHienTai())
  if (!r.ok) return { ok: false, error: r.error }
  revalidatePath('/tai-khoan/quyen-rieng-tu')
  return { ok: true }
}

export async function huyXoa(): Promise<{ ok: boolean; error?: string }> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Cần đăng nhập' }
  const r = await huyYeuCauXoa(user.id, await layIpHienTai())
  if (!r.ok) return { ok: false, error: r.error }
  revalidatePath('/tai-khoan/quyen-rieng-tu')
  return { ok: true }
}

async function layIpHienTai(): Promise<string | undefined> {
  const ip = await ipNguoiGui()
  return ip === 'khong-ro' ? undefined : ip
}
