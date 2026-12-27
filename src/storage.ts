import type { SmokeStyleId } from './stamps'
import { smokeStyles } from './stamps'
import { remaining } from './expeditions'
import type { Subject } from './world'
import type { AircraftId } from './plane'
import {
  allMailMissions,
  allStamps,
  allSubjectIds,
  chapter1Progress,
  chapter2Progress,
  chapters,
  isMonoplaneLiveryUnlocked,
  isSeaplaneLiveryUnlocked,
  monoplaneLiveries,
  seaplaneLiveries,
  type ChapterId,
} from './chapter'

export type RecordCard = {
  src: string
  date: string
  stars?: 1 | 2 | 3
  score?: number
  tags?: string[]
}

export type Postcard = {
  id: string
  src: string
  date: string
  place: string
  mood: string
}

export type FlightView = 'third' | 'cockpit' | 'wing'

export type PassportBackup = {
  version: 2
  exportedAt: string
  chapter?: ChapterId
  aircraft?: AircraftId
  paint: string
  monoPaint?: string
  seaplanePaint?: string
  smokeStyle: SmokeStyleId
  stamps: Record<string, string>
  deliveries: Record<string, string>
  photos: Record<string, RecordCard>
  postcards: Postcard[]
}

function readPostcards(value: unknown): Postcard[] {
  if (!Array.isArray(value)) return []
  const cards: Postcard[] = []
  for (const c of value) {
    if (typeof c?.id !== 'string' || typeof c.place !== 'string' ||
        typeof c.src !== 'string' || !c.src.startsWith('data:image/jpeg;base64,')) continue
    cards.push({
      id: c.id, src: c.src, place: c.place,
      date: typeof c.date === 'string' ? c.date : '日期未知',
      mood: typeof c.mood === 'string' ? c.mood : '旅途随拍',
    })
  }
  return cards
}

export const postcardLimit = 16
const POSTCARD_KEY = 'skyward.v1.postcards'
const STAMP_KEY = 'skyward.v1.stamps'
const SMOKE_KEY = 'skyward.v1.smokeStyle'
const PAINT_KEY = 'skyward.v1.paint'
const MONO_PAINT_KEY = 'skyward.v1.monoPaint'
const SEAPLANE_PAINT_KEY = 'skyward.v1.seaplanePaint'
const AIRCRAFT_KEY = 'skyward.v1.aircraft'
const MAIL_KEY = 'skyward.v1.mail'
const VIEW_KEY = 'skyward.v1.view'
const CHAPTER_KEY = 'skyward.v1.chapter'
const storageKey = (id: string) => 'skyward.v1.' + id

function currentMonoPaint(name: string | null) {
  return name === '绯樱粉白' ? '赤陶青釉' : name
}

export class SkywardStore {
  photos = new Map<string, RecordCard>()
  postcards: Postcard[] = []
  stamps = new Map<string, string>()
  deliveries = new Map<string, string>()
  smokeStyle: SmokeStyleId = 'classic'
  aircraft: AircraftId = 'biplane'
  paint = '晨曦红'
  monoPaint = '琥珀原色'
  seaplanePaint = '象牙绯红'
  flightView: FlightView = 'third'
  chapter: ChapterId = 'ch1'

