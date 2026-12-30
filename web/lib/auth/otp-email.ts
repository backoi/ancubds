import 'server-only'
import { createHash, randomInt, timingSafeEqual } from 'node:crypto'
import { db } from '../db'
import { guiMail } from '../mail/gui-mail'

const HAN_PHUT = 5
const TOI_DA_NHAP_SAI = 5
const CHO_GUI_LAI_GIAY = 60
const TOI_DA_MOI_GIO = 5

const bam = (ma: string) => createHash('sha256').update(ma).digest('hex')

function sinhMa(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

export type KetQuaGui =
  | { ok: true; hetHanLuc: Date }
  | { ok: false; loi: string }

export async function taoVaGuiMa(email: string): Promise<KetQuaGui> {
  const gio = new Date(Date.now() - 3600_000)
  const [ganNhat, soTrongGio] = await Promise.all([
    db.emailOtp.findFirst({ where: { email }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
    db.emailOtp.count({ where: { email, createdAt: { gte: gio } } }),
  ])

  if (ganNhat) {
    const troi = (Date.now() - ganNhat.createdAt.getTime()) / 1000
    if (troi < CHO_GUI_LAI_GIAY) {
      return { ok: false, loi: `Vui lòng đợi ${Math.ceil(CHO_GUI_LAI_GIAY - troi)} giây rồi xin mã mới.` }
    }
  }
  if (soTrongGio >= TOI_DA_MOI_GIO) {
    return { ok: false, loi: 'Đã xin mã quá nhiều lần trong một giờ. Thử lại sau.' }
  }

  await db.emailOtp.updateMany({
    where: { email, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  })

  const ma = sinhMa()
  const hetHanLuc = new Date(Date.now() + HAN_PHUT * 60_000)
  await db.emailOtp.create({ data: { email, codeHash: bam(ma), expiresAt: hetHanLuc } })

  await guiMail({
    den: email,
    tieuDe: `${ma} là mã đăng nhập An Cư của bạn`,
    text: [
      `Mã đăng nhập của bạn là: ${ma}`,
      '',
      `Mã có hiệu lực trong ${HAN_PHUT} phút và chỉ dùng được một lần.`,
      '',
      'Nếu bạn không yêu cầu mã này thì bỏ qua thư — không ai vào được tài khoản',
      'của bạn nếu không có mã.',
      '',
      'An Cư — Sàn giao dịch bất động sản',
    ].join('\n'),
    html: maHtml(ma),
  })

  void db.emailOtp
    .deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 24 * 3600_000) } } })
    .catch(() => 0)

  return { ok: true, hetHanLuc }
}

export type KetQuaKiem =
  | { ok: true }
  | { ok: false; loi: string }

export async function kiemMa(email: string, maNhap: string): Promise<KetQuaKiem> {
  const ma = maNhap.replace(/\s/g, '')
  if (!/^\d{6}$/.test(ma)) return { ok: false, loi: 'Mã gồm 6 chữ số.' }

  const dong = await db.emailOtp.findFirst({
    where: { email, usedAt: null },
    orderBy: { createdAt: 'desc' },
  })
  if (!dong) return { ok: false, loi: 'Chưa có mã nào đang chờ. Bấm "Gửi mã" để nhận mã mới.' }
  if (dong.expiresAt < new Date()) return { ok: false, loi: 'Mã đã hết hạn. Xin mã mới.' }
  if (dong.attempts >= TOI_DA_NHAP_SAI) {
    return { ok: false, loi: 'Mã này đã nhập sai quá nhiều lần. Xin mã mới.' }
  }

  const mong = Buffer.from(dong.codeHash, 'hex')
  const thuc = Buffer.from(bam(ma), 'hex')
  const dung = mong.length === thuc.length && timingSafeEqual(mong, thuc)

  if (!dung) {
    await db.emailOtp.update({ where: { id: dong.id }, data: { attempts: { increment: 1 } } })
    const conLai = TOI_DA_NHAP_SAI - dong.attempts - 1
    return {
      ok: false,
      loi: conLai > 0 ? `Mã không đúng. Còn ${conLai} lần thử.` : 'Mã không đúng. Xin mã mới.',
    }
  }

  await db.emailOtp.update({ where: { id: dong.id }, data: { usedAt: new Date() } })
  return { ok: true }
}

function maHtml(ma: string): string {
  return `<!doctype html>
<html lang="vi"><body style="margin:0;background:#f6f7f9;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
  <div style="max-width:480px;margin:32px auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:28px">
    <p style="margin:0 0 6px;font-size:14px;color:#6b7280">An Cư — Sàn giao dịch bất động sản</p>
    <h1 style="margin:0 0 18px;font-size:19px;color:#111827">Mã đăng nhập của bạn</h1>
    <div style="font-size:34px;font-weight:700;letter-spacing:.22em;color:#111827;background:#f3f4f6;border-radius:10px;padding:16px;text-align:center">${ma}</div>
    <p style="margin:18px 0 0;font-size:14px;line-height:1.6;color:#374151">
      Mã có hiệu lực trong ${HAN_PHUT} phút và chỉ dùng được một lần.
    </p>
    <p style="margin:10px 0 0;font-size:14px;line-height:1.6;color:#6b7280">
      Nếu bạn không yêu cầu mã này thì bỏ qua thư — không ai vào được tài khoản của bạn nếu không có mã.
    </p>
  </div>
</body></html>`
}
