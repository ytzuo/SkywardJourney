import * as T from 'three'
import { departures, district, extent, radius } from './frontier'
import { region, routes } from './expeditions'
import { clearance, ground, surfaceHeight, valley, type Subject } from './world'
import { airMailMissions, type AirMailMission } from './mail'
import { flightStamps, type StampDef } from './stamps'
import {
  ch2Clearance,
  ch2Departures,
  ch2District,
  ch2Extent,
  ch2Ground,
  ch2Radius,
  ch2Region,
  ch2SurfaceHeight,
} from './chapter2_terrain'
import { portTower } from './chapter2_port'
import { linePath, junction, islandZ } from './chapter2_line'
import { createChapter2World } from './chapter2'
import type { PhenomenaLevels } from './music'
import type { Flocks } from './soundscape'

export type ChapterId = 'ch1' | 'ch2'

export type RouteDef = {
  name: string
  ids: string[]
  paint: string
  colors: [number, number]
}

export type WorldInstance = {
  items: Subject[]
  flocks: Flocks
  options: { period: number; forecast: number }
  terrain: T.Group
  updraft: (x: number, y: number, z: number) => number
  thermalAt: (x: number, y: number, z: number) => { strength: number; index: number }
  cloudMist: (pos: T.Vector3) => number
  phenomena: PhenomenaLevels
  dynamicMailTargets?: Map<string, T.Vector3>
  animate: (t: number, camera: T.Camera, planePos?: T.Vector3) => number
}

export type ChapterSpec = {
  id: ChapterId
  badge: string
  title: string
  subtitle: string
  radius: number
  extent: number
  departures: readonly { name: string; x: number; z: number; y: number; yaw: number }[]
  scenicWaypoints: readonly [number, number, number][]
  ground: (x: number, z: number) => number
  surfaceHeight: (x: number, z: number) => number
  clearance: (x: number, z: number) => number
  district: (x: number, z: number) => number
  region: (x: number, z: number) => string
  routes: readonly RouteDef[]
  mails: readonly AirMailMission[]
  stamps: readonly StampDef[]
  goldStampId: string
  buildWorld: (scene: T.Scene) => WorldInstance
  atlasSvg: string
}

export const ch2Routes: RouteDef[] = [
  {
    name: '镜海铁道',
    ids: ['flamingos', 'clockstation', 'seatrains', 'saltmill'],
    paint: '镜海银蓝',
    colors: [0x28678c, 0x76c5e0],
  },
  {
    name: '沙海东港',
    ids: ['dunearch', 'oasis', 'sandskiff', 'cliffport'],
    paint: '琥珀流沙',
    colors: [0xb86a28, 0xf2ba52],
  },
  {
    name: '绯崖樱湖',
    ids: ['flowerterraces', 'secretcove', 'sakurainn', 'hotsprings'],
    paint: '绯樱粉白',
    colors: [0xd46a88, 0xffd0df],
  },
  {
    name: '风原星城',
    ids: ['airshipdock', 'sailtowers', 'astralcity', 'clouddragon'],
    paint: '翡翠流金',
    colors: [0x1d6c68, 0xf0c252],
  },
]

