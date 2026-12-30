import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { mkdir, writeFile, access } from 'node:fs/promises'
import sharp from 'sharp'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { THU_MUC_ANH, duongDanTep, urlCuaAnh } from '@/lib/anh/kho-anh'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const TOI_DA_TEP = 10
const TOI_DA_BYTE = 15 * 1024 * 1024
const TOI_DA_MOI_NGAY = 100
const CANH_TOI_DA = 2000
const DUOI = '.webp'

type Ra = { url: string; ten: string; trungVoiTin: string | null }

function loaiThat(b: Buffer): 'jpeg' | 'png' | 'webp' | null {
  if (b.length < 12) return null
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg'
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp'
  return null
}

export async function POST(req: Request) {
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: 'Cần đăng nhập để tải ảnh' }, { status: 401 })

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Dữ liệu gửi lên không đọc được' }, { status: 400 })
  }

  const teps = form.getAll('anh').filter((x): x is File => x instanceof File)
  if (teps.length === 0) return NextResponse.json({ error: 'Chưa chọn ảnh nào' }, { status: 400 })
  if (teps.length > TOI_DA_TEP) {
    return NextResponse.json({ error: `Mỗi lượt tối đa ${TOI_DA_TEP} ảnh` }, { status: 400 })
  }

  const tuGioNay = new Date(Date.now() - 24 * 3600_000)
  const daTai = await db.uploadedImage.count({
    where: { uploaderId: user.id, createdAt: { gte: tuGioNay } },
  })
  const conLai = TOI_DA_MOI_NGAY - daTai
  if (conLai <= 0) {
    return NextResponse.json(
      { error: `Bạn đã tải ${TOI_DA_MOI_NGAY} ảnh trong 24 giờ qua — hạn mức mỗi ngày. Thử lại sau.` },
      { status: 429 },
    )
  }

  await mkdir(THU_MUC_ANH, { recursive: true })

  const ok: Ra[] = []
  const hong: { ten: string; vi_sao: string }[] = []
  let daNhan = 0

  for (const tep of teps) {
    if (daNhan >= conLai) {
      hong.push({ ten: tep.name || 'ảnh', vi_sao: `vượt hạn mức ${TOI_DA_MOI_NGAY} ảnh/ngày (còn ${conLai})` })
      continue
    }
    const nhan = tep.name || 'ảnh'
    if (tep.size > TOI_DA_BYTE) {
      hong.push({ ten: nhan, vi_sao: `nặng hơn ${Math.round(TOI_DA_BYTE / 1024 / 1024)} MB` })
      continue
    }

    const goc = Buffer.from(await tep.arrayBuffer())
    if (!loaiThat(goc)) {
      hong.push({ ten: nhan, vi_sao: 'không phải ảnh JPEG, PNG hay WebP' })
      continue
    }

    let ra: Buffer
    try {
      ra = await sharp(goc, { limitInputPixels: 50_000_000 })
        .rotate()
        .resize({ width: CANH_TOI_DA, height: CANH_TOI_DA, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer()
    } catch {
      hong.push({ ten: nhan, vi_sao: 'tệp ảnh hỏng hoặc không giải mã được' })
      continue
    }

    const bam = createHash('sha256').update(ra).digest('hex')
    const tenTep = bam + DUOI
    const duong = duongDanTep(tenTep)

    const daCo = await access(duong).then(() => true, () => false)
    if (!daCo) await writeFile(duong, ra)

    const url = urlCuaAnh(tenTep)

    const trung = await db.mediaAsset.findFirst({
      where: { url },
      select: { property: { select: { listings: { select: { code: true }, take: 1 } } } },
    })

    await db.uploadedImage.create({
      data: { fileName: tenTep, uploaderId: user.id, bytes: ra.length },
    })
    daNhan++

    ok.push({ url, ten: tenTep, trungVoiTin: trung?.property.listings[0]?.code ?? null })
  }

  if (ok.length === 0) {
    return NextResponse.json({ error: hong[0]?.vi_sao ?? 'Không nhận được ảnh nào', hong }, { status: 400 })
  }
  return NextResponse.json({ anh: ok, hong })
}
