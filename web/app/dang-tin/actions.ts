'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth/session'
import { writeAudit } from '@/lib/data/legal'
import { slugify } from '@/lib/domain/format'
import { draftSchema, DOC_SLOTS, type Draft, type SubmitResult } from './constants'

async function nextSeq(): Promise<number> {
  const [tin, bds] = await Promise.all([
    db.listing.findFirst({ orderBy: { code: 'desc' }, select: { code: true } }),
    db.property.findFirst({ orderBy: { code: 'desc' }, select: { code: true } }),
  ])
  const so = (c?: string | null) => {
    const n = Number(c?.replace(/\D/g, '') ?? 0)
    return Number.isFinite(n) ? n : 0
  }
  return Math.max(100000, so(tin?.code), so(bds?.code)) + 1
}

export async function submitListing(draft: Draft): Promise<SubmitResult> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Cần đăng nhập để đăng tin' }

  const parsed = draftSchema.safeParse(draft)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu chưa hợp lệ' }
  }
  const d = parsed.data

  for (const slot of DOC_SLOTS) {
    if (slot.required && !d.docs.some((x) => x.docType === slot.docType)) {
      return { ok: false, error: `Còn thiếu: ${slot.label}` }
    }
  }

  const ward = await db.location.findUnique({
    where: { id: d.wardId },
    select: { id: true, name: true, parent: { select: { name: true } } },
  })
  if (!ward) return { ok: false, error: 'Phường/xã không hợp lệ' }

  if (d.projectId) {
    const duAn = await db.project.findUnique({ where: { id: d.projectId }, select: { id: true } })
    if (!duAn) return { ok: false, error: 'Dự án không hợp lệ' }
  }

  const cover = Math.min(d.coverIndex, d.photos.length - 1)

  type TaoRa = { propertyId: string; propertyCode: string; listingCode: string; slug: string; caseId: string }
  const SO_LAN_THU = 5
  let tao: TaoRa | null = null

  for (let lan = 1; lan <= SO_LAN_THU; lan++) {
    const seq = await nextSeq()
    try {
      tao = await db.$transaction(async (tx) => {
        const property = await tx.property.create({
          data: {
            code: `BDS-${seq}`,
            propertyType: d.propertyType,
            areaSqm: d.areaSqm,
            bedrooms: d.bedrooms, bathrooms: d.bathrooms, floors: d.floors,
            direction: d.direction, furnishing: d.furnishing, legalDocType: d.legalDocType,
            frontageM: d.frontageM, roadWidthM: d.roadWidthM,
            addressLine: d.addressLine,
            streetName: d.streetName,
            wardId: ward.id, wardName: ward.name, provinceName: 'Hà Nội',
            projectId: d.projectId,
            lat: d.lat, lng: d.lng, hideExactLocation: d.hideExactLocation,
            legalStatus: 'SUBMITTED',
            ownerId: user.id,
            media: {
              create: d.photos.map((url, i) => ({
                url, kind: 'IMAGE', isCover: i === cover, sortOrder: i,
              })),
            },
            documents: {
              create: d.docs.map((x) => ({ docType: x.docType, fileUrl: x.fileUrl, fileName: x.fileName })),
            },
          },
          select: { id: true, code: true },
        })

        const listing = await tx.listing.create({
          data: {
            slug: `${slugify(d.title)}-pr${seq}`,
            code: `TIN-${seq}`,
            propertyId: property.id,
            transactionType: d.transactionType,
            title: d.title,
            description: d.description,
            descriptionDraft: d.descriptionDraft,
            descriptionConfirmedAt: d.descriptionDraft ? new Date() : null,
            priceVnd: d.priceVnd,
            priceUnit: d.priceUnit,
            negotiable: d.negotiable,
            status: 'CONTENT_REVIEW',
            createdById: user.id,
            contactName: d.contactName,
            contactPhone: d.contactPhone,
            contactEmail: d.contactEmail || null,
            hidePhone: d.hidePhone,
            priceHistory: { create: { priceVnd: d.priceVnd, note: 'Giá đăng ban đầu' } },
          },
          select: { code: true, slug: true },
        })

        const legalCase = await tx.legalCase.create({
          data: {
            propertyId: property.id,
            status: 'SUBMITTED',
            priority: 2,
            slaDueAt: new Date(Date.now() + 86400000),
          },
          select: { id: true },
        })

        return {
          propertyId: property.id, propertyCode: property.code,
          listingCode: listing.code, slug: listing.slug, caseId: legalCase.id,
        }
      })
      break
    } catch (e) {
      const trungMa = typeof e === 'object' && e !== null && (e as { code?: string }).code === 'P2002'
      if (!trungMa || lan === SO_LAN_THU) {
        console.error('[dang-tin] không tạo được tin', e)
        return {
          ok: false,
          error: trungMa
            ? 'Sàn đang nhận nhiều tin cùng lúc. Bấm gửi lại sau vài giây — nội dung bạn nhập vẫn còn.'
            : 'Không lưu được tin đăng. Thử lại sau ít phút; nội dung bạn nhập vẫn còn trên màn hình.',
        }
      }
      await new Promise((r) => setTimeout(r, 40 + Math.floor(Math.random() * 120)))
    }
  }
  if (!tao) return { ok: false, error: 'Không lưu được tin đăng. Thử lại sau ít phút.' }

  await db.notification.create({
    data: {
      userId: user.id, kind: 'TIN_DANG',
      title: 'Đã nhận tin đăng',
      body: `Tin ${tao.listingCode} đang chờ sàn duyệt nội dung — thường trong ngày làm việc. `
        + `Duyệt xong tin lên trang chính thức. Nộp giấy tờ cho tài sản ${tao.propertyCode} để thêm nhãn "Đã xác thực".`,
      link: '/tai-khoan/tin-dang',
    },
  })

  await writeAudit({
    actorId: user.id,
    actorRole: 'OWNER',
    action: 'LISTING_SUBMITTED',
    resourceType: 'Property',
    resourceId: tao.propertyId,
    reason: 'Chủ tài sản gửi hồ sơ qua wizard đăng tin',
    afterJson: {
      legalStatus: 'SUBMITTED', listingStatus: 'CONTENT_REVIEW',
      listingCode: tao.listingCode, docs: d.docs.map((x) => x.docType),
      draftDescriptionUsed: Boolean(d.descriptionDraft),
    },
  })

  revalidatePath('/quan-tri/tham-dinh')
  revalidatePath('/quan-tri')

  return { ok: true, caseId: tao.caseId, listingCode: tao.listingCode, propertyCode: tao.propertyCode, slug: tao.slug }
}

