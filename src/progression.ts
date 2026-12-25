import type { Vector3 } from 'three'
import type { Subject } from './world'
import type { PhenomenaLevels } from './music'

export type PhotoRating = {
  stars: 1 | 2 | 3
  score: number
  label: string
  tags: string[]
  tip: string
}

export type RatePhotoInput = {
  centerError: number // 0 (dead center) .. 0.365 (edge of lock)
  distance: number
  zoom: number
  daylight: number // 0 (night) .. 1 (noon)
  rain: number
  phenomena?: PhenomenaLevels
  orbitPhoto: boolean
  filterIdx: number
}

// Encouraging, zero-penalty photo rating:
// Any locked photo is always at least 1★; good framing reaches 2★; great composition/lighting hits 3★ 完美定格.
export function ratePhoto(input: RatePhotoInput): PhotoRating {
  const effectiveDist = input.distance / Math.sqrt(Math.max(1, input.zoom))
  // Centering score: up to 48 points
  const centerNorm = Math.max(0, 1 - input.centerError / 0.365)
  const centerScore = centerNorm * 48
  // Framing distance score: sweet spot 25..195m effective distance -> up to 36 points
  let distScore = 20
  if (effectiveDist <= 195) distScore = 36
  else if (effectiveDist <= 265) distScore = 36 - ((effectiveDist - 195) / 70) * 16
  else distScore = Math.max(10, 20 - ((effectiveDist - 265) / 80) * 10)

  // Atmosphere & creative bonus: up to 24 points
  let bonus = 0
  const tags: string[] = []
  if (input.centerError < 0.13) tags.push('居正构图')
  if (effectiveDist < 140) tags.push('近景特写')

  const ph = input.phenomena
  const hasPhenom =
    !!ph && (ph.rainbow > 0.12 || ph.meteors > 0.12 || ph.lanterns > 0.25 || ph.aurora > 0.15)
  if (hasPhenom) {
    bonus += 14
    tags.push('限定天象')
  } else if (input.daylight > 0.14 && input.daylight < 0.78) {
    bonus += 10
    tags.push('黄金光影')
  } else if (input.daylight <= 0.14) {
    bonus += 8
    tags.push('夜色星辉')
  } else if (input.rain > 0.35) {
    bonus += 7
    tags.push('烟雨意境')
  }

  if (input.orbitPhoto) {
    bonus += 6
    tags.push('环绕跟拍')
  }
  if (input.filterIdx > 0) {
    bonus += 4
    tags.push('胶片质感')
  }

  const score = Math.round(Math.min(100, centerScore + distScore + bonus))
  const stars: 1 | 2 | 3 = score >= 80 ? 3 : score >= 58 ? 2 : 1
  const label = stars === 3 ? '完美定格' : stars === 2 ? '佳作定格' : '收录定格'
  const tip =
    stars === 3
      ? '极佳构图'
      : input.centerError > 0.16
        ? '居中更佳'
        : effectiveDist > 210
          ? '靠近或变焦更佳'
          : '换个光影或角度可冲三星'

  return { stars, score, label, tags: tags.slice(0, 3), tip }
}

export type PilotPassport = {
  title: string
  level: number
  points: number
  maxPoints: number
  pct: number
  nextTitle: string | null
  nextNeed: number
}

const ranks = [
  { min: 0, title: '见习邮差' },
  { min: 14, title: '晨曦领航员' },
  { min: 34, title: '四境测绘师' },
  { min: 60, title: '云端守望者' },
  { min: 86, title: '苍穹传奇' },
]

export function pilotPassport(
  collected: number,
  totalSubjects: number,
  goldStars: number,
  stampsCount: number,
  totalStamps: number,
  deliveredMail = 0,
  totalMail = 0,
): PilotPassport {
  // Weight: collected (2 pts each) + gold 3★ (1 pt each) + flight stamps (3 pts each) + air mail (3 pts each)
  const points = collected * 2 + goldStars + stampsCount * 3 + deliveredMail * 3
  const maxPoints = totalSubjects * 3 + totalStamps * 3 + totalMail * 3
  const pct = maxPoints > 0 ? Math.min(100, Math.round((points / maxPoints) * 100)) : 0
  let level = 0
  for (let i = 0; i < ranks.length; i++) {
    if (pct >= ranks[i].min) level = i
  }
  const next = ranks[level + 1] ?? null
  return {
    title: ranks[level].title,
    level: level + 1,
    points,
    maxPoints,
    pct,
    nextTitle: next ? next.title : null,
    nextNeed: next ? Math.max(1, next.min - pct) : 0,
  }
}

export type StoredCardMeta = { stars?: number }

export function recommendNext(
  pos: Vector3,
  items: readonly Subject[],
  photos: ReadonlyMap<string, StoredCardMeta>,
): { item: Subject; dist: number; reason: 'new' | 'upgrade' } | null {
  let bestNew: { item: Subject; dist: number } | null = null
  let bestUpgrade: { item: Subject; dist: number } | null = null
  for (const item of items) {
    const dist = pos.distanceTo(item.point)
    const card = photos.get(item.id)
    if (!card) {
      if (!bestNew || dist < bestNew.dist) bestNew = { item, dist }
    } else if ((card.stars ?? 1) < 3) {
      if (!bestUpgrade || dist < bestUpgrade.dist) bestUpgrade = { item, dist }
    }
  }
  if (bestNew) return { ...bestNew, reason: 'new' }
  if (bestUpgrade) return { ...bestUpgrade, reason: 'upgrade' }
  return null
}

export function nearbyUndiscovered(
  pos: Vector3,
  yaw: number,
  items: readonly Subject[],
  photos: ReadonlyMap<string, StoredCardMeta>,
  goalId?: string,
  maxDist = 275,
): { item: Subject; dist: number; dirLabel: string } | null {
  let best: { item: Subject; dist: number } | null = null
  for (const item of items) {
    if (photos.has(item.id) || item.id === goalId) continue
    const dist = pos.distanceTo(item.point)
    if (dist <= maxDist && (!best || dist < best.dist)) {
      best = { item, dist }
    }
  }
  if (!best) return null
  const dx = best.item.point.x - pos.x
  const dz = best.item.point.z - pos.z
  const rel = Math.atan2(dx, -dz) + yaw
  const idx = ((Math.round((rel * 4) / Math.PI) % 8) + 8) % 8
  const labels = ['正前方', '右前方', '右翼', '右后方', '后方', '左后方', '左翼', '左前方']
  return { item: best.item, dist: Math.round(best.dist), dirLabel: labels[idx] }
}