  load(items?: readonly Subject[], validMailIds?: readonly string[]) {
    const subjectIds = new Set([...allSubjectIds, ...(items?.map((s) => s.id) ?? [])])
    const mailIds = new Set([...allMailMissions.map((m) => m.id), ...(validMailIds ?? [])])

    this.photos.clear()
    for (const id of subjectIds) {
      try {
        const card = JSON.parse(localStorage.getItem(storageKey(id)) || 'null')
        if (card?.src?.startsWith('data:image/jpeg;base64,') && typeof card.date === 'string') {
          const stars = card.stars === 3 || card.stars === 2 || card.stars === 1 ? card.stars : 1
          this.photos.set(id, {
            src: card.src,
            date: card.date,
            stars,
            score: typeof card.score === 'number' ? card.score : undefined,
            tags: Array.isArray(card.tags)
              ? card.tags.filter((x: unknown): x is string => typeof x === 'string')
              : [],
          })
        }
      } catch {
        /* storage unavailable or corrupted entry */
      }
    }

    this.postcards = []
    try {
      const saved = JSON.parse(localStorage.getItem(POSTCARD_KEY) || '[]')
      this.postcards = readPostcards(saved).slice(0, postcardLimit)
    } catch {
      /* storage unavailable */
    }

    this.stamps.clear()
    try {
      const saved = JSON.parse(localStorage.getItem(STAMP_KEY) || '{}')
      if (saved && typeof saved === 'object') {
        for (const s of allStamps) {
          if (typeof saved[s.id] === 'string') this.stamps.set(s.id, saved[s.id])
        }
      }
    } catch {
      /* storage unavailable */
    }

    this.deliveries.clear()
    try {
      const saved = JSON.parse(localStorage.getItem(MAIL_KEY) || '{}')
      if (saved && typeof saved === 'object') {
        for (const id of mailIds) {
          if (typeof saved[id] === 'string') this.deliveries.set(id, saved[id])
        }
      }
    } catch {
      /* storage unavailable */
    }

    this.smokeStyle = 'classic'
    try {
      const saved = localStorage.getItem(SMOKE_KEY)
      const found = smokeStyles.find((s) => s.id === saved && this.stamps.size >= s.needStamps)
      if (found) this.smokeStyle = found.id
    } catch {
      /* storage unavailable */
    }

    this.paint = '晨曦红'
    try {
      const saved = localStorage.getItem(PAINT_KEY)
      const route = chapters.ch1.routes.find((r) => r.paint === saved && !remaining(r, this.photos).length)
      if (route) this.paint = route.paint
    } catch {
      /* storage unavailable */
    }

    this.monoPaint = '琥珀原色'
    try {
      const savedMono = currentMonoPaint(localStorage.getItem(MONO_PAINT_KEY))
      const liv = monoplaneLiveries.find(
        (l) => l.name === savedMono && isMonoplaneLiveryUnlocked(l, this.photos, this.stamps, this.deliveries),
      )
      if (liv) this.monoPaint = liv.name
    } catch {
      /* storage unavailable */
    }

    this.seaplanePaint = '象牙绯红'
    try {
      const savedSea = localStorage.getItem(SEAPLANE_PAINT_KEY)
      const liv = seaplaneLiveries.find(
        (l) => l.name === savedSea && isSeaplaneLiveryUnlocked(l, this.photos, this.stamps, this.deliveries),
      )
      if (liv) this.seaplanePaint = liv.name
    } catch {
      /* storage unavailable */
    }

    this.aircraft = 'biplane'
    try {
      const savedCraft = localStorage.getItem(AIRCRAFT_KEY)
      if (savedCraft === 'monoplane' && this.isMonoplaneUnlocked()) {
        this.aircraft = 'monoplane'
      } else if (savedCraft === 'seaplane' && this.isSeaplaneUnlocked()) {
        this.aircraft = 'seaplane'
      }
    } catch {
      /* storage unavailable */
    }

    try {
      const savedView = localStorage.getItem(VIEW_KEY)
      if (savedView === 'third' || savedView === 'cockpit' || savedView === 'wing') {
        this.flightView = savedView
      }
    } catch {
      /* storage unavailable */
    }

    try {
      const savedCh = localStorage.getItem(CHAPTER_KEY)
      if (savedCh === 'ch1' || savedCh === 'ch2' || savedCh === 'ch3') this.chapter = savedCh
    } catch {
      /* storage unavailable */
    }
  }

  savePhoto(id: string, card: RecordCard) {
    this.photos.set(id, card)
    try {
      localStorage.setItem(storageKey(id), JSON.stringify(card))
      return true
    } catch {
      return false
    }
  }

  addPostcard(card: Postcard) {
    this.postcards = [card, ...this.postcards].slice(0, postcardLimit)
    return this.persistPostcards()
  }

