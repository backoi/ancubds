import { PrismaClient } from '../lib/generated/prisma'
import { HANOI, STREETS, STREETS_PHUONG_CHUNG, THON_XOM_CHUNG, PRICE_PER_SQM_M, POIS, PROJECTS_SEED } from '../lib/data/hanoi'
import { PROPERTY_TYPES, DIRECTIONS, LEGAL_DOC_TYPES, FURNISHING } from '../lib/domain/taxonomy'
import { makeRng, distanceMeters } from '../lib/domain/rng'
import { slugify } from '../lib/domain/format'
import { createHash } from 'node:crypto'
import { randomBytes, scrypt as scryptCb } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, l: number) => Promise<Buffer>
async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scrypt(plain.normalize('NFKC'), salt, 64)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

const db = new PrismaClient()
const rng = makeRng(20260920)

const IMG_COUNT = 49
function img(seed: string, _w = 800, _h = 600): string {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `/demo/nha/${(Math.abs(h) % IMG_COUNT) + 1}.jpg`
}

async function wipe() {
  await db.matchResult.deleteMany()
  await db.buyerRequirement.deleteMany()
  await db.dealStageHistory.deleteMany()
  await db.deal.deleteMany()
  await db.crmActivity.deleteMany()
  await db.crmContact.deleteMany()
  await db.coBroking.deleteMany()
  await db.viewing.deleteMany()
  await db.lead.deleteMany()
  await db.savedItem.deleteMany()
  await db.savedSearch.deleteMany()
  await db.listingReport.deleteMany()
  await db.listingPriceHistory.deleteMany()
  await db.listing.deleteMany()
  await db.legalReview.deleteMany()
  await db.legalCase.deleteMany()
  await db.legalDocument.deleteMany()
  await db.mediaAsset.deleteMany()
  await db.unitHold.deleteMany()
  await db.property.deleteMany()
  await db.projectUnit.deleteMany()
  await db.projectBlock.deleteMany()
  await db.projectProgress.deleteMany()
  await db.project.deleteMany()
  await db.notification.deleteMany()
  await db.auditLog.deleteMany()
  await db.consentRecord.deleteMany()
  await db.agentProfile.deleteMany()
  await db.feedback.deleteMany()
  await db.listingDraft.deleteMany()
  await db.user.deleteMany()
  await db.emailOtp.deleteMany()
  await db.pendingSignup.deleteMany()
  await db.loginThrottle.deleteMany()
  await db.organization.deleteMany()
  await db.location.deleteMany()
  await db.poi.deleteMany()
  await db.article.deleteMany()
  await db.banner.deleteMany()
}

let prevHash: string | null = null
let seq = 0
async function audit(o: {
  actorId?: string | null; actorRole?: string; action: string
  resourceType: string; resourceId: string; reason?: string
  beforeJson?: string; afterJson?: string; occurredAt?: Date
}) {
  const payload = JSON.stringify({ ...o, prevHash })
  const hash = createHash('sha256').update(payload).digest('hex')
  await db.auditLog.create({
    data: {
      actorId: o.actorId ?? null, actorRole: o.actorRole, action: o.action,
      resourceType: o.resourceType, resourceId: o.resourceId,
      beforeJson: o.beforeJson, afterJson: o.afterJson, reason: o.reason,
      ip: '127.0.0.1', hash, prevHash, seq: ++seq, occurredAt: o.occurredAt ?? new Date(),
    },
  })
  prevHash = hash
}

async function seedLocations() {
  await db.location.create({
    data: { id: HANOI.id, name: HANOI.name, slug: slugify(HANOI.name), level: 'PROVINCE', lat: 21.0278, lng: 105.8342 },
  })
  for (const w of HANOI.wards) {
    await db.location.create({
      data: {
        id: w.id, name: w.name, slug: slugify(w.name), level: 'WARD', kind: w.kind,
        parentId: HANOI.id, lat: w.lat, lng: w.lng,
      },
    })
  }
  const soPhuong = HANOI.wards.filter((w) => w.kind === 'PHUONG').length
  console.log(`  ✓ ${1 + HANOI.wards.length} đơn vị: Hà Nội + ${soPhuong} phường + ${HANOI.wards.length - soPhuong} xã`)
}

async function seedPois() {
  for (const p of POIS) {
    await db.poi.create({
      data: { name: p.name, category: p.category, subtype: p.subtype, lat: p.lat, lng: p.lng, wardName: p.ward },
    })
  }
  console.log(`  ✓ ${POIS.length} điểm tiện ích (${POIS.filter(p => p.category === 'NEGATIVE').length} yếu tố cần lưu ý)`)
}

function emailDemo(username: string): string | null {
  const goc = process.env.DEMO_EMAIL_GOC?.trim().toLowerCase()
  if (!goc) return null
  const [ten, mien] = goc.split('@')
  if (!ten || !mien) return null
  return `${ten}+${username}@${mien}`
}

const DEMO_USERS = [
  { username: 'user1', phone: '0911000001', fullName: 'Nguyễn Văn Hùng', roles: 'USER,OWNER,BUYER' },
  { username: 'user2', phone: '0911000002', fullName: 'Trần Thị Lan',    roles: 'USER,OWNER,BUYER' },
  { username: 'user3', phone: '0911000003', fullName: 'Phạm Hoài Nam',   roles: 'USER,OWNER,AGENT,BUYER' },
  { username: 'user4', phone: '0911000004', fullName: 'Lê Minh Châu',    roles: 'USER,OWNER,AGENT,BUYER' },
  { username: 'user5', phone: '0911000005', fullName: 'Vũ Quốc Đạt',     roles: 'USER,OWNER,BUYER' },
]

const NOI_BO = [
  { username: 'admin', password: 'admin123', fullName: 'Quản trị sàn',      roles: 'OPS_ADMIN,VERIFIER_SENIOR,DPO,AUDITOR' },
  { username: 'mod1',  password: 'mod123',   fullName: 'Kiểm duyệt viên 1', roles: 'VERIFIER' },
  { username: 'mod2',  password: 'mod123',   fullName: 'Kiểm duyệt viên 2', roles: 'VERIFIER' },
]

