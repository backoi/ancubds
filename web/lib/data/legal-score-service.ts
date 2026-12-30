import { db } from '@/lib/db'
import { autoScore, type AutoFact } from './legal-score-auto'
import {
  CRITERIA, GATES, scoreLegalCase, DEFAULT_CONFIG,
  type CriterionCode, type GateCode, type ScoreResult,
} from '@/lib/domain/legal-score'

export type SavedScore = {
  gates: Partial<Record<GateCode, boolean>>
  criteria: Partial<Record<CriterionCode, boolean>>
  notes: Partial<Record<CriterionCode, string>>
}

export type ScoreView = {
  saved: SavedScore
  facts: AutoFact[]
  effective: Partial<Record<CriterionCode, boolean>>
  result: ScoreResult
}

const AUTO_CODES = new Set(CRITERIA.filter((c) => c.auto).map((c) => c.code))

export function emptyScore(): SavedScore {
  return { gates: {}, criteria: {}, notes: {} }
}

export function parseSaved(json: string | null): SavedScore {
  if (!json) return emptyScore()
  try {
    const x = JSON.parse(json) as Partial<SavedScore>
    return { gates: x.gates ?? {}, criteria: x.criteria ?? {}, notes: x.notes ?? {} }
  } catch {
    return emptyScore()
  }
}

export function buildScoreView(saved: SavedScore, facts: AutoFact[]): ScoreView {
  const effective: Partial<Record<CriterionCode, boolean>> = {}
  for (const c of CRITERIA) {
    effective[c.code] = AUTO_CODES.has(c.code)
      ? (facts.find((f) => f.code === c.code)?.passed ?? false)
      : Boolean(saved.criteria[c.code])
  }
  return { saved, facts, effective, result: scoreLegalCase(saved.gates, effective) }
}

export async function autoFactsForProperty(propertyId: string): Promise<AutoFact[]> {
  const p = await db.property.findUnique({
    where: { id: propertyId },
    select: {
      areaSqm: true, propertyType: true, wardId: true, lat: true, lng: true,
      direction: true, floors: true, frontageM: true, roadWidthM: true, nationalCode: true,
      location: { select: { lat: true, lng: true } },
      media: { select: { kind: true } },
      owner: { select: { phone: true } },
      listings: { select: { contactPhone: true }, take: 1, orderBy: { createdAt: 'desc' } },
    },
  })
  if (!p) return []
  return autoScore({
    areaSqm: p.areaSqm, propertyType: p.propertyType, wardId: p.wardId,
    wardLat: p.location?.lat ?? null, wardLng: p.location?.lng ?? null,
    lat: p.lat, lng: p.lng,
    direction: p.direction, floors: p.floors, frontageM: p.frontageM, roadWidthM: p.roadWidthM,
    nationalCode: p.nationalCode,
    media: p.media,
    contactPhone: p.listings[0]?.contactPhone ?? '',
    ownerPhone: p.owner.phone ?? '',
  })
}

export async function persistScore(caseId: string, propertyId: string, saved: SavedScore) {
  const facts = await autoFactsForProperty(propertyId)
  const view = buildScoreView(saved, facts)
  const r = view.result

  await db.legalCase.update({
    where: { id: caseId },
    data: {
      gatesOk: r.gatesOk,
      score: r.gatesOk ? r.percent : null,
      scoreJson: JSON.stringify(saved),
    },
  })
  return view
}

export async function diemDeCongBo(caseId: string): Promise<ScoreView | null> {
  const c = await db.legalCase.findUnique({
    where: { id: caseId },
    select: { propertyId: true, scoreJson: true },
  })
  if (!c?.scoreJson) return null
  const facts = await autoFactsForProperty(c.propertyId)
  return buildScoreView(parseSaved(c.scoreJson), facts)
}

export { GATES, CRITERIA, DEFAULT_CONFIG }