  removePostcard(id: string) {
    this.postcards = this.postcards.filter((x) => x.id !== id)
    return this.persistPostcards()
  }

  private persistPostcards() {
    try {
      localStorage.setItem(POSTCARD_KEY, JSON.stringify(this.postcards))
      return true
    } catch {
      return false
    }
  }

  private persistDates(key: string, dates: Map<string, string>) {
    try {
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(dates)))
      return true
    } catch {
      return false
    }
  }

  saveStamp(id: string, date: string) {
    this.stamps.set(id, date)
    return this.persistDates(STAMP_KEY, this.stamps)
  }

  saveDelivery(id: string, date: string) {
    this.deliveries.set(id, date)
    return this.persistDates(MAIL_KEY, this.deliveries)
  }

  saveSmokeStyle(id: SmokeStyleId) {
    this.smokeStyle = id
    try {
      localStorage.setItem(SMOKE_KEY, id)
      return true
    } catch {
      return false
    }
  }

  isMonoplaneUnlocked() {
    return chapter1Progress(this.photos, this.stamps, this.deliveries).unlocked
  }

  isSeaplaneUnlocked() {
    return chapter2Progress(this.photos, this.stamps, this.deliveries).unlocked
  }

  saveAircraft(id: AircraftId) {
    if (id === 'monoplane' && !this.isMonoplaneUnlocked()) return false
    if (id === 'seaplane' && !this.isSeaplaneUnlocked()) return false
    this.aircraft = id
    try {
      localStorage.setItem(AIRCRAFT_KEY, id)
      return true
    } catch {
      return false
    }
  }

  savePaint(name: string) {
    this.paint = name
    try {
      localStorage.setItem(PAINT_KEY, name)
      return true
    } catch {
      return false
    }
  }

  saveMonoPaint(name: string) {
    this.monoPaint = name
    try {
      localStorage.setItem(MONO_PAINT_KEY, name)
      return true
    } catch {
      return false
    }
  }

  saveSeaplanePaint(name: string) {
    this.seaplanePaint = name
    try {
      localStorage.setItem(SEAPLANE_PAINT_KEY, name)
      return true
    } catch {
      return false
    }
  }

  saveFlightView(view: FlightView) {
    this.flightView = view
    try {
      localStorage.setItem(VIEW_KEY, view)
    } catch {
      /* storage unavailable */
    }
  }

  saveChapter(ch: ChapterId) {
    this.chapter = ch
    try {
      localStorage.setItem(CHAPTER_KEY, ch)
    } catch {
      /* storage unavailable */
    }
  }

  goldStarCount(ids?: readonly string[]) {
    let n = 0
    if (ids) {
      for (const id of ids) if (this.photos.get(id)?.stars === 3) n++
    } else {
      for (const c of this.photos.values()) if (c.stars === 3) n++
    }
    return n
  }

  countIn(map: ReadonlyMap<string, unknown>, ids: readonly string[]) {
    let n = 0
    for (const id of ids) if (map.has(id)) n++
    return n
  }

  exportBackup(): PassportBackup {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      chapter: this.chapter,
      aircraft: this.aircraft,
      paint: this.paint,
      monoPaint: this.monoPaint,
      seaplanePaint: this.seaplanePaint,
      smokeStyle: this.smokeStyle,
      stamps: Object.fromEntries(this.stamps),
      deliveries: Object.fromEntries(this.deliveries),
      photos: Object.fromEntries(this.photos),
      postcards: this.postcards.slice(),
    }
  }

  importBackup(raw: unknown, validSubjectIds: readonly string[], validMailIds: readonly string[]) {
    if (!raw || typeof raw !== 'object') return { ok: false as const, error: '存档格式无效' }
    const data = raw as Partial<PassportBackup>
    const hasRecords = [data.photos, data.stamps, data.deliveries].some(
      value => value && typeof value === 'object' && !Array.isArray(value),
    )
    if (!hasRecords && !Array.isArray(data.postcards)) {
      return { ok: false as const, error: '未找到护照记录，请选择云端航记导出的存档' }
    }
    let saved = true
    function track(success: boolean) {
      if (!success) saved = false
    }
    const subjectSet = new Set([...allSubjectIds, ...validSubjectIds])
    const mailSet = new Set([...allMailMissions.map((m) => m.id), ...validMailIds])
    const stampSet = new Set(allStamps.map((s) => s.id))

    let photoCount = 0
    if (data.photos && typeof data.photos === 'object') {
      for (const [id, card] of Object.entries(data.photos)) {
        if (!subjectSet.has(id)) continue
        if (!card || typeof card.src !== 'string' || !card.src.startsWith('data:image/jpeg;base64,')) continue
        const stars = card.stars === 3 || card.stars === 2 || card.stars === 1 ? card.stars : 1
        track(this.savePhoto(id, {
          src: card.src,
          date: typeof card.date === 'string' ? card.date : new Date().toLocaleDateString('zh-CN'),
          stars,
          score: typeof card.score === 'number' ? card.score : undefined,
          tags: Array.isArray(card.tags) ? card.tags.filter((x): x is string => typeof x === 'string') : [],
        }))
        photoCount++
      }
    }

    // Each collection occupies one storage key. Merge before serializing it.
    const mergeDates = (source: unknown, ids: Set<string>, target: Map<string, string>, key: string) => {
      if (!source || typeof source !== 'object') return
      let changed = false
      for (const [id, date] of Object.entries(source)) {
        if (!ids.has(id) || typeof date !== 'string') continue
        target.set(id, date)
        changed = true
      }
      if (changed) track(this.persistDates(key, target))
    }
    mergeDates(data.stamps, stampSet, this.stamps, STAMP_KEY)
    mergeDates(data.deliveries, mailSet, this.deliveries, MAIL_KEY)

    let postcardsSaved = true
    if (Array.isArray(data.postcards)) {
      const incoming = readPostcards(data.postcards)
      const merged = new Map<string, Postcard>()
      for (const c of [...incoming, ...this.postcards]) merged.set(c.id, c)
      this.postcards = Array.from(merged.values()).slice(0, postcardLimit)
      postcardsSaved = this.persistPostcards()
    }

    if (typeof data.smokeStyle === 'string') {
      const found = smokeStyles.find((s) => s.id === data.smokeStyle && this.stamps.size >= s.needStamps)
      if (found) track(this.saveSmokeStyle(found.id))
    }

    if (typeof data.paint === 'string') {
      const route = chapters.ch1.routes.find((r) => r.paint === data.paint && !remaining(r, this.photos).length)
      if (route) track(this.savePaint(route.paint))
    }

    if (typeof data.monoPaint === 'string') {
      const paint = currentMonoPaint(data.monoPaint)
      const liv = monoplaneLiveries.find(
        (l) => l.name === paint && isMonoplaneLiveryUnlocked(l, this.photos, this.stamps, this.deliveries),
      )
      if (liv) track(this.saveMonoPaint(liv.name))
    }

    if (typeof data.seaplanePaint === 'string') {
      const liv = seaplaneLiveries.find(
        (l) => l.name === data.seaplanePaint && isSeaplaneLiveryUnlocked(l, this.photos, this.stamps, this.deliveries),
      )
      if (liv) track(this.saveSeaplanePaint(liv.name))
    }

    if (data.aircraft === 'monoplane' && this.isMonoplaneUnlocked()) {
      track(this.saveAircraft('monoplane'))
    } else if (data.aircraft === 'seaplane' && this.isSeaplaneUnlocked()) {
      track(this.saveAircraft('seaplane'))
    } else if (data.aircraft === 'biplane') {
      track(this.saveAircraft('biplane'))
    }

    return {
      ok: true as const,
      saved: saved && postcardsSaved,
      postcardsSaved,
      summary: {
        photos: photoCount,
        stamps: this.stamps.size,
        deliveries: this.deliveries.size,
      },
    }
  }
}