async function seedOrgsAndUsers() {
  const vinhomes = await db.organization.create({
    data: { name: 'Công ty CP Đông Thành', taxCode: null, kind: 'DEVELOPER', status: 'APPROVED', logoUrl: img('org-vinhomes', 200, 200) },
  })
  const masterise = await db.organization.create({
    data: { name: 'Phương Nam Homes', taxCode: null, kind: 'DEVELOPER', status: 'APPROVED', logoUrl: img('org-masterise', 200, 200) },
  })
  const mik = await db.organization.create({
    data: { name: 'Thịnh Vượng Group', taxCode: null, kind: 'DEVELOPER', status: 'APPROVED', logoUrl: img('org-mik', 200, 200) },
  })
  const sanA = await db.organization.create({
    data: { name: 'Sàn giao dịch BĐS Thủ Đô', taxCode: '0108889001', kind: 'BROKERAGE', status: 'APPROVED', logoUrl: img('org-thudo', 200, 200) },
  })
  const sanB = await db.organization.create({
    data: { name: 'Đại lý phân phối Nhà Việt', taxCode: '0108889002', kind: 'AGENCY', status: 'APPROVED', logoUrl: img('org-nhaviet', 200, 200) },
  })

  const users: Record<string, { id: string; fullName: string; phone: string | null }> = {}

  for (const u of DEMO_USERS) {
    const created = await db.user.create({
      data: {
        phone: u.phone, username: u.username, passwordHash: await hashPassword(u.username),
        email: emailDemo(u.username),
        fullName: u.fullName, roles: u.roles,
        kycStatus: 'PASSED', kycVerifiedAt: new Date('2026-08-01'),
        avatarUrl: img(`avatar-${u.username}`, 200, 200),
      },
    })
    users[u.username] = created
    users[u.phone] = created
    for (const purpose of ['ACCOUNT_CORE', 'KYC_IDENTITY', 'PROPERTY_LEGAL_CHECK']) {
      await db.consentRecord.create({
        data: { userId: created.id, purposeCode: purpose, action: 'GRANT', policyVersion: 'v1', channel: 'WEB', ip: '127.0.0.1' },
      })
    }
  }

  for (const n of NOI_BO) {
    const created = await db.user.create({
      data: {
        phone: null, username: n.username, passwordHash: await hashPassword(n.password),
        fullName: n.fullName, roles: n.roles, kycStatus: 'PASSED', kycVerifiedAt: new Date('2026-08-01'),
      },
    })
    users[n.username] = created
  }

  const agents = [users['user3'], users['user4']]
  const owners = DEMO_USERS.map((u) => users[u.username])

  await db.agentProfile.create({
    data: {
      userId: agents[0].id, licenseNo: 'HN-2023-04812', licenseExpiry: new Date('2028-06-30'),
      verified: true, yearsExp: 6, areas: 'hn-cau-giay,hn-dong-da,hn-thanh-xuan',
      bio: 'Chuyên căn hộ và nhà riêng khu vực Cầu Giấy — Đống Đa. 6 năm kinh nghiệm, ưu tiên tài sản đã xác thực pháp lý.',
      rating: 4.8, dealsClosed: 43,
    },
  })
  await db.user.update({ where: { id: agents[0].id }, data: { orgId: sanA.id } })

  await db.agentProfile.create({
    data: {
      userId: agents[1].id, licenseNo: 'HN-2024-11907', licenseExpiry: new Date('2029-03-31'),
      verified: true, yearsExp: 4, areas: 'hn-tu-liem,hn-ha-dong,hn-long-bien',
      bio: 'Môi giới khu vực Từ Liêm — Hà Đông. Tư vấn căn hộ dự án và nhà phố.',
      rating: 4.5, dealsClosed: 21,
    },
  })
  await db.user.update({ where: { id: agents[1].id }, data: { orgId: sanB.id } })

  console.log(`  ✓ 5 tổ chức · ${DEMO_USERS.length} tài khoản người dùng · ${NOI_BO.length} tài khoản nội bộ`)
  return { users, agents, owners, orgs: { vinhomes, masterise, mik, sanA, sanB } }
}