export async function timToaDo(
  diaChi: string
): Promise<{ ok: true; lat: number; lng: number; ten: string } | { ok: false; loi: string }> {
  const user = await getSessionUser()
  if (!user) return { ok: false, loi: 'Cần đăng nhập' }

  const q = diaChi.trim().replace(/\s+/g, ' ')
  if (q.length < 5) return { ok: false, loi: 'Địa chỉ quá ngắn để tra cứu' }

  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('q', q)
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('limit', '1')
  url.searchParams.set('countrycodes', 'vn')

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'AnCu-BDS/1.0',
        'Accept-Language': 'vi',
      },
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) return { ok: false, loi: `Dịch vụ bản đồ trả lỗi ${res.status}` }
    const ds = (await res.json()) as { lat?: string; lon?: string; display_name?: string }[]
    const d = ds?.[0]
    if (!d?.lat || !d?.lon) return { ok: false, loi: 'Không tìm thấy địa chỉ này trên bản đồ' }

    const lat = Number(d.lat)
    const lng = Number(d.lon)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { ok: false, loi: 'Dịch vụ bản đồ trả về toạ độ không hợp lệ' }
    }
    return {
      ok: true,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      ten: d.display_name ?? q,
    }
  } catch (e) {
    const het = e instanceof Error && e.name === 'TimeoutError'
    return { ok: false, loi: het ? 'Dịch vụ bản đồ phản hồi chậm, thử lại' : 'Không gọi được dịch vụ bản đồ' }
  }
}

