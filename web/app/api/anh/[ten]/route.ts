import { NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import { duongDanTep, tenAnhHopLe } from '@/lib/anh/kho-anh'

export const runtime = 'nodejs'

export async function GET(_req: Request, { params }: { params: Promise<{ ten: string }> }) {
  const { ten } = await params
  if (!tenAnhHopLe(ten)) {
    return NextResponse.json({ error: 'Không tìm thấy ảnh' }, { status: 404 })
  }

  let noiDung: Buffer
  try {
    noiDung = await readFile(duongDanTep(ten))
  } catch {
    return NextResponse.json({ error: 'Không tìm thấy ảnh' }, { status: 404 })
  }

  return new NextResponse(new Uint8Array(noiDung), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Length': String(noiDung.length),
    },
  })
}