async function seedProjects(orgs: Record<string, { id: string; name: string }>) {
  const byName: Record<string, string> = {
    'Đông Thành Group': orgs.vinhomes.id, 'Phương Nam Homes': orgs.masterise.id, 'Thịnh Vượng Group': orgs.mik.id,
  }
  const projects = []
  for (const p of PROJECTS_SEED) {
    const ward = HANOI.wards.find((w) => w.id === p.ward)!
    const project = await db.project.create({
      data: {
        slug: slugify(p.name), name: p.name,
        developerId: byName[p.developer] ?? null,
        addressLine: ward.name, wardId: ward.id,
        wardName: ward.name, provinceName: 'Hà Nội',
        lat: ward.lat + rng.float(-0.004, 0.004, 5), lng: ward.lng + rng.float(-0.004, 0.004, 5),
        projectType: p.type, totalUnits: p.units,
        priceFromVnd: p.from, priceToVnd: p.to,
        handoverYear: p.handover, status: p.status,
        scale: `${rng.int(3, 28)} toà · ${(p.units / 1000).toFixed(1)} nghìn căn`,
        amenities: p.amenities,
        coverUrl: img(`project-${slugify(p.name)}`, 1200, 700),
        description:
          `${p.name} do ${p.developer} phát triển tại ${ward.name}, Hà Nội. ` +
          `Quy mô ${p.units.toLocaleString('vi-VN')} căn, dự kiến bàn giao năm ${p.handover}. ` +
          `Tiện ích nội khu: ${p.amenities.split(',').join(', ')}.`,
      },
    })

    const blockCount = rng.int(2, 4)
    for (let bi = 0; bi < blockCount; bi++) {
      const floors = rng.int(18, 40)
      const block = await db.projectBlock.create({
        data: { projectId: project.id, name: `Toà ${String.fromCharCode(65 + bi)}`, floors },
      })
      const unitsPerFloor = rng.int(4, 8)
      for (let f = 5; f <= Math.min(floors, 5 + rng.int(4, 9)); f++) {
        for (let u = 1; u <= unitsPerFloor; u++) {
          const beds = rng.pick([1, 2, 2, 2, 3, 3, 4])
          const area = beds === 1 ? rng.float(42, 56) : beds === 2 ? rng.float(58, 78) : beds === 3 ? rng.float(82, 108) : rng.float(112, 150)
          const ppsm = (PRICE_PER_SQM_M[p.ward]?.sale ?? 120) * 1e6
          const price = Math.round((area * ppsm * rng.float(0.92, 1.18, 3)) / 1e6) * 1e6
          const r = rng.next()
          const status = r < 0.55 ? 'AVAILABLE' : r < 0.62 ? 'HELD' : r < 0.70 ? 'BOOKED' : r < 0.80 ? 'DEPOSITED' : r < 0.95 ? 'SOLD' : 'LOCKED_BY_DEV'
          await db.projectUnit.create({
            data: {
              projectId: project.id, blockId: block.id,
              code: `${String.fromCharCode(65 + bi)}-${f}-${String(u).padStart(2, '0')}`,
              floorNo: f, areaSqm: area, bedrooms: beds,
              direction: rng.pick(DIRECTIONS).code,
              view: rng.pick(['View nội khu', 'View thành phố', 'View hồ', 'View công viên', 'View đường lớn']),
              priceVnd: price, status,
            },
          })
        }
      }
    }

    if (p.status === 'SELLING') {
      const milestones = ['Khởi công', 'Hoàn thành móng', 'Xây thô tầng 10', 'Cất nóc', 'Hoàn thiện mặt ngoài']
      const n = rng.int(2, 4)
      for (let i = 0; i < n; i++) {
        await db.projectProgress.create({
          data: {
            projectId: project.id, title: milestones[i],
            note: `Cập nhật tiến độ ${milestones[i].toLowerCase()} theo kế hoạch.`,
            imageUrl: img(`progress-${slugify(p.name)}-${i}`, 800, 500),
            reportedAt: new Date(2026, i * 3, rng.int(1, 28)),
          },
        })
      }
    }
    projects.push(project)
  }
  const unitCount = await db.projectUnit.count()
  console.log(`  ✓ ${projects.length} dự án, ${unitCount} căn trong giỏ hàng`)
  return projects
}

function nearestPois(allPois: { name: string; category: string; subtype: string | null; lat: number; lng: number }[], lat: number, lng: number) {
  const byCat: Record<string, { name: string; subtype: string | null; distanceM: number }> = {}
  for (const p of allPois) {
    const d = distanceMeters(lat, lng, p.lat, p.lng)
    if (d > 5000) continue
    if (!byCat[p.category] || d < byCat[p.category].distanceM) {
      byCat[p.category] = { name: p.name, subtype: p.subtype, distanceM: Math.round(d) }
    }
  }
  return byCat
}

const HE_SO_GIA: Record<string, { sale: number; rent: number }> = {
  CAN_HO:    { sale: 0.30, rent: 0.45 },
  NHA_RIENG: { sale: 1.00, rent: 0.40 },
  NHA_PHO:   { sale: 1.00, rent: 0.55 },
  BIET_THU:  { sale: 0.80, rent: 0.30 },
  SHOPHOUSE: { sale: 1.15, rent: 0.70 },
  DAT:       { sale: 1.00, rent: 0.15 },
  DAT_NEN:   { sale: 0.90, rent: 0.15 },
  KHO_XUONG: { sale: 0.12, rent: 0.25 },
  VAN_PHONG: { sale: 0.60, rent: 1.00 },
  PHONG_TRO: { sale: 0.30, rent: 0.40 },
}

const BIEN_GIA_M2: Record<string, { sale: [number, number]; rent: [number, number] }> = {
  CAN_HO:    { sale: [35, 95],  rent: [0.10, 0.35] },
  NHA_RIENG: { sale: [60, 380], rent: [0.08, 0.30] },
  NHA_PHO:   { sale: [80, 420], rent: [0.12, 0.45] },
  BIET_THU:  { sale: [50, 300], rent: [0.07, 0.25] },
  SHOPHOUSE: { sale: [90, 450], rent: [0.15, 0.55] },
  DAT:       { sale: [25, 380], rent: [0.03, 0.12] },
  DAT_NEN:   { sale: [20, 300], rent: [0.03, 0.12] },
  KHO_XUONG: { sale: [10, 60],  rent: [0.06, 0.16] },
  VAN_PHONG: { sale: [40, 220], rent: [0.20, 0.70] },
  PHONG_TRO: { sale: [20, 120], rent: [0.08, 0.25] },
}

const ketTrongBien = (v: number, [min, max]: [number, number]) => Math.min(max, Math.max(min, v))

