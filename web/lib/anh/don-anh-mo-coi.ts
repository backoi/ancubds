import 'server-only'
import { readdir, stat, unlink } from 'node:fs/promises'
import { db } from '@/lib/db'
import { THU_MUC_ANH, duongDanTep, tenAnhHopLe, tenTuUrl } from './kho-anh'

const AN_HAN_NGAY = 7

export type KetQuaDon = {
  tongTep: number
  dangDung: number
  moCoi: number
  daXoa: number
  conAnHan: number
  soMoCoi: number
  byteGiaiPhong: number
  viDu: string[]
}

async function tenDangDung(): Promise<Set<string>> {
  const dung = new Set<string>()

  const media = await db.mediaAsset.findMany({ select: { url: true } })
  for (const m of media) {
    const ten = tenTuUrl(m.url)
    if (ten) dung.add(ten)
  }

  const nhap = await db.listingDraft.findMany({ select: { data: true } })
  const gop = nhap.map((n) => n.data).join('\n')
  for (const khop of gop.matchAll(/[0-9a-f]{64}\.webp/g)) dung.add(khop[0])

  return dung
}

export async function donAnhMoCoi(
  { chiLietKe = false }: { chiLietKe?: boolean } = {},
): Promise<KetQuaDon> {
  const ra: KetQuaDon = {
    tongTep: 0, dangDung: 0, moCoi: 0, daXoa: 0, conAnHan: 0, soMoCoi: 0, byteGiaiPhong: 0, viDu: [],
  }

  let tep: string[]
  try {
    tep = await readdir(THU_MUC_ANH)
  } catch {
    return ra
  }

  const dung = await tenDangDung()
  const mocAnHan = Date.now() - AN_HAN_NGAY * 86400_000

  for (const ten of tep) {
    if (!tenAnhHopLe(ten)) continue
    ra.tongTep++

    if (dung.has(ten)) { ra.dangDung++; continue }

    const duong = duongDanTep(ten)

    const lanCuoi = await db.uploadedImage.findFirst({
      where: { fileName: ten },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    })

    let luc: number
    if (lanCuoi) {
      luc = lanCuoi.createdAt.getTime()
    } else {
      try {
        luc = (await stat(duong)).mtimeMs
      } catch {
        continue
      }
    }

    if (luc > mocAnHan) { ra.conAnHan++; continue }

    ra.moCoi++
    if (ra.viDu.length < 10) ra.viDu.push(ten)

    if (chiLietKe) continue

    try {
      const co = await stat(duong).then((x) => x.size, () => 0)
      await unlink(duong)
      await db.uploadedImage.deleteMany({ where: { fileName: ten } })
      ra.daXoa++
      ra.byteGiaiPhong += co
    } catch {
    }
  }

  if (!chiLietKe) {
    const tepTrenDia = new Set(tep)
    const soCu = await db.uploadedImage.findMany({
      where: { createdAt: { lt: new Date(mocAnHan) } },
      select: { id: true, fileName: true },
    })
    const canXoa = soCu.filter((x) => !tepTrenDia.has(x.fileName)).map((x) => x.id)
    if (canXoa.length > 0) {
      const n = await db.uploadedImage.deleteMany({ where: { id: { in: canXoa } } })
      ra.soMoCoi = n.count
    }
  }

  return ra
}