export const ch2MailMissions: AirMailMission[] = [
  {
    id: 'ch2_mirror_train',
    title: '海列车时刻电报',
    from: '钟楼水站站长',
    to: '海上蒸汽列车长',
    regionName: '镜海盐原',
    target: new T.Vector3(0, 12, 120),
    dropRadius: 155,
    brief: '一封紧急加急的镜海潮汐电报，追上正在盐湖红桥上飞驰的海上蒸汽列车，顺风空投到车顶吧！',
    reply: '刚拉响汽笛就看见你的降落伞稳稳落在观景车厢顶！全车旅客都探出车窗朝你挥帽致意，欢迎随时来镜海与我们并肩竞飞。',
    replySign: '—— 海上蒸汽列车 · 列车长',
    color: '#c33d24',
  },
  {
    id: 'ch2_to_oasis',
    title: '镜海盐晶冰壶',
    from: '盐晶风向塔守望员',
    to: '绿洲圆顶商队驿站',
    regionName: '鎏金沙海',
    target: new T.Vector3(150, 20, -1965),
    dropRadius: 155,
    brief: '装满清凉盐晶薄荷茶的铜壶，越过北境风蚀巨拱空投到绿洲圆顶驿站。',
    reply: '午后沙海正热得发烫，天上飘来的薄荷盐茶救了整支沙舟商队！等你下次飞过沙丘时，我们会扬起最高那面金帆向你打招呼。',
    replySign: '—— 鎏金沙海 · 绿洲驿站长',
    color: '#d48b22',
  },
  {
    id: 'ch2_to_cliffport',
    title: '地中海航道海图',
    from: '钟楼水站气象室',
    to: '绯崖海港港口总管',
    regionName: '绯崖海港',
    target: new T.Vector3(portTower.x, portTower.y + 23, portTower.z),
    dropRadius: 145,
    brief: '手绘的东海季风航图与黄铜圆规，飞向东境红瓦白墙的悬崖海港钟塔空投。',
    reply: '邮包正好落在港口起重机旁的石码头上！今晚海湾里的渔船和水上飞机都按你的新海图排好了航线，红崖酒馆给你留了一杯柠檬苏打。',
    replySign: '—— 绯崖海港 · 港口总管',
    color: '#b8482c',
  },
  {
    id: 'ch2_to_sakura',
    title: '山谷蜂蜜樱花糕',
    from: '绯崖紫金农舍',
    to: '绯樱温泉旅馆女将',
    regionName: '绯樱火口湖',
    target: new T.Vector3(-234, 42, 1780),
    dropRadius: 165,
    brief: '刚烤好的薰衣草蜂蜜樱花点心礼盒，向南飞入火山口碧玉湖，空投给临水而建、红桥连岛的绯樱温泉大旅馆。',
    reply: '点心盒子带着樱花瓣一起落进了旅馆庭院！泡完温泉的客人们分着吃得格外开心，下次天黑前飞来，我们为你点亮整排暖橘障子灯。',
    replySign: '—— 绯樱温泉旅馆 · 女将',
    color: '#d46a88',
  },
  {
    id: 'ch2_to_airship',
    title: '高空气压校表',
    from: '镜海盐原测绘局',
    to: '玄武飞艇系留港船长',
    regionName: '玄武风原',
    target: new T.Vector3(-1760, 136, -65),
    dropRadius: 160,
    brief: '精密校准过的黄铜气压仪，向西爬升至百米玄武岩台地，投向双塔系留港上的银金气象飞艇。',
    reply: '西风强劲，你的邮包却像长了眼睛一样落在栈桥正中！有了新气压仪，明天我们的巨型气象飞艇就能升入星轨云海观测云龙了。',
    replySign: '—— 玄武系留港 · 气象船长',
    color: '#346888',
  },
  {
    id: 'ch2_to_astral',
    title: '钟楼同步发条钥',
    from: '镜海钟楼水站',
    to: '星象钟楼浮城司辰官',
    regionName: '星轨云海',
    target: new T.Vector3(-320, 258, -310),
    dropRadius: 165,
    isSkyTarget: true,
    brief: '一把刻着星轨纹样的黄铜发条钥匙，借热气流爬升至 240 米以上西北云海，空投到巨型齿轮环绕的星象浮城。',
    reply: '钥匙落进钟楼广场的那一刻，三座黄铜巨轮同时发出了清脆的共鸣！云龙也在钟声里盘旋了一整圈，祝你航程常伴顺风与星光。',
    replySign: '—— 星象钟楼浮城 · 司辰官',
    color: '#6b53a6',
  },
]