async function seedProperties(
  owners: { id: string; fullName: string; phone: string | null }[],
  agents: { id: string; fullName: string; phone: string | null }[],
  projects: { id: string; name: string; wardName: string; wardId: string | null }[],
  verifierId: string,
  seniorId: string
) {
  const allPois = await db.poi.findMany()
  const TARGET = Number(process.env.SEED_PROPERTIES ?? 250)
  let created = 0
  const stateCounts: Record<string, number> = {}

  for (let i = 0; i < TARGET; i++) {
    const isRent = rng.chance(0.28)
    const tx = isRent ? 'RENT' : 'SALE'
    const availTypes = PROPERTY_TYPES.filter((t) => (isRent ? t.forRent : t.forSale))
    const ptype = rng.pick(availTypes)

    const proj = ptype.code === 'CAN_HO' && rng.chance(0.45) ? rng.pick(projects) : null
    const ward = (proj?.wardId ? HANOI.wards.find((w) => w.id === proj.wardId) : null)
      ?? rng.pick(HANOI.wards)
    const street = rng.pick(
      STREETS[ward.id] ?? (ward.kind === 'XA' ? THON_XOM_CHUNG : STREETS_PHUONG_CHUNG)
    )

    const lat = ward.lat + rng.float(-0.006, 0.006, 5)
    const lng = ward.lng + rng.float(-0.006, 0.006, 5)

    const area =
      ptype.code === 'CAN_HO' ? rng.float(42, 135)
      : ptype.code === 'PHONG_TRO' ? rng.float(18, 35)
      : ptype.code === 'VAN_PHONG' ? rng.float(60, 320)
      : ptype.code === 'KHO_XUONG' ? rng.float(200, 1200)
      : ptype.code === 'DAT' || ptype.code === 'DAT_NEN' ? rng.float(60, 300)
      : ptype.code === 'BIET_THU' ? rng.float(150, 420)
      : rng.float(38, 120)

    const beds = ptype.hasRooms
      ? (area < 45 ? rng.int(1, 2) : area < 80 ? rng.int(2, 3) : area < 130 ? rng.int(3, 4) : rng.int(4, 6))
      : null
    const baths = beds ? Math.max(1, beds - rng.int(0, 1)) : null
    const tranTang = Math.max(2, Math.min(6, Math.floor(area / 25)))
    const floors = ['NHA_RIENG', 'NHA_PHO', 'BIET_THU', 'SHOPHOUSE'].includes(ptype.code)
      ? rng.int(2, tranTang)
      : null

    const band = PRICE_PER_SQM_M[ward.id] ?? { sale: 60, rent: 0.12 }
    const heSo = HE_SO_GIA[ptype.code] ?? { sale: 1, rent: 1 }
    const bien = BIEN_GIA_M2[ptype.code] ?? { sale: [20, 400] as [number, number], rent: [0.03, 0.7] as [number, number] }
    const price = isRent
      ? Math.round(
          (area * ketTrongBien(band.rent * heSo.rent * rng.float(0.8, 1.35, 3), bien.rent) * 1e6) / 5e5
        ) * 5e5
      : Math.round(
          (area * ketTrongBien(band.sale * heSo.sale * rng.float(0.82, 1.3, 3), bien.sale) * 1e6) / 1e7
        ) * 1e7

    const owner = rng.pick(owners)
    const legalDoc = isRent ? rng.pick(['SO_HONG', 'SO_DO', 'KHAC']) : rng.pick(LEGAL_DOC_TYPES).code

    const r = rng.next()
    const legalStatus =
      r < 0.52 ? 'VERIFIED'
      : r < 0.66 ? 'MANUAL_REVIEW'
      : r < 0.74 ? 'SUBMITTED'
      : r < 0.80 ? 'INFO_REQUESTED'
      : r < 0.85 ? 'AUTO_CHECKING'
      : r < 0.89 ? 'REJECTED'
      : r < 0.93 ? 'DOCS_PENDING'
      : r < 0.96 ? 'ESCALATED'
      : r < 0.98 ? 'SUSPENDED'
      : 'DRAFT'
    stateCounts[legalStatus] = (stateCounts[legalStatus] ?? 0) + 1

    const createdAt = new Date(Date.now() - rng.int(0, 75) * 86400000 - rng.int(0, 86400000))

    const property = await db.property.create({
      data: {
        code: `BDS-${String(100000 + i)}`,
        nationalCode: legalStatus === 'VERIFIED' && rng.chance(0.75) ? `VN-HN-${String(400000 + i)}` : null,
        propertyType: ptype.code, areaSqm: area,
        bedrooms: beds, bathrooms: baths, floors,
        direction: rng.chance(0.85) ? rng.pick(DIRECTIONS).code : null,
        balconyDir: ptype.code === 'CAN_HO' && rng.chance(0.6) ? rng.pick(DIRECTIONS).code : null,
        frontageM: ['NHA_PHO', 'NHA_RIENG', 'BIET_THU', 'SHOPHOUSE', 'DAT'].includes(ptype.code) ? rng.float(3.5, 12, 1) : null,
        roadWidthM: ['NHA_PHO', 'NHA_RIENG', 'BIET_THU', 'SHOPHOUSE'].includes(ptype.code) ? rng.float(3, 20, 1) : null,
        furnishing: ptype.hasRooms ? rng.pick(FURNISHING).code : null,
        legalDocType: legalDoc,
        addressLine: `Số ${rng.int(1, 250)}${rng.chance(0.3) ? `/${rng.int(1, 40)}` : ''} ${street}`,
        wardId: ward.id, wardName: ward.name, provinceName: 'Hà Nội',
        lat, lng, hideExactLocation: rng.chance(0.15),
        legalStatus, verifiedAt: legalStatus === 'VERIFIED' ? new Date(createdAt.getTime() + 2 * 86400000) : null,
        ownerId: owner.id, projectId: proj?.id ?? null,
        createdAt, updatedAt: createdAt,
      },
    })

    const mediaCount = rng.int(4, 9)
    for (let m = 0; m < mediaCount; m++) {
      await db.mediaAsset.create({
        data: {
          propertyId: property.id, url: img(`${property.code}-${m}`, 1200, 800),
          kind: 'IMAGE', isCover: m === 0, sortOrder: m,
          caption: m === 0 ? 'Ảnh mặt ngoài' : rng.pick(['Phòng khách', 'Phòng ngủ', 'Nhà bếp', 'Phòng vệ sinh', 'Ban công', 'Hành lang', 'Toàn cảnh']),
        },
      })
    }
    const hasVideo = rng.chance(0.18)
    if (hasVideo) {
      await db.mediaAsset.create({
        data: { propertyId: property.id, url: img(`${property.code}-extra`, 1200, 800), kind: 'IMAGE', sortOrder: 99, caption: 'Ảnh tổng quan' },
      })
    }

    if (!['DRAFT', 'DOCS_PENDING'].includes(legalStatus)) {
      const docTypes = ['SO_DO', 'CCCD', ...(rng.chance(0.3) ? ['DONG_SO_HUU'] : []), ...(rng.chance(0.15) ? ['GIAY_UY_QUYEN'] : [])]
      for (const dt of docTypes) {
        await db.legalDocument.create({
          data: {
            propertyId: property.id, docType: dt,
            fileUrl: img(`doc-${property.code}-${dt}`, 900, 1200),
            fileName: `${dt.toLowerCase()}-${property.code}.jpg`,
            ocrConfidence: rng.float(0.72, 0.99, 2),
            ocrData: JSON.stringify(
              dt === 'SO_DO'
                ? { so_so: `CS ${rng.int(100000, 999999)}`, so_thua: String(rng.int(1, 400)), so_to_ban_do: String(rng.int(1, 60)), dien_tich: area.toFixed(1), chu_so_huu: owner.fullName, muc_dich: 'Đất ở tại đô thị', thoi_han: 'Lâu dài' }
                : { so_cccd: `0010${rng.int(10000000, 99999999)}`, ho_ten: owner.fullName, ngay_sinh: `${rng.int(1, 28)}/${rng.int(1, 12)}/19${rng.int(60, 99)}` }
            ),
          },
        })
      }

      const riskFlags: string[] = []
      if (rng.chance(0.18)) riskFlags.push('PRICE_ANOMALY')
      if (rng.chance(0.12)) riskFlags.push('NAME_MISMATCH')
      if (rng.chance(0.10)) riskFlags.push('DUPLICATE_SUSPECT')
      if (rng.chance(0.08)) riskFlags.push('IMAGE_REUSED')
      if (!property.nationalCode && rng.chance(0.4)) riskFlags.push('NATIONAL_NOT_FOUND')

      const priority = riskFlags.length >= 3 ? 1 : riskFlags.length >= 1 ? 2 : 3
      const submittedAt = new Date(createdAt.getTime() + 3600000)
      const legalCase = await db.legalCase.create({
        data: {
          propertyId: property.id, status: legalStatus,
          riskFlags: riskFlags.join(','), priority,
          assignedToId: ['MANUAL_REVIEW', 'INFO_REQUESTED', 'ESCALATED'].includes(legalStatus) ? verifierId : null,
          slaDueAt: new Date(submittedAt.getTime() + (priority === 1 ? 24 : priority === 2 ? 8 : 4) * 3600000),
          submittedAt,
          decidedAt: ['VERIFIED', 'REJECTED'].includes(legalStatus) ? new Date(submittedAt.getTime() + rng.int(2, 40) * 3600000) : null,
          autoCheckResult: JSON.stringify({
            docs_complete: true,
            owner_name_match: !riskFlags.includes('NAME_MISMATCH'),
            area_match: true,
            duplicate_check: riskFlags.includes('DUPLICATE_SUSPECT') ? 'SUSPECT' : 'CLEAN',
            price_check: riskFlags.includes('PRICE_ANOMALY') ? 'ANOMALY' : 'NORMAL',
          }),
          nationalLookup: JSON.stringify(
            property.nationalCode
              ? { status: 'FOUND', code: property.nationalCode, owner: owner.fullName, area: area.toFixed(1), mortgage: rng.chance(0.08) ? 'YES' : 'NO', dispute: 'NO', planning: rng.chance(0.05) ? 'AFFECTED' : 'CLEAR', _source: 'MOCK_PROVIDER' }
              : { status: 'NOT_FOUND', _note: 'Chưa có mã định danh trong hệ thống quốc gia', _source: 'MOCK_PROVIDER' }
          ),
        },
      })

      await audit({ actorId: owner.id, actorRole: 'OWNER', action: 'PROPERTY_SUBMITTED', resourceType: 'Property', resourceId: property.id, occurredAt: submittedAt })

      if (['VERIFIED', 'REJECTED', 'INFO_REQUESTED', 'ESCALATED', 'SUSPENDED'].includes(legalStatus)) {
        await db.legalReview.create({
          data: { legalCaseId: legalCase.id, reviewerId: verifierId, action: 'CLAIM', prevStatus: 'SUBMITTED', newStatus: 'MANUAL_REVIEW', createdAt: new Date(submittedAt.getTime() + 1800000) },
        })
        if (legalStatus === 'VERIFIED') {
          await db.legalReview.create({
            data: { legalCaseId: legalCase.id, reviewerId: verifierId, action: 'APPROVE', note: 'Giấy tờ đầy đủ, tên chủ sở hữu khớp CCCD, đối chiếu dữ liệu quốc gia không có vấn đề.', prevStatus: 'MANUAL_REVIEW', newStatus: 'VERIFIED', createdAt: legalCase.decidedAt! },
          })
          await audit({ actorId: verifierId, actorRole: 'VERIFIER', action: 'LEGAL_APPROVED', resourceType: 'Property', resourceId: property.id, reason: 'Hồ sơ đạt yêu cầu', afterJson: JSON.stringify({ legalStatus: 'VERIFIED' }), occurredAt: legalCase.decidedAt! })
        } else if (legalStatus === 'REJECTED') {
          const reason = rng.pick([
            { code: 'DOC_INVALID', note: 'Ảnh sổ đỏ mờ, không đọc được số thửa. Đã yêu cầu bổ sung 2 lần không phản hồi.' },
            { code: 'OWNER_MISMATCH', note: 'Tên trên giấy chứng nhận không khớp với CCCD đã xác thực.' },
            { code: 'DUPLICATE', note: 'Tài sản đã tồn tại trên hệ thống với chủ sở hữu khác.' },
          ])
          await db.legalReview.create({
            data: { legalCaseId: legalCase.id, reviewerId: verifierId, action: 'REJECT', reasonCode: reason.code, note: reason.note, prevStatus: 'MANUAL_REVIEW', newStatus: 'REJECTED', createdAt: legalCase.decidedAt! },
          })
          await audit({ actorId: verifierId, actorRole: 'VERIFIER', action: 'LEGAL_REJECTED', resourceType: 'Property', resourceId: property.id, reason: reason.note, occurredAt: legalCase.decidedAt! })
        } else if (legalStatus === 'INFO_REQUESTED') {
          await db.legalReview.create({
            data: { legalCaseId: legalCase.id, reviewerId: verifierId, action: 'REQUEST_INFO', reasonCode: 'DOC_MISSING', note: rng.pick(['Thiếu văn bản đồng ý của đồng sở hữu.', 'Ảnh mặt sau sổ đỏ bị thiếu.', 'Cần bổ sung giấy xác nhận tình trạng hôn nhân.']), prevStatus: 'MANUAL_REVIEW', newStatus: 'INFO_REQUESTED', createdAt: new Date(submittedAt.getTime() + 7200000) },
          })
        } else if (legalStatus === 'ESCALATED') {
          await db.legalReview.create({
            data: { legalCaseId: legalCase.id, reviewerId: verifierId, action: 'ESCALATE', note: `Tài sản giá trị cao (${(price / 1e9).toFixed(1)} tỷ), cần cấp trên phê duyệt.`, prevStatus: 'MANUAL_REVIEW', newStatus: 'ESCALATED', createdAt: new Date(submittedAt.getTime() + 10800000) },
          })
        }
      }
    }

    const title = `${tx === 'RENT' ? 'Cho thuê' : 'Bán'} ${ptype.label.toLowerCase()} ${Math.round(area)} m² tại ${ward.name}`
    const descAi = `${title}. Đường ${street}. Thông tin chi tiết liên hệ người đăng.`
    const edited = rng.chance(0.3)
    const description = edited ? `${descAi}\n\nLiên hệ để xem nhà trong tuần. Ưu tiên khách thiện chí.` : descAi

    const listingStatus =
      legalStatus === 'VERIFIED' ? (rng.chance(0.06) ? rng.pick(['RESERVED', 'SOLD', 'EXPIRED', 'HIDDEN']) : 'PUBLISHED')
      : legalStatus === 'DRAFT' ? 'DRAFT'
      : legalStatus === 'REJECTED' ? 'DRAFT'
      : legalStatus === 'DOCS_PENDING' ? 'WAITING_PROPERTY'
      : 'PUBLISHED'

    const publishedAt = listingStatus === 'PUBLISHED' || ['RESERVED', 'SOLD', 'EXPIRED', 'HIDDEN'].includes(listingStatus)
      ? new Date(createdAt.getTime() + 3 * 86400000) : null

    const contactIsAgent = rng.chance(0.55)
    const contact = contactIsAgent ? rng.pick(agents) : owner

    const listing = await db.listing.create({
      data: {
        slug: `${slugify(title)}-pr${100000 + i}`,
        code: `TIN-${String(100000 + i)}`,
        propertyId: property.id, transactionType: tx,
        title, description, descriptionDraft: descAi,
        descriptionConfirmedAt: new Date(createdAt.getTime() + 1800000),
        priceVnd: price, priceUnit: isRent ? 'PER_MONTH' : 'TOTAL',
        negotiable: rng.chance(0.4),
        status: listingStatus, publishedAt,
        expiresAt: publishedAt
          ? (listingStatus === 'EXPIRED'
              ? new Date(publishedAt.getTime() + 60 * 86400000)
              : new Date(Date.now() + rng.int(14, 90) * 86400000))
          : null,
        createdById: contact.id,
        contactName: contact.fullName, contactPhone: contact.phone ?? '',
        hidePhone: true,
        viewCount: publishedAt ? rng.int(12, 2400) : 0,
        saveCount: publishedAt ? rng.int(0, 85) : 0,
        contactCount: publishedAt ? rng.int(0, 45) : 0,
        reportCount: rng.chance(0.06) ? rng.int(1, 5) : 0,
        createdAt, updatedAt: createdAt,
      },
    })

    await db.listingPriceHistory.create({ data: { listingId: listing.id, priceVnd: price, changedAt: createdAt, note: 'Giá đăng ban đầu' } })
    if (rng.chance(0.22)) {
      const buoc = isRent ? 5e5 : 1e7
      const newPrice = Math.max(buoc, Math.round(price * rng.float(0.88, 0.97, 3) / buoc) * buoc)
      await db.listingPriceHistory.create({ data: { listingId: listing.id, priceVnd: newPrice, changedAt: new Date(createdAt.getTime() + rng.int(10, 40) * 86400000), note: 'Chủ nhà giảm giá' } })
      await db.listing.update({ where: { id: listing.id }, data: { priceVnd: newPrice } })
    }

    if (listing.reportCount > 0) {
      for (let k = 0; k < listing.reportCount; k++) {
        await db.listingReport.create({
          data: {
            listingId: listing.id,
            reasonCode: rng.pick(['FAKE', 'WRONG_PRICE', 'ALREADY_SOLD', 'DUPLICATE', 'SCAM', 'OTHER']),
            note: rng.pick(['Gọi số này không ai bắt máy.', 'Giá thực tế cao hơn tin đăng nhiều.', 'Nhà này đã bán tháng trước.', 'Ảnh lấy từ tin khác.']),
            status: rng.pick(['OPEN', 'OPEN', 'RESOLVED_OK']),
          },
        })
      }
    }
    created++
  }

  console.log(`  ✓ ${created} tài sản + tin đăng`)
  console.log(`    Trạng thái pháp lý: ${Object.entries(stateCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}=${v}`).join(' · ')}`)
}

const ARTICLES = [
  { cat: 'WIKI', title: 'Thủ tục sang tên sổ đỏ năm 2026: hồ sơ, thời gian, chi phí', excerpt: 'Hướng dẫn từng bước từ công chứng hợp đồng đến nhận sổ mới, kèm danh sách giấy tờ và mức phí phải nộp.' },
  { cat: 'WIKI', title: 'Cách kiểm tra sổ đỏ thật hay giả: 7 dấu hiệu cần xem', excerpt: 'Phôi, số hiệu, con dấu, thông tin thửa đất — những điểm người mua có thể tự kiểm tra trước khi đặt cọc.' },
  { cat: 'WIKI', title: 'Đặt cọc mua nhà: mức bao nhiêu là an toàn và đúng luật', excerpt: 'Với bất động sản hình thành trong tương lai, tiền cọc không được vượt 5% giá bán. Điều cần biết trước khi ký.' },
  { cat: 'WIKI', title: 'Thuế và lệ phí khi mua bán nhà đất: ai trả, trả bao nhiêu', excerpt: 'Thuế thu nhập cá nhân 2%, lệ phí trước bạ 0,5%, phí công chứng và các khoản dễ bị bỏ sót.' },
  { cat: 'WIKI', title: 'Mua nhà lần đầu: 12 việc cần làm theo đúng thứ tự', excerpt: 'Từ xác định ngân sách thật, kiểm tra khả năng vay, đến nhận nhà và sang tên.' },
  { cat: 'WIKI', title: 'Kiểm tra quy hoạch thửa đất trước khi mua: làm ở đâu, mất bao lâu', excerpt: 'Hướng dẫn tra cứu thông tin quy hoạch và những trường hợp cần đặc biệt cẩn trọng.' },
  { cat: 'WIKI', title: 'Hợp đồng đặt cọc: 9 điều khoản người mua hay bỏ qua', excerpt: 'Thời hạn, điều kiện mất cọc, đền cọc, và cách ghi rõ trách nhiệm hai bên.' },
  { cat: 'PHAN_TICH', title: 'Mặt bằng giá căn hộ Hà Nội quý III/2026', excerpt: 'Phân tích dựa trên dữ liệu tin đăng và giao dịch thật trên nền tảng, chi tiết theo từng quận.' },
  { cat: 'PHAN_TICH', title: 'Tác động của tuyến metro số 3 tới giá nhà dọc hành lang', excerpt: 'So sánh mặt bằng giá trước và sau khi tuyến vận hành, theo bán kính từ nhà ga.' },
  { cat: 'PHAN_TICH', title: 'Thời gian bán trung bình một căn hộ ở Hà Nội là bao lâu', excerpt: 'Số liệu từ nền tảng: thời gian từ lúc đăng tin đến khi chốt giao dịch, chia theo khoảng giá.' },
  { cat: 'TIN_TUC', title: 'Nguồn cung căn hộ mới tại Hà Nội tăng trong quý', excerpt: 'Tổng hợp các dự án mở bán và tình hình hấp thụ của thị trường.' },
  { cat: 'TIN_TUC', title: 'Lãi suất cho vay mua nhà của các ngân hàng tháng này', excerpt: 'Bảng so sánh lãi suất ưu đãi, thời gian ưu đãi và lãi suất sau ưu đãi.' },
  { cat: 'TIN_TUC', title: 'Sàn giao dịch bất động sản phải kiểm tra pháp lý tài sản trước khi đăng', excerpt: 'Điểm mới trong hoạt động của sàn và ý nghĩa với người mua nhà.' },
]

async function seedArticles() {
  for (const a of ARTICLES) {
    await db.article.create({
      data: {
        slug: slugify(a.title), title: a.title, excerpt: a.excerpt, category: a.cat,
        coverUrl: img(`article-${slugify(a.title)}`, 1000, 600),
        body: [
          a.excerpt,
          'Bài viết này tổng hợp từ quy định hiện hành và kinh nghiệm xử lý hồ sơ thực tế của bộ phận thẩm định pháp lý trên nền tảng.',
          '## Những điểm cần nắm\n\nNội dung chi tiết đang được bộ phận nội dung hoàn thiện. Bản demo hiển thị cấu trúc trang và cách nội dung phục vụ tìm kiếm tự nhiên.',
          '## Lưu ý\n\nThông tin trong bài mang tính tham khảo. Với từng giao dịch cụ thể, vui lòng liên hệ bộ phận pháp lý của sàn để được kiểm tra hồ sơ.',
        ].join('\n\n'),
        publishedAt: new Date(Date.now() - rng.int(1, 90) * 86400000),
      },
    })
  }
  console.log(`  ✓ ${ARTICLES.length} bài viết`)
}

async function seedBanners(projects: { id: string; name: string; slug: string; wardName: string; priceFromVnd: number | null; handoverYear: number | null }[]) {
  const picks = [
    { p: projects.find((x) => x.name.includes('Đông Thành Green City')) ?? projects[0],
      advertiser: 'Đông Thành Group', sub: 'Đại đô thị phía Tây Hà Nội · bàn giao 2027',
      cta: 'Xem giỏ hàng', from: '#0a2540', to: '#1266cc' },
    { p: projects.find((x) => x.name.includes('Masteri')) ?? projects[1],
      advertiser: 'Phương Nam Homes', sub: 'Căn hộ cao tầng, bàn giao nội thất cơ bản',
      cta: 'Nhận bảng giá', from: '#12233d', to: '#0f7b8f' },
    { p: projects.find((x) => x.name.includes('The Terra')) ?? projects[2],
      advertiser: 'Bình Minh Invest', sub: 'Khu đô thị phía Tây · đang mở bán',
      cta: 'Đặt lịch tham quan', from: '#1a1430', to: '#6d3fb8' },
  ]

  for (let i = 0; i < picks.length; i++) {
    const k = picks[i]
    if (!k.p) continue
    await db.banner.create({
      data: {
        placement: 'HERO',
        advertiser: k.advertiser,
        title: k.p.name,
        subtitle: k.sub,
        imageUrl: img(`banner-${k.p.slug}`, 1920, 700),
        ctaLabel: k.cta,
        ctaHref: `/du-an/${k.p.slug}`,
        overlayFrom: k.from,
        overlayTo: k.to,
        projectId: k.p.id,
        sortOrder: i,
        active: true,
        impressions: rng.int(4000, 42000),
        clicks: rng.int(80, 900),
      },
    })
  }
  console.log(`  ✓ ${picks.filter((k) => k.p).length} banner hero`)
}

async function seedSavedItems(users: Record<string, { id: string }>) {
  const buyer = users['user2'].id
  const owner = users['user1'].id

  const day = 86400000
  const picked = new Set<string>()
  const rows: { userId: string; listingId: string; createdAt: Date }[] = []
  const notFuture = (d: Date) => new Date(Math.min(d.getTime(), Date.now() - day))
  const take = (userId: string, listingId: string, createdAt: Date) => {
    if (picked.has(userId + listingId)) return
    picked.add(userId + listingId)
    rows.push({ userId, listingId, createdAt: notFuture(createdAt) })
  }

  const shown = new Set(
    (await db.listing.findMany({ where: { status: 'PUBLISHED' }, select: { id: true } })).map((l) => l.id)
  )
  const marks = await db.listingPriceHistory.findMany({
    orderBy: [{ listingId: 'asc' }, { changedAt: 'asc' }],
    select: { listingId: true, changedAt: true },
  })
  const markedBy = new Map<string, Date[]>()
  for (const m of marks) {
    const arr = markedBy.get(m.listingId) ?? []
    arr.push(m.changedAt)
    markedBy.set(m.listingId, arr)
  }
  const repriced = [...markedBy.entries()].filter(([id, ds]) => ds.length > 1 && shown.has(id)).slice(0, 4)
  for (const [listingId, ds] of repriced) {
    take(buyer, listingId, new Date(ds[1].getTime() - 2 * day))
  }

  const verified = await db.listing.findMany({
    where: { status: 'PUBLISHED', property: { verifiedAt: { not: null } } },
    select: { id: true, property: { select: { verifiedAt: true } } },
    take: 3,
  })
  for (const v of verified) {
    take(buyer, v.id, new Date(v.property.verifiedAt!.getTime() - 5 * day))
  }

  const gone = await db.listing.findMany({
    where: { status: { in: ['SOLD', 'EXPIRED', 'HIDDEN', 'RESERVED'] } },
    select: { id: true, createdAt: true },
    take: 2,
  })
  for (const g of gone) take(buyer, g.id, new Date(g.createdAt.getTime() + day))

  const quietSince = new Date(Date.now() - 8 * day)
  const plain = await db.listing.findMany({
    where: {
      status: 'PUBLISHED',
      OR: [{ property: { verifiedAt: null } }, { property: { verifiedAt: { lt: quietSince } } }],
    },
    orderBy: { publishedAt: 'desc' },
    select: { id: true }, take: 12,
  })
  for (const l of plain.slice(0, 4)) take(buyer, l.id, new Date(Date.now() - 2 * day))
  for (const l of plain.slice(4, 7)) take(owner, l.id, new Date(Date.now() - 6 * day))

  for (const r of rows) {
    await db.savedItem.create({ data: r })
    await db.listing.update({ where: { id: r.listingId }, data: { saveCount: { increment: 1 } } })
  }
  console.log(`  ✓ ${rows.filter((r) => r.userId === buyer).length} tin đã lưu cho người mua demo`)
}

async function seedNotifications(ownerId: string) {
  const gio = (h: number) => new Date(Date.now() - h * 3600_000)
  const ds: { kind: string; title: string; body: string; link: string; gio: number; doc?: boolean }[] = [
    { kind: 'LIEN_HE', gio: 2,
      title: 'Có người xem số điện thoại của bạn',
      body: 'Trần Thị Lan (0911000002) vừa xem liên hệ của một tin đăng.',
      link: '/tai-khoan/tin-dang' },
    { kind: 'TIN_DANG', gio: 6,
      title: 'Tin của bạn đã lên sàn',
      body: 'Tin TIN-100412 đã được duyệt và đang hiển thị công khai.',
      link: '/tai-khoan/tin-dang' },
    { kind: 'PHAP_LY', gio: 20,
      title: 'Cần bổ sung giấy tờ',
      body: 'Ảnh sổ bị mờ phần số thửa — chụp lại giúp sàn đối chiếu với dữ liệu đất đai.',
      link: '/tai-khoan/tai-san' },
    { kind: 'TIN_DANG', gio: 27, doc: true,
      title: 'Tin cần sửa trước khi lên sàn',
      body: 'Tin TIN-100398 chưa được duyệt. Lý do: mô tả nhắc tới môi giới khác, vi phạm quy định đăng tin.',
      link: '/tai-khoan/tin-dang' },
    { kind: 'PHAP_LY', gio: 50, doc: true,
      title: 'Tài sản của bạn đã được xác thực',
      body: 'Giấy tờ khớp với dữ liệu đất đai và chủ sở hữu — tin đã gắn nhãn "Đã xác thực".',
      link: '/tai-khoan/tai-san' },
    { kind: 'TAI_KHOAN', gio: 74, doc: true,
      title: 'Đăng nhập từ thiết bị mới',
      body: 'Có phiên đăng nhập mới từ trình duyệt Chrome. Không phải bạn thì đổi mật khẩu ngay.',
      link: '/tai-khoan/rieng-tu' },
  ]
  for (const n of ds) {
    await db.notification.create({
      data: {
        userId: ownerId, kind: n.kind, title: n.title, body: n.body, link: n.link,
        createdAt: gio(n.gio),
        readAt: n.doc ? gio(n.gio - 1) : null,
      },
    })
  }
  console.log(`  \u2713 ${ds.length} th\u00f4ng b\u00e1o m\u1eabu (${ds.filter(x => !x.doc).length} ch\u01b0a \u0111\u1ecdc)`)
}

async function main() {
  console.log('\n🌱 Nạp dữ liệu mẫu...\n')
  console.log('· Dọn dữ liệu cũ')
  await wipe()
  console.log('· Đơn vị hành chính')
  await seedLocations()
  console.log('· Điểm tiện ích')
  await seedPois()
  console.log('· Tổ chức & tài khoản')
  const { users, agents, owners, orgs } = await seedOrgsAndUsers()
  console.log('· Dự án & giỏ hàng')
  const projects = await seedProjects(orgs as never)
  console.log('· Tài sản, hồ sơ pháp lý & tin đăng')
  await seedProperties(owners, agents, projects, users['mod1'].id, users['admin'].id)
  console.log('· Bài viết')
  await seedArticles()
  console.log('· Banner quảng cáo')
  await seedBanners(projects)
  console.log('· Tin đã lưu')
  await seedSavedItems(users)
  console.log('· Thông báo')
  await seedNotifications(users['user1'].id)

  const counts = {
    'Tin đang hiển thị': await db.listing.count({ where: { status: 'PUBLISHED' } }),
    'Tài sản đã xác thực': await db.property.count({ where: { legalStatus: 'VERIFIED' } }),
    'Hồ sơ chờ thẩm định': await db.legalCase.count({ where: { status: { in: ['SUBMITTED', 'AUTO_CHECKING', 'MANUAL_REVIEW', 'ESCALATED'] } } }),
    'Bản ghi audit': await db.auditLog.count(),
  }
  console.log('\n✅ Xong\n')
  for (const [k, v] of Object.entries(counts)) console.log(`   ${k}: ${v}`)
  console.log('\n   Người dùng:  user1/user1 … user5/user5  (đăng nhập bằng tài khoản + mật khẩu)')
  console.log('   Nội bộ sàn:  admin/admin123 · mod1/mod123 · mod2/mod123\n')
}

main()
  .catch((e) => { console.error('\n❌ Lỗi seed:\n', e); process.exit(1) })
  .finally(() => db.$disconnect())
