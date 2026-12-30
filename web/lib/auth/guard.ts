import 'server-only'
import { redirect } from 'next/navigation'
import { getSessionUser, hasRole } from './session'
import type { SessionUser } from './roles'

export async function batBuocNoiBo(
  vaiTro: readonly string[],
): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!vaiTro.length) {
    redirect('/dang-nhap?tiep=/quan-tri')
  }
  if (!hasRole(user, ...vaiTro)) redirect('/dang-nhap?tiep=/quan-tri')
  return user!
}
