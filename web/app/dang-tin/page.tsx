import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { xepTheoTen } from '@/lib/domain/sort-vi'
import { getSessionUser } from '@/lib/auth/session'
import { layNhapCuaToi } from '@/lib/data/nhap-tin'
import { PostWizard } from './PostWizard'
import { EMPTY_DRAFT, type Draft } from './constants'

export const metadata: Metadata = {
  title: 'Đăng tin bất động sản',
  description: 'Đăng tài sản lên sàn. Hồ sơ pháp lý được chuyên viên của sàn thẩm định trước khi tin hiển thị.',
  robots: { index: false, follow: false },
}

export default async function PostListingPage({
  searchParams,
}: {
  searchParams: Promise<{ nhap?: string; sua?: string }>
}) {
  const { nhap: coTiepTuc, sua: suaId } = await searchParams
  const user = await getSessionUser()
  if (!user) redirect('/dang-nhap?tiep=' + encodeURIComponent('/dang-tin'))

  const wardRows = await db.location.findMany({
    where: { level: 'WARD' },
    select: { id: true, name: true, kind: true, lat: true, lng: true },
    orderBy: { name: 'asc' },
  })
  const wards = xepTheoTen(wardRows).map((w) => ({
    id: w.id, name: w.name, kind: (w.kind === 'XA' ? 'XA' : 'PHUONG') as 'PHUONG' | 'XA',
    lat: w.lat, lng: w.lng,
  }))

  const projects = await db.project.findMany({
    select: { id: true, name: true, wardName: true },
    orderBy: { name: 'asc' },
  }).then(xepTheoTen)

  const photoPool = Array.from({ length: 24 }, (_, i) => `/demo/nha/${i + 1}.jpg`)

  const nhap = await layNhapCuaToi(user!.id)
  const nhapTaiKhoan = nhap
    ? { luc: nhap.luc.toISOString(), draft: nhap.draft as never }
    : null

  const tinDangSua = suaId ? await taiTinDeSua(suaId, user.id) : null

  return (
    <PostWizard
      userId={user.id}
      tinDangSua={tinDangSua}
      nhapTaiKhoan={nhapTaiKhoan}
      tiepTucNhap={coTiepTuc === '1'}
      wards={wards}
      photoPool={photoPool}
      contactName={user.fullName}
      contactPhone={user.phone ?? ''}
      projects={projects}
    />
  )
}

async function taiTinDeSua(
  listingId: string,
  userId: string,
): Promise<{ id: string; code: string; draft: Draft } | null> {
  const l = await db.listing.findFirst({
    where: {
      id: listingId,
      createdById: userId,
      status: { notIn: ['DELETED', 'REPORTED_HOLD', 'TAKEN_DOWN'] },
    },
    select: {
      id: true, code: true, title: true, description: true, descriptionDraft: true,
      transactionType: true, priceVnd: true, priceUnit: true, negotiable: true,
      contactName: true, contactPhone: true, contactEmail: true, hidePhone: true,
      property: {
        select: {
          propertyType: true, areaSqm: true, bedrooms: true, bathrooms: true, floors: true,
          direction: true, furnishing: true, legalDocType: true,
          frontageM: true, roadWidthM: true,
          addressLine: true, streetName: true, wardId: true, projectId: true,
          lat: true, lng: true, hideExactLocation: true,
          media: { where: { kind: 'IMAGE' }, orderBy: { sortOrder: 'asc' }, select: { url: true, isCover: true } },
          documents: { select: { docType: true, fileName: true, fileUrl: true } },
        },
      },
    },
  })
  if (!l?.property) return null

  const p = l.property
  const wardId = p.wardId
  if (!wardId) return null
  const anh = p.media.map((m) => m.url)
  const biaIdx = Math.max(0, p.media.findIndex((m) => m.isCover))

  const donVi = l.priceVnd >= 1e9 ? 'TY' : l.priceVnd >= 1e6 ? 'TRIEU' : 'DONG'

  const draft: Draft = {
    ...EMPTY_DRAFT,
    transactionType: l.transactionType as Draft['transactionType'],
    propertyType: p.propertyType as Draft['propertyType'],
    wardId,
    streetName: p.streetName,
    addressLine: p.addressLine ?? '',
    projectId: p.projectId,
    lat: p.lat, lng: p.lng, hideExactLocation: p.hideExactLocation,
    areaSqm: p.areaSqm,
    bedrooms: p.bedrooms, bathrooms: p.bathrooms, floors: p.floors,
    direction: p.direction as Draft['direction'],
    furnishing: p.furnishing as Draft['furnishing'],
    frontageM: p.frontageM, roadWidthM: p.roadWidthM,
    priceVnd: l.priceVnd,
    priceUnit: l.priceUnit as Draft['priceUnit'],
    priceInputUnit: donVi,
    negotiable: l.negotiable,
    title: l.title,
    description: l.description ?? '',
    descriptionDraft: l.descriptionDraft,
    photos: anh,
    coverIndex: biaIdx,
    legalDocType: p.legalDocType as Draft['legalDocType'],
    docs: p.documents.map((d) => ({ docType: d.docType, fileName: d.fileName ?? '', fileUrl: d.fileUrl })),
    authorized: true,
    contactName: l.contactName ?? '',
    contactPhone: l.contactPhone ?? '',
    contactEmail: l.contactEmail,
    hidePhone: l.hidePhone,
  }
  return { id: l.id, code: l.code, draft }
}