export async function capNhatListing(listingId: string, draft: Draft): Promise<SubmitResult> {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'Cần đăng nhập' }

  const tin = await db.listing.findFirst({
    where: { id: listingId, createdById: user.id },
    select: { id: true, code: true, slug: true, status: true, priceVnd: true, propertyId: true },
  })
  if (!tin) return { ok: false, error: 'Không tìm thấy tin này trong tài khoản của bạn' }
  if (tin.status === 'DELETED') return { ok: false, error: 'Tin đã gỡ khỏi sàn, không sửa được' }
  if (tin.status === 'REPORTED_HOLD' || tin.status === 'TAKEN_DOWN') {
    return { ok: false, error: 'Tin đang do sàn xử lý. Liên hệ hỗ trợ nếu bạn muốn khiếu nại.' }
  }

  const parsed = draftSchema.safeParse(draft)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu chưa hợp lệ' }
  }
  const d = parsed.data

  const ward = await db.location.findUnique({ where: { id: d.wardId }, select: { id: true, name: true } })
  if (!ward) return { ok: false, error: 'Phường/xã không hợp lệ' }
  if (d.projectId) {
    const duAn = await db.project.findUnique({ where: { id: d.projectId }, select: { id: true } })
    if (!duAn) return { ok: false, error: 'Dự án không hợp lệ' }
  }

  const cover = Math.min(d.coverIndex, d.photos.length - 1)
  const doiGia = d.priceVnd !== tin.priceVnd

  const bds = await db.property.findUnique({
    where: { id: tin.propertyId },
    select: {
      propertyType: true, areaSqm: true, addressLine: true, wardId: true, legalDocType: true,
      legalStatus: true, legalTier: true,
      legalCase: { select: { id: true, status: true } },
    },
  })
  if (!bds) return { ok: false, error: 'Không tìm thấy tài sản của tin này' }

  const doiPhapLy =
    bds.propertyType !== d.propertyType
    || bds.areaSqm !== d.areaSqm
    || (bds.wardId ?? '') !== d.wardId
    || bds.addressLine.trim() !== d.addressLine.trim()
    || (bds.legalDocType ?? null) !== (d.legalDocType ?? null)

  const giayToCu = await db.legalDocument.findMany({
    where: { propertyId: tin.propertyId },
    select: { docType: true, fileUrl: true },
  })
  const khoa = (x: { docType: string; fileUrl: string }) => `${x.docType}\u0000${x.fileUrl}`
  const cuSet = new Set(giayToCu.map(khoa))
  const moiSet = new Set(d.docs.map(khoa))
  const doiGiayTo = cuSet.size !== moiSet.size || [...moiSet].some((k) => !cuSet.has(k))
  const themGiayTo = [...moiSet].some((k) => !cuSet.has(k))

  const moLaiHoSo = doiPhapLy || themGiayTo

  await db.$transaction(async (tx) => {
    await tx.property.update({
      where: { id: tin.propertyId },
      data: {
        propertyType: d.propertyType,
        areaSqm: d.areaSqm,
        bedrooms: d.bedrooms, bathrooms: d.bathrooms, floors: d.floors,
        direction: d.direction, furnishing: d.furnishing, legalDocType: d.legalDocType,
        frontageM: d.frontageM, roadWidthM: d.roadWidthM,
        addressLine: d.addressLine, streetName: d.streetName,
        wardId: ward.id, wardName: ward.name,
        projectId: d.projectId,
        lat: d.lat, lng: d.lng, hideExactLocation: d.hideExactLocation,
        ...(doiPhapLy ? { legalStatus: 'SUBMITTED', legalTier: null, legalScore: null, verifiedAt: null } : {}),
      },
    })

    if (doiGiayTo) {
      await tx.legalDocument.deleteMany({ where: { propertyId: tin.propertyId } })
      if (d.docs.length) {
        await tx.legalDocument.createMany({
          data: d.docs.map((x) => ({
            propertyId: tin.propertyId, docType: x.docType, fileUrl: x.fileUrl, fileName: x.fileName,
          })),
        })
      }
    }

    if (moLaiHoSo) {
      if (bds.legalCase) {
        await tx.legalCase.update({
          where: { id: bds.legalCase.id },
          data: { status: 'SUBMITTED', decidedAt: null, assignedToId: null, slaDueAt: new Date(Date.now() + 86400000) },
        })
      } else {
        await tx.legalCase.create({
          data: { propertyId: tin.propertyId, status: 'SUBMITTED', priority: 2, slaDueAt: new Date(Date.now() + 86400000) },
        })
      }
    }

    await tx.mediaAsset.deleteMany({ where: { propertyId: tin.propertyId, kind: 'IMAGE' } })
    await tx.mediaAsset.createMany({
      data: d.photos.map((url, i) => ({
        propertyId: tin.propertyId, url, kind: 'IMAGE', isCover: i === cover, sortOrder: i,
      })),
    })

    await tx.listing.update({
      where: { id: tin.id },
      data: {
        transactionType: d.transactionType,
        title: d.title,
        description: d.description,
        descriptionDraft: d.descriptionDraft,
        priceVnd: d.priceVnd,
        priceUnit: d.priceUnit,
        negotiable: d.negotiable,
        contactName: d.contactName,
        contactPhone: d.contactPhone,
        contactEmail: d.contactEmail || null,
        status: 'CONTENT_REVIEW',
        publishedAt: null,
      },
    })

    if (doiGia) {
      await tx.listingPriceHistory.create({
        data: { listingId: tin.id, priceVnd: d.priceVnd, note: 'Chủ tin sửa giá' },
      })
    }
  })

  await writeAudit({
    actorId: user.id,
    actorRole: 'OWNER',
    action: 'OWNER_LISTING_EDITED',
    resourceType: 'Listing',
    resourceId: tin.id,
    beforeJson: { status: tin.status, priceVnd: tin.priceVnd, legalStatus: bds.legalStatus, legalTier: bds.legalTier },
    afterJson: {
      status: 'CONTENT_REVIEW', priceVnd: d.priceVnd,
      matNhanXacThuc: doiPhapLy, nopThemGiayTo: themGiayTo,
    },
  }).catch(() => 0)

  if (doiPhapLy && bds.legalStatus === 'VERIFIED') {
    await db.notification.create({
      data: {
        userId: user.id, kind: 'PHAP_LY',
        title: 'Tin đã mất nhãn "Đã xác thực"',
        body: `Bạn vừa sửa thông tin pháp lý của tin ${tin.code} (loại hình, diện tích, địa chỉ hoặc giấy tờ). `
          + 'Hồ sơ đã vào lại hàng thẩm định; nhãn sẽ quay lại sau khi sàn đối chiếu xong.',
        link: '/tai-khoan/tin-dang',
      },
    }).catch(() => 0)
  }

  revalidatePath('/tai-khoan/tin-dang')
  revalidatePath(`/${tin.slug}`)
  revalidatePath('/quan-tri/tham-dinh')
  return { ok: true, listingCode: tin.code, slug: tin.slug, daSua: true }
}