export const ch2Stamps: StampDef[] = [
  {
    id: 'ch2_train_escort',
    name: '追风列车',
    motto: 'SEA EXPRESS',
    hint: '在镜海盐原低空与驰骋的海上蒸汽列车并行伴飞满 3 秒。',
    color: '#c33d24',
    glyph: 'M4 16h16M5 13h14l-1-6H6l-1 6zm2 3-1 3m12-3 1 3M8 10h2m4 0h2',
  },
  {
    id: 'ch2_dune_arch',
    name: '沙拱穿风',
    motto: 'DUNE ARCH',
    hint: '低空飞穿北境鎏金沙海的天然砂岩「沙海风蚀巨拱」。',
    color: '#c9782e',
    glyph: 'M2 19h20M4 19V11a8 8 0 0 1 16 0v8M8 19v-5a4 4 0 0 1 8 0v5',
  },
  {
    id: 'ch2_secret_cove',
    name: '红岩海洞',
    motto: 'CRIMSON COVE',
    hint: '低空穿行东境绯崖海港南侧的「红岩秘密海湾」天然海拱门。',
    color: '#b63a32',
    glyph: 'M2 18c3-1 5-1 8 0s5 1 8 0 3-1 4 0M5 16V10a7 7 0 0 1 14 0v6',
  },
  {
    id: 'ch2_mirror_skim',
    name: '天镜掠影',
    motto: 'SALT MIRROR',
    hint: '贴近镜海盐原水面低空掠飞激起水花，连续保持 3 秒。',
    color: '#2c7ea1',
    glyph: 'M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 5l6 5H6z',
  },
  {
    id: 'ch2_astral_city',
    name: '星轨云城',
    motto: 'ASTRAL CITADEL',
    hint: '爬升至 225 米以上的星轨云海空域，造访星象钟楼浮城与鎏金云龙。',
    color: '#5b4b94',
    glyph: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 4v4l3 2',
  },
  {
    id: 'ch2_gold_shot',
    name: '镜海金帧',
    motto: 'AMBER FRAME',
    hint: '在第二章拍下首张 ★★★ 完美定格图鉴照片。',
    color: '#c98a18',
    glyph: 'M4 8h3l2-3h6l2 3h3v11H4V8zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  },
]

const crossed = (a: number, b: number, plane: number) =>
  (a < plane && b >= plane) || (a > plane && b <= plane)

export class Ch2StampTracker {
  private prev?: { x: number; y: number; z: number }
  private skimTime = 0
  private trainTime = 0

  reset() {
    this.prev = undefined
    this.skimTime = 0
    this.trainTime = 0
  }

  step(dt: number, pos: T.Vector3, groundH: number, trainPos?: T.Vector3): string[] {
    const unlocked: string[] = []
    const p = this.prev
    if (p) {
      // 1. Fly under Golden Dune Arch (z = -1420, |x| < 38, y < 92)
      if (crossed(p.z, pos.z, -1420) && Math.abs(pos.x) < 38 && pos.y < 92) {
        unlocked.push('ch2_dune_arch')
      }
      // 2. Fly through Crimson Secret Cove Sea Arch (x around 1385, z = 203, y < 44)
      if (crossed(p.z, pos.z, 203) && Math.abs(pos.x - 1385) < 28 && pos.y < 44) {
        unlocked.push('ch2_secret_cove')
      }
    }
    // 3. Mirror Salt Flats water skimming >= 3s
    if (groundH < -0.2 && pos.y < 17.5) {
      this.skimTime += dt
      if (this.skimTime >= 3.0) unlocked.push('ch2_mirror_skim')
    } else {
      this.skimTime = Math.max(0, this.skimTime - dt * 2)
    }
    // 4. Fly alongside the moving Steam Sea Train within 72m for 3s
    if (trainPos && pos.distanceTo(trainPos) < 75 && pos.y < 48) {
      this.trainTime += dt
      if (this.trainTime >= 3.0) unlocked.push('ch2_train_escort')
    } else {
      this.trainTime = Math.max(0, this.trainTime - dt * 1.5)
    }
    // 5. Reach Astral Cloud Sea (>= 225m)
    if (pos.y >= 225) unlocked.push('ch2_astral_city')

    this.prev = { x: pos.x, y: pos.y, z: pos.z }
    return unlocked
  }
}

const ch1AtlasSvg = `<svg viewBox="-${extent} -${extent} ${2 * extent} ${2 * extent}" aria-hidden="true">
  <circle r="${radius}" fill="#c3cb92" stroke="#957645" stroke-width="6" stroke-dasharray="14 12"/>
  <path fill="#91b584" d="M-660 -300L-302 -498 -360 210 -540 405Z M250 -395L640 -240 575 386 294 260Z"/>
  <path stroke="#f8e4aa" stroke-width="230" fill="none" d="M-38 -668Q100 -418 -40 -174T24 260L0 666"/>
  <path stroke="#61abb2" stroke-width="190" fill="none" d="M-38 -668Q100 -418 -40 -174T24 260L0 666"/>
  <path fill="#fff6db" d="M-520 -230l80 120h-160z M-405 -155l64 100h-128z M477 150l80 120h-160z"/>
  <path fill="#fdf7ef" d="M-608 -770L-344 -1270 -180 -1080 28 -1510 257 -1100 441 -1310 630 -770Z"/>
  <path fill="#498367" d="M-1370 -453l228 440h-140l235 423h-628l225 -423h-138Z"/>
  <path fill="#c46d45" d="M1020 339L1108 -292 1317 -317 1250 138 1520 -240 1640 317Z"/>
  <ellipse cx="0" cy="1220" rx="570" ry="472" fill="#61abb2"/>
  <path fill="#e7d691" d="M-416 1130l238 -100 180 78 -274 122Z M76 1270l174 -190 222 161 -222 119Z"/>
  <g font-size="120" font-weight="bold" text-anchor="middle" fill="#213e42">
    <text y="-1550">霜冠雪山</text><text y="1520">琉璃群岛</text>
    <text x="-1300" y="-520">杉海森林</text><text x="1300" y="-520">丹霞峡谷</text>
  </g>
</svg>`

const ch2AtlasSvg = `<svg viewBox="-${ch2Extent} -${ch2Extent} ${2 * ch2Extent} ${2 * ch2Extent}" aria-hidden="true">
  <circle r="${ch2Radius}" fill="#dfd2b0" stroke="#957645" stroke-width="8" stroke-dasharray="18 14"/>
  <path fill="#7ecce2" stroke="#f4ebd2" stroke-width="40" d="M-592 -168Q-450 -695 60 -630T612 -120Q704 320 297 552T-590 232Z"/>
  <circle cx="0" cy="0" r="78" fill="#f5efe0"/>
  <ellipse cx="205" cy="150" rx="118" ry="60" fill="#efe2be"/>
  <path fill="#e8ba6a" d="M-920 -820 Q-260 -1980 0 -2260 Q380 -1980 920 -820 Z"/>
  <ellipse cx="60" cy="-1940" rx="150" ry="125" fill="#4f9b8c"/>
  <circle cx="0" cy="1780" r="545" fill="#e9a9bc" stroke="#9b7b86" stroke-width="38"/>
  <circle cx="0" cy="1780" r="295" fill="#52b2b6"/>
  <path fill="#6d7885" d="M-2260 -520 L-860 -520 L-860 520 L-2260 520 Z"/>
  <path fill="#c9744d" d="M800 -540L1440 -540L1600 320L1360 560L850 480Z"/>
  <path fill="#509fbd" d="M1440 -1980 A2450 2450 0 0 1 1440 1980 Q1260 660 1460 250L1430 130L1410 276L1350 269L1340 133L978 137L978 -65L1270 -65L1450 -140Q1310 -780 1440 -1980Z"/>
  <path stroke="#fbecd2" stroke-width="20" fill="none" d="M1210 -90H1330L1390 -26 M1190 176L1320 89 M980 -65H1250"/>
  <rect x="-832" y="-32" width="260" height="144" fill="#83cdbf" stroke="#fbecd2" stroke-width="18"/>
  <g stroke="#a84029" stroke-width="12" fill="none">
    <path d="${linePath(false)}"/><path d="${linePath(true)}"/>
  </g>
  <path d="${linePath(false)}" stroke="#ffebbc" stroke-width="5" stroke-dasharray="22 18" fill="none"/>
  <g font-size="90" font-weight="bold" text-anchor="middle" fill="#213e42">
    <text x="-706" y="218">西岸盐场</text><text x="195" y="320">钟楼水站</text>
  </g>
  <g font-size="148" font-weight="bold" text-anchor="middle" fill="#213e42">
    <text y="-2120">鎏金沙海</text><text y="2200">绯樱火口湖</text>
    <text x="-1660" y="-620">玄武风原</text><text x="1660" y="-620">绯崖海港</text>
  </g>
</svg>`

export const chapters: Record<ChapterId, ChapterSpec> = {
  ch1: {
    id: 'ch1',
    badge: '第一章',
    title: '晨曦山谷',
    subtitle: 'DAWN VALLEY',
    radius,
    extent,
    departures,
    scenicWaypoints: [
      [-24, 62, -90],
      [125, 86, 105],
      [-118, 152, -25],
      [0, 128, 420],
      [-245, 252, 235],
      [255, 268, -245],
      [-40, 92, -590],
      [-70, 74, -285],
    ],
    ground,
    surfaceHeight,
    clearance,
    district,
    region,
    routes: routes as RouteDef[],
    mails: airMailMissions,
    stamps: flightStamps,
    goldStampId: 'gold_shot',
    buildWorld: valley,
    atlasSvg: ch1AtlasSvg,
  },
  ch2: {
    id: 'ch2',
    badge: '第二章',
    title: '琥珀镜海',
    subtitle: 'AMBER HORIZON',
    radius: ch2Radius,
    extent: ch2Extent,
    departures: ch2Departures,
    scenicWaypoints: [
      [0, 56, 225],
      [0, 76, 0],
      [-755, 84, -110],
      [junction, 72, islandZ],
      [1160, 88, -60],
      [1370, 76, 42],
      [0, 92, -1420],
      [150, 96, -1965],
      [0, 128, 1780],
      [-1760, 172, -65],
      [-320, 264, -310],
      [340, 266, 280],
    ],
    ground: ch2Ground,
    surfaceHeight: ch2SurfaceHeight,
    clearance: ch2Clearance,
    district: ch2District,
    region: ch2Region,
    routes: ch2Routes,
    mails: ch2MailMissions,
    stamps: ch2Stamps,
    goldStampId: 'ch2_gold_shot',
    buildWorld: createChapter2World,
    atlasSvg: ch2AtlasSvg,
  },
}

export const chapterList: ChapterSpec[] = [chapters.ch1, chapters.ch2]
export const allRoutes: RouteDef[] = [...chapters.ch1.routes, ...chapters.ch2.routes]
export const allMailMissions: AirMailMission[] = [...chapters.ch1.mails, ...chapters.ch2.mails]
export const allStamps: StampDef[] = [...chapters.ch1.stamps, ...chapters.ch2.stamps]
export const allSubjectIds: string[] = allRoutes.flatMap((r) => r.ids)

export const ch1SubjectIds: string[] = chapters.ch1.routes.flatMap((r) => r.ids)
export const ch1StampIds: string[] = chapters.ch1.stamps.map((s) => s.id)
export const ch1MailIds: string[] = chapters.ch1.mails.map((m) => m.id)
export const ch2StampIds: string[] = chapters.ch2.stamps.map((s) => s.id)
export const ch2MailIds: string[] = chapters.ch2.mails.map((m) => m.id)

export type Chapter1Progress = {
  unlocked: boolean
  photos: number
  photosTotal: number
  stamps: number
  stampsTotal: number
  deliveries: number
  deliveriesTotal: number
}

// Completing ALL of Chapter 1 (24 photos + 6 flight stamps + 6 airmail deliveries) unlocks the monoplane.
export function chapter1Progress(
  photos: ReadonlyMap<string, unknown>,
  stamps: ReadonlyMap<string, unknown>,
  deliveries: ReadonlyMap<string, unknown>,
): Chapter1Progress {
  let p = 0
  for (const id of ch1SubjectIds) if (photos.has(id)) p++
  let s = 0
  for (const id of ch1StampIds) if (stamps.has(id)) s++
  let d = 0
  for (const id of ch1MailIds) if (deliveries.has(id)) d++
  return {
    unlocked: p >= ch1SubjectIds.length && s >= ch1StampIds.length && d >= ch1MailIds.length,
    photos: p,
    photosTotal: ch1SubjectIds.length,
    stamps: s,
    stampsTotal: ch1StampIds.length,
    deliveries: d,
    deliveriesTotal: ch1MailIds.length,
  }
}

export type MonoplaneLivery = {
  id: string
  name: string
  colors: [number, number]
  unlockHint: string
  kind: 'default' | 'route' | 'ch2_stamps' | 'ch2_mails'
  routeName?: string
}

export const monoplaneLiveries: readonly MonoplaneLivery[] = [
  {
    id: 'amber_default',
    name: '琥珀原色',
    colors: [0xd96b27, 0xe8ddc6],
    unlockHint: '随单翼机自带',
    kind: 'default',
  },
  ...ch2Routes.map((r, i) => ({
    id: `ch2_route_${i}`,
    name: r.paint,
    colors: r.colors,
    unlockHint: `集齐第二章「${r.name}」4 处图鉴解锁`,
    kind: 'route' as const,
    routeName: r.name,
  })),
  {
    id: 'ch2_stamps',
    name: '红崖竞速',
    colors: [0xc42822, 0xf6cf68],
    unlockHint: '集齐第二章全部 6 枚飞行邮票解锁',
    kind: 'ch2_stamps',
  },
  {
    id: 'ch2_mails',
    name: '云端黑金',
    colors: [0x232a34, 0xf0be4a],
    unlockHint: '完成第二章全部 6 封空投来信解锁',
    kind: 'ch2_mails',
  },
]

export function isMonoplaneLiveryUnlocked(
  livery: MonoplaneLivery,
  photos: ReadonlyMap<string, unknown>,
  stamps: ReadonlyMap<string, unknown>,
  deliveries: ReadonlyMap<string, unknown>,
): boolean {
  if (livery.kind === 'default') return true
  if (livery.kind === 'route') {
    const route = ch2Routes.find((r) => r.name === livery.routeName)
    return !!route && route.ids.every((id) => photos.has(id))
  }
  if (livery.kind === 'ch2_stamps') return ch2StampIds.every((id) => stamps.has(id))
  if (livery.kind === 'ch2_mails') return ch2MailIds.every((id) => deliveries.has(id))
  return false
}
