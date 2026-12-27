import { ribbon, type Point } from './chapter3_geometry'
import * as T from 'three'
import { group, box, oval, tube, rod, taperRod, ring, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'
import { addPerson, addWaver, type Waver } from './people'

const { sin, cos, atan2, hypot, PI } = Math

export type SeaWaypoint = {
  x: number
  z: number
  dwell?: number // seconds paused at dock
}

export type SeaRouteSpec = {
  name: string
  cycle: number
  points: readonly SeaWaypoint[]
}

// ============================================================================
// Pure Inter-Island Maritime Shipping Routes (all verified in deep water h < -6.5)
// ============================================================================

// Route A: Main Pinisi Schooner ("南风号") linking Nanyang Port -> North Karst -> West Temple -> Nanyang Port
export const pinisiRoute: SeaRouteSpec = {
  name: 'pinisi-main',
  cycle: 240,
  points: [
    { x: 46, z: 24, dwell: 14 }, // Main Harbor Trade Pier
    { x: 240, z: 18 },
    { x: 380, z: -175 },
    { x: 330, z: -480 },
    { x: 145, z: -920 },
    { x: -65, z: -1275, dwell: 12 }, // North Karst Dock
    { x: -495, z: -1120 },
    { x: -870, z: -760 },
    { x: -1095, z: -385 },
    { x: -1195, z: -165, dwell: 12 }, // West Sacred Temple Dock
    { x: -1040, z: 295 },
    { x: -680, z: 615 },
    { x: -120, z: 650 },
    { x: 335, z: 455 },
    { x: 360, z: 135 },
  ],
}

// Route B: Three-Masted Red-Head Chinese Junk ("福安号") linking Nanyang Port <-> East Rice Terraces
export const junkRoute: SeaRouteSpec = {
  name: 'red-junk-east',
  cycle: 170,
  points: [
    { x: 52, z: -56, dwell: 12 }, // Main Harbor North-East Berth
    { x: 295, z: -58 },
    { x: 640, z: -75 },
    { x: 965, z: -72 },
    { x: 1185, z: -25, dwell: 12 }, // East Terrace River-Mouth Pier
    { x: 1020, z: 75 },
    { x: 660, z: 85 },
    { x: 325, z: 45 },
    { x: 145, z: -18 },
  ],
}

// Route C: Straits Wooden Passenger Ferry ("海峡号") linking Nanyang South Pier <-> South Volcano Bay
export const ferryRoute: SeaRouteSpec = {
  name: 'strait-ferry-south',
  cycle: 156,
  points: [
    { x: -125, z: 245, dwell: 10 }, // Center South Ferry Pier
    { x: -105, z: 545 },
    { x: 55, z: 910 },
    { x: 135, z: 1235, dwell: 10 }, // South Volcano Bay Pier
    { x: 150, z: 970 },
    { x: 215, z: 620 },
    { x: -18, z: 455 },
  ],
}

type CompiledRoute = {
  cycle: number
  curve: T.CatmullRomCurve3
  segments: { t0: number; t1: number; u0: number; u1: number; dwell: boolean }[]
}

function compileRoute(spec: SeaRouteSpec): CompiledRoute {
  const pts = spec.points.map((p) => new T.Vector3(p.x, 0, p.z))
  const curve = new T.CatmullRomCurve3(pts, true, 'centripetal', 0.5)
  const n = pts.length
  const totalDwell = spec.points.reduce((acc, p) => acc + (p.dwell ?? 0), 0)
  const travelTime = Math.max(10, spec.cycle - totalDwell)

  // Measure approximate arc length per waypoint span so ships cruise at steady knots
  const spanLens: number[] = []
  let totalLen = 0
  for (let i = 0; i < n; i++) {
    const a = pts[i],
      b = pts[(i + 1) % n]
    const l = hypot(b.x - a.x, b.z - a.z)
    spanLens.push(l)
    totalLen += l
  }

  const segments: CompiledRoute['segments'] = []
  let clock = 0
  for (let i = 0; i < n; i++) {
    const u0 = i / n
    const u1 = (i + 1) / n
    const dw = spec.points[i].dwell ?? 0
    if (dw > 0) {
      segments.push({ t0: clock, t1: clock + dw, u0, u1: u0, dwell: true })
      clock += dw
    }
    const legTime = travelTime * (spanLens[i] / totalLen)
    segments.push({ t0: clock, t1: clock + legTime, u0, u1, dwell: false })
    clock += legTime
  }
  return { cycle: spec.cycle, curve, segments }
}

const compiledRoutes = {
  pinisi: compileRoute(pinisiRoute),
  junk: compileRoute(junkRoute),
  ferry: compileRoute(ferryRoute),
}

const _pos = new T.Vector3()
const _tan = new T.Vector3()

export function sampleSeaRoute(key: keyof typeof compiledRoutes, t: number) {
  const r = compiledRoutes[key]
  const phase = ((t % r.cycle) + r.cycle) % r.cycle
  let seg = r.segments[r.segments.length - 1]
  for (let i = 0; i < r.segments.length; i++) {
    if (phase <= r.segments[i].t1) {
      seg = r.segments[i]
      break
    }
  }
  let u = seg.u0
  let moving = !seg.dwell
  if (!seg.dwell) {
    const raw = (phase - seg.t0) / Math.max(0.001, seg.t1 - seg.t0)
    // Gentle ease-in/out right next to a dock dwell
    const prevDwell = r.segments[(r.segments.indexOf(seg) - 1 + r.segments.length) % r.segments.length].dwell
    const nextDwell = r.segments[(r.segments.indexOf(seg) + 1) % r.segments.length].dwell
    let f = raw
    if (prevDwell && raw < 0.25) f = (raw * raw) / 0.25 * 0.5 + raw * 0.5
    if (nextDwell && raw > 0.75) {
      const k = 1 - raw
      f = 1 - ((k * k) / 0.25 * 0.5 + k * 0.5)
    }
    u = (seg.u0 + (seg.u1 - seg.u0) * f) % 1
  }
  r.curve.getPoint(u, _pos)
  r.curve.getTangent(u, _tan)
  // water.ts expects forward bow along local +X => rotation.y = atan2(-dz, dx)
  const yaw = atan2(-_tan.z, _tan.x)
  return { x: _pos.x, z: _pos.z, yaw, moving }
}

// ============================================================================
// Procedural 3D Vessel Builders (Forward Bow along +X, Waterline at Y = 0)
// ============================================================================

// Half-breadths measured at deck level, from transom to stem (+X).
// The keel is shorter and the upper strakes flare out above the water.
function plankHull(g: T.Group, stations: Point[], bottom: number, topsides: number, rail: number, trim: number) {
  const edge = (sign: number, height: number, beam: number, length: number): Point[] =>
    stations.map(([x, y, w]) => [x * length, -1 + (y + 1) * height, w * beam * sign])
  ribbon(g, 0xa37850, edge(-1, 1, 1, 1), edge(1, 1, 1, 1), 'wood')
  const profile = [[0, 0, 0.79], [0.4, 0.83, 0.92], [0.87, 1, 0.99], [0.94, 1, 1], [1, 1, 1], [1.12, 1, 1]]
  for (let i = 1; i < profile.length; i++) {
    const line = (sign: number, index: number) => {
      const [h, w, l] = profile[index]
      return edge(sign, h, w, l)
    }
    const col = [bottom, bottom, topsides, trim, topsides, rail][i]
    for (const side of [-1, 1]) ribbon(g, col, line(side, i - 1), line(side, i), 'wood')
    ribbon(g, col, [line(-1, i - 1)[0], line(1, i - 1)[0]], [line(-1, i)[0], line(1, i)[0]], 'wood')
  }
}

// Loft linen between the foot and head, with a common wind direction.
// A single head point produces a triangular topsail or staysail.
function canvasSail(g: T.Group, color: number, foot: Point[], head: Point[], belly: number) {
  const row = (t: number) => Array.from({ length: 9 }, (_, i): Point => {
    const u = i / 8
    const axis = (j: number) => T.MathUtils.lerp(
      T.MathUtils.lerp(foot[0][j], foot[1][j], u),
      T.MathUtils.lerp(head[0][j], head[1][j], u), t)
    return [axis(0), axis(1), axis(2) + belly * sin(PI * u) * sin(PI * t)]
  })
  for (let j = 0; j < 6; j++) ribbon(g, color, row(j / 6), row((j + 1) / 6))
}

/** 1. Indonesian Pinisi Two-Masted Seven-Sail Spice Schooner (皮尼西双桅七帆商船) */
export function buildPinisiSchooner(parent: T.Object3D, arch: T.MeshStandardMaterial, wavers: Waver[]) {
  const root = group(parent)
  root.name = 'pinisi-schooner'
  const staticPart = group(root)

  const hullDark = 0x5c341d
  const hullMid = 0x7c4a28
  const deckWood = 0xb4824d
  const trimGold = 0xe8b44c
  const sailCream = 0xfff3d8
  const sailWarm = 0xf5e2be
  const redTrim = 0xb83526

  // Graceful double-ended Palari hull (bow at +X, stern at -X)
  plankHull(staticPart, [
    [-14.8, 4.26, 2.85], [-12, 3.9, 3.75], [-7, 3.75, 4.1], [0, 3.72, 4.16],
    [6, 3.8, 3.85], [10, 3.96, 3.03], [13.6, 4.28, 1.68], [16.6, 4.8, 0],
  ], hullDark, 0xded4bc, deckWood, hullMid)
  for (const side of [-1, 1]) {
    for (let i = -10; i <= 8; i += 2) {
      const z = side * (4.21 - 0.012 * (i + 2) ** 2 * (i > 0 ? 0.6 : 0.34))
      tube(staticPart, hullDark, i, 2.76, z, 0.23, 0.23, 0.22, 8).rotation.x = PI / 2
    }
    rod(staticPart, hullDark, 0.05, [23.5, 7.2, 0], [11, 2.8, side * 2.5])
    for (const x of [-12.3, -9.6, -7, -4.6]) box(staticPart, deckWood, x, 7.87, side * 2.9, 0.1, 1.12, 0.1)
    box(staticPart, trimGold, -8.5, 8.4, side * 2.9, 7.9, 0.12, 0.14)
  }

  taperRod(staticPart, hullMid, 0.42, 0.16, [12.5, 3.6, 0], [23.5, 7.2, 0], 8)
  // Stern raised teak deckhouse with glowing portholes & carved red-gold veranda
  finish(box(staticPart, hullMid, -8.8, 5.25, 0, 8.6, 3.0, 6.2), 'wood')
  finish(box(staticPart, redTrim, -8.8, 6.95, 0, 9.2, 0.55, 6.8), 'tile')
  finish(box(staticPart, trimGold, -8.8, 7.3, 0, 8.2, 0.22, 6.0), 'wood')
  for (const s of [-1, 1]) {
    for (const wx of [-11.2, -8.8, -6.4]) {
      finish(box(staticPart, 0xffcf64, wx, 5.3, s * 3.16, 1.35, 1.15, 0.14), 'lit')
    }
  }
  // Glowing stern & bow navigation lanterns
  finish(box(staticPart, 0xffc852, -13.4, 6.2, 0, 0.72, 1.05, 0.72), 'lit')
  finish(box(staticPart, 0xffd670, 14.2, 5.0, 0, 0.55, 0.85, 0.55), 'lit')

  // Cargo spice crates & coiled ropes amidships
  finish(box(staticPart, 0x9b6636, 1.2, 4.35, 1.3, 2.2, 1.2, 1.8), 'wood')
  finish(box(staticPart, 0xb87638, 1.4, 4.25, -1.4, 2.0, 1.1, 1.6), 'wood')
  tube(staticPart, 0x7c4524, 3.6, 4.3, 0.6, 0.52, 0.55, 1.1, 8)
  tube(staticPart, 0x7c4524, 3.6, 4.3, -0.8, 0.52, 0.55, 1.1, 8)

  // Twin tall Pinisi masts (foremast at x = 6.2, mainmast at x = -2.8) + standing gaffs & 7 sails!
  const masts: [number, number][] = [
    [6.4, 22.5],
    [-2.4, 20.5],
  ]
  for (const [mx, mh] of masts) {
    // Tripod lower mast legs + main timber spar
    taperRod(staticPart, hullDark, 0.36, 0.16, [mx, 3.5, 0], [mx, 3.5 + mh, 0], 8)
    taperRod(staticPart, hullMid, 0.22, 0.12, [mx + 1.1, 3.5, 1.5], [mx, 14.5, 0], 6)
    taperRod(staticPart, hullMid, 0.22, 0.12, [mx + 1.1, 3.5, -1.5], [mx, 14.5, 0], 6)
    // Lower boom & standing angled gaff spar pointing aft (-X)
    const aft = mx < 0
    const boomY = aft ? 8.85 : 6.5
    const boomX = mx - (aft ? 10.9 : 8.1)
    const clew: Point = [boomX, boomY + 0.45, 1.42]
    const tack: Point = [mx, boomY, 0]
    const peak: Point = [boomX + 0.74, 19.86, 1.18]
    const throat: Point = [mx, 16.38, 0]
    const head: Point = [mx, mh + 3.02, 0]
    taperRod(staticPart, hullMid, 0.19, 0.12, tack, clew, 6)
    taperRod(staticPart, hullMid, 0.16, 0.09, throat, peak, 6)
    rod(staticPart, hullDark, 0.048, head, peak)
    for (const side of [-1, 1]) rod(staticPart, hullDark, 0.043, [mx, 18.4, 0], [mx - 1.4, 4, side * 3.72])
    canvasSail(staticPart, sailCream, [clew, tack], [peak, throat], 1.45)
    canvasSail(staticPart, sailWarm, [peak, throat], [head, head], 0.64)
  }

  for (let i = 0; i < 3; i++) {
    const head: Point = [6.4, 15.1 + i * 5.12, 0]
    const tack: Point = [14.1 + i * 4.55, 4.43 + i * 1.41, 0]
    const clew: Point = [7.25 + i * 5.08, 6.25 + i * 0.91, 0.86]
    rod(staticPart, 0x4b3626, 0.055, head, tack)
    canvasSail(staticPart, i === 1 ? sailWarm : sailCream, [clew, tack], [head, head], 0.83)
  }

  box(staticPart, redTrim, -4.1, 23.4, 0, 3.4, 0.9, 0.12)
  box(staticPart, trimGold, -4.1, 22.8, 0, 2.8, 0.35, 0.12)

  const baked = bake(staticPart, arch)
  baked.castShadow = true
  baked.receiveShadow = true

  // Crew waving on deck
  addWaver(root, -4.8, 7.25, 1.4, { coat: 0x26627a, hat: 0xf2c968, scale: 1.45, yaw: 1.2 }, wavers)
  addPerson(root, 4.2, 3.85, -1.6, { coat: 0xc4482a, hat: 0xe6d4a4, scale: 1.4, yaw: 0.4 })
  return root
}

/** 2. Three-Masted Nanyang Red-Head Chinese Junk (南洋三桅红头福船 "福安号") */
export function buildRedHeadJunk(parent: T.Object3D, arch: T.MeshStandardMaterial) {
  const root = group(parent)
  root.name = 'red-head-junk'
  const g = group(root)

  const woodDark = 0x54311c
  const woodBody = 0x7a4827
  const hongtouRed = 0xc42e22 // Signature Teochew/Fujian vermilion red prow
  const gold = 0xedb74a
  const sailOchre = 0xc97b38
  const sailAmber = 0xd99248
  const batten = 0x4b2c18

  // High-stern, flat-transom Fujian merchant hull
  plankHull(g, [[-14, 5.1, 3], [-9, 4.74, 3.62], [-5.8, 3.5, 3.85], [3, 3.5, 3.9],
    [8.5, 3.94, 3.45], [12, 4.89, 2.45], [14.3, 5.75, 0]], woodDark, woodBody, hongtouRed, gold)
  for (const side of [-1, 1]) {
    const prow: Point[] = [[8.5, 4.02, side * 3.5], [12, 4.98, side * 2.52], [14.3, 5.8, 0]]
    ribbon(g, hongtouRed, prow, prow.map(([x, y, z]) => [x - 0.28, y - 2.46, z]), 'wood')
    const eye = group(g, 10.6, 3.54, side * 2.98)
    eye.rotation.y = side * 0.27
    for (const [r, depth, c] of [[0.9, 0, gold], [0.76, 0.09, 0xfff6e2], [0.42, 0.18, 0x1e2228]]) {
      tube(eye, c, r < 0.5 ? 0.14 : 0, 0, side * depth, r, r, 0.19, 12).rotation.x = PI / 2
    }
  }

  finish(box(g, woodDark, -10.2, 5.8, 0, 6.8, 2.4, 6.8), 'wood')
  finish(box(g, hongtouRed, -10.2, 7.35, 0, 7.6, 0.6, 7.6), 'tile')
  finish(box(g, gold, -10.2, 7.72, 0, 7.8, 0.22, 1.2), 'wood')
  for (const s of [-1, 1]) {
    finish(box(g, 0xffd066, -10.2, 5.9, s * 3.46, 3.6, 1.05, 0.14), 'lit')
    // Hanging red Chinese ship lanterns at stern corners
    oval(g, 0xe83828, -13.8, 6.6, s * 3.3, 0.55, 0.75, 0.55, 8)
    finish(box(g, 0xffd466, -13.8, 6.6, s * 3.3, 0.45, 0.45, 0.45), 'lit')
  }
  // Deck ceramic jars & tea chests
  finish(box(g, 0xa87644, 0.2, 4.1, 1.2, 2.4, 1.2, 2.0), 'wood')
  finish(box(g, 0x8e5d32, 3.2, 4.0, -1.1, 2.0, 1.0, 1.8), 'wood')

  // Three iconic Chinese battened lug sails (折扇状竹骨硬帆): fore, main, mizzen
  const lugMasts: [number, number, number, number, number][] = [
    // [x, mastH, sailW, sailH, sailCol]
    [7.8, 14.5, 5.2, 9.2, sailAmber],
    [0.6, 20.5, 7.8, 13.8, sailOchre],
    [-6.6, 13.8, 4.6, 8.2, sailAmber],
  ]
  for (const [mx, mh, sw, sh, col] of lugMasts) {
    taperRod(g, woodDark, 0.34, 0.16, [mx, 3.4, 0], [mx, 3.4 + mh, 0], 8)
    const start = mx < -5 ? 8.2 : 5.4
    const fan = group(g, mx, start, 0.24)
    fan.rotation.y = 0.23
    let previous: Point[] = []
    for (let i = 0; i <= 7; i++) {
      const f = i / 7
      const y = f * sh * 0.88
      const spar: Point[] = [[-sw * (0.62 + 0.1 * sin(f * PI) - 0.2 * f ** 4), y + sw * f * f * 0.5, 0],
        [sw * (0.34 - 0.08 * f), y, 0]]
      if (i) ribbon(fan, col, previous, spar)
      taperRod(fan, batten, 0.091, 0.067, spar[0], spar[1], 6)
      if (i) rod(fan, batten, 0.046, previous[0], spar[0])
      previous = spar
    }
    for (const side of [-1, 1]) rod(g, batten, 0.052, [mx, mh + 3.4, 0], [mx - 1, 4.5, side * 3.4])
  }
  box(g, hongtouRed, -1.1, 23.6, 0, 3.2, 0.85, 0.12)

  const baked = bake(g, arch)
  baked.castShadow = true
  baked.receiveShadow = true
  return root
}

/** 3. Straits Double-Deck Wooden Passenger Ferry (海峡复古木质客运轮渡 "海峡号") */
export function buildStraitFerry(parent: T.Object3D, arch: T.MeshStandardMaterial) {
  const root = group(parent)
  root.name = 'strait-ferry'
  const g = group(root)

  const hullNavy = 0x1d4b6e
  const hullRed = 0x9e3226
  const cream = 0xfaf0d8
  const teal = 0x26827c
  const wood = 0x7c4b28
  const brass = 0xe6af46

  // Lower hull + red waterline boot-top
  plankHull(g, [[-11, 2.56, 2.94], [-8, 2.48, 3.54], [5, 2.48, 3.56], [9, 2.6, 3.14],
    [11.8, 2.74, 2.06], [14, 2.98, 0]], hullRed, hullNavy, wood, cream)
  for (const side of [-1, 1]) {
    for (const x of [-6.6, 0.4, 6.1]) {
      ring(g, 0xb3472d, x, 5.86, side * 3.35, 0.48, 0.14, 5, 14)
      for (const y of [5.38, 6.34]) box(g, cream, x, y, side * 3.35, 0.3, 0.29, 0.3)
      ring(g, 0x35312e, x, 1.9, side * 3.58, 0.44, 0.16, 5, 12)
    }
    for (let i = 0; i < 8; i++) box(g, wood, -7 + 1.1 * i, 5.49, side * 1.98, 0.62, 0.68, 1.7)
    for (let j = 0; j < 3; j++) box(g, wood, -0.7, 5.32 + j * 0.38, side * 3.16, 15.8, 0.11, 0.13)
  }
  rod(g, brass, 0.08, [6, 7.9, 0], [6, 10.26, 0])
  finish(box(g, 0xffe8ad, 6, 10.3, 0, 0.4, 0.42, 0.4), 'lit')
  finish(box(g, cream, -0.6, 3.55, 0, 15.8, 2.35, 6.2), 'plaster')
  for (const s of [-1, 1]) {
    for (let wx = -6.4; wx <= 5.2; wx += 2.3) {
      finish(box(g, 0xffd46a, wx, 3.65, s * 3.16, 1.4, 1.1, 0.14), 'lit')
    }
  }
  // Upper open-air shaded passenger deck (classic Penang / Straits ferry silhouette!)
  finish(box(g, wood, -0.6, 4.95, 0, 16.4, 0.35, 6.6), 'wood')
  finish(box(g, teal, -0.8, 7.45, 0, 15.8, 0.38, 6.8), 'tile')
  for (const s of [-1, 1]) {
    for (let px = -7.8; px <= 6.4; px += 2.8) {
      box(g, cream, px, 6.15, s * 3.05, 0.22, 2.3, 0.22)
    }

  }
  // Raised forward wooden wheelhouse & brass-banded funnel
  finish(box(g, cream, 5.2, 6.5, 0, 3.4, 2.6, 4.0), 'plaster')
  finish(box(g, teal, 5.2, 7.95, 0, 3.9, 0.36, 4.4), 'tile')
  finish(box(g, 0xffdc78, 6.96, 6.75, 0, 0.14, 1.15, 2.8), 'lit')
  tube(g, hullRed, 1.4, 9.1, 0, 0.65, 0.72, 3.0, 10)
  tube(g, brass, 1.4, 9.75, 0, 0.72, 0.72, 0.45, 10)
  tube(g, 0x262e34, 1.4, 10.7, 0, 0.66, 0.66, 0.5, 10)

  const baked = bake(g, arch)
  baked.castShadow = true
  baked.receiveShadow = true
  return root
}

/** 4. Traditional Nanyang Tongkang Lighter Barge (南洋舯舡货驳) */
export function buildTongkangBarge(parent: T.Object3D, arch: T.MeshStandardMaterial) {
  const root = group(parent)
  root.name = 'tongkang-barge'
  const g = group(root)
  const hullDark = 0x4e2d1a
  const hullBody = 0x6f4326
  const hongtouRed = 0xa83828
  const bamboo = 0x8e6b3d
  const weave = 0xbfa06c
  const gold = 0xd6ae4e

  // Curved planked wooden barge hull (bow at +X)
  plankHull(
    g,
    [
      [-6.8, 2.05, 1.85],
      [-4.8, 1.82, 2.42],
      [0, 1.72, 2.52],
      [4.2, 1.9, 2.28],
      [6.4, 2.28, 1.48],
      [7.4, 2.65, 0],
    ],
    hullDark,
    hullBody,
    0x5c361f,
    0xc9a06a,
  )
  // Painted vermilion-red bow cheeks with small guardian eyes
  for (const s of [-1, 1]) {
    const prow: Point[] = [
      [4.2, 1.98, s * 2.3],
      [6.4, 2.36, s * 1.5],
      [7.4, 2.7, 0],
    ]
    ribbon(g, hongtouRed, prow, prow.map(([x, y, z]) => [x - 0.14, y - 1.32, z]), 'wood')
    tube(g, 0xf6ebd2, 5.4, 1.85, s * 1.96, 0.24, 0.24, 0.12, 8).rotation.x = PI / 2
    tube(g, 0x1e2228, 5.5, 1.85, s * 2.0, 0.12, 0.12, 0.12, 8).rotation.x = PI / 2
  }
  // Curved woven-rattan cargo hold canopy lofted with bamboo arched ribs
  const archPts = (x: number): Point[] =>
    Array.from({ length: 9 }, (_, i) => {
      const a = (PI * i) / 8
      return [x, 1.72 + sin(a) * 1.72, cos(a) * 2.15]
    })
  const xs = [-4.0, -2.0, 0, 2.0, 4.0]
  for (let i = 0; i < xs.length; i++) {
    const pts = archPts(xs[i])
    if (i > 0) ribbon(g, i % 2 ? weave : 0xb2915c, archPts(xs[i - 1]), pts, 'wood')
    for (let k = 1; k < pts.length; k++) rod(g, bamboo, 0.055, pts[k - 1], pts[k])
  }
  // Dark shadowed cargo opening inside ends of woven canopy + recessed spice cargo crates
  for (const ex of [-4.0, 4.0]) {
    box(g, 0x2f2118, ex, 2.3, 0, 0.16, 1.25, 3.0)
  }
  finish(box(g, 0x8e5f34, 4.55, 2.28, -0.7, 1.25, 0.85, 1.2), 'wood')
  oval(g, 0xc7a876, 4.55, 2.18, 0.8, 0.72, 0.42, 0.56, 6)
  oval(g, 0xb89660, 4.95, 2.48, 0.45, 0.58, 0.36, 0.48, 6)
  // Stern tiller oar, coaming, bollard & warm amber stern lantern
  rod(g, hullDark, 0.08, [-7.1, 1.9, 0], [-4.8, 2.45, 0.2])
  tube(g, hullDark, -5.6, 2.25, -1.25, 0.14, 0.16, 0.75, 6)
  box(g, gold, -5.6, 2.75, -1.25, 0.38, 0.16, 0.38)
  finish(box(g, 0xffd066, -5.6, 2.45, -1.25, 0.32, 0.48, 0.32), 'lit')
  const baked = bake(g, arch)
  baked.castShadow = baked.receiveShadow = true
  return root
}

/** 5. Indonesian/Malay Jukung Outrigger Canoe with Crab-Claw Sail (双翼浮木蟹爪帆独木舟) */
export function buildJukungOutrigger(parent: T.Object3D, arch: T.MeshStandardMaterial, hullColor = 0xe8f0f2, sailColor = 0xfff0d2) {
  const root = group(parent)
  const g = group(root)
  root.name = 'jukung-outrigger'
  const bamboo = 0xb88b4a
  const lashing = 0x452b1a
  const accent = 0xb8422c

  // Slender double-ended dugout canoe hull with sweeping upturned Balinese bow/stern
  plankHull(
    g,
    [
      [-5.2, 1.15, 0],
      [-3.8, 0.85, 0.52],
      [-1.8, 0.72, 0.76],
      [0.4, 0.72, 0.78],
      [2.8, 0.82, 0.58],
      [4.4, 1.08, 0.24],
      [5.5, 1.48, 0],
    ],
    0x2c424c,
    hullColor,
    accent,
    0xd8a846,
  )
  // Painted Balinese bird-head prow finial (+X) & slender wooden stern fin
  taperRod(g, accent, 0.2, 0.08, [4.6, 1.12, 0], [5.85, 1.82, 0], 6)
  oval(g, 0xf2e4c2, 5.55, 1.72, 0, 0.28, 0.22, 0.2, 6)
  // Twin lateral bamboo outrigger floats (katir) with curved cross-beams (baris) & lashing blocks
  for (const s of [-1, 1]) {
    const katirPts: Point[] = [
      [-3.6, 0.34, s * 2.55],
      [-2.2, 0.16, s * 2.55],
      [2.2, 0.16, s * 2.55],
      [3.6, 0.38, s * 2.55],
    ]
    for (let i = 1; i < katirPts.length; i++) taperRod(g, bamboo, 0.14, 0.14, katirPts[i - 1], katirPts[i], 6)
    for (const bx of [-1.4, 1.35]) {
      rod(g, lashing, 0.085, [bx, 0.78, s * 0.62], [bx, 0.72, s * 1.92])
      rod(g, lashing, 0.075, [bx, 0.72, s * 1.92], [bx, 0.22, s * 2.55])
      box(g, lashing, bx, 0.24, s * 2.55, 0.24, 0.2, 0.24)
    }
  }
  // Curved mast, bamboo yard/boom spars & billowing lofted Crab-Claw Sail (canvasSail)
  const mastTop: Point = [0.25, 6.2, 0]
  const tack: Point = [2.65, 1.35, 0]
  const peak: Point = [-2.65, 6.65, 0.36]
  const clew: Point = [-3.15, 2.05, 0.58]
  taperRod(g, lashing, 0.11, 0.06, [0.4, 0.55, 0], mastTop, 6)
  taperRod(g, bamboo, 0.09, 0.045, tack, peak, 5)
  taperRod(g, bamboo, 0.09, 0.045, tack, clew, 5)
  canvasSail(g, sailColor, [clew, tack], [peak, tack], 0.55)
  rod(g, lashing, 0.035, mastTop, [-1.0, 4.1, 0.15])
  const baked = bake(g, arch)
  baked.castShadow = baked.receiveShadow = true
  return root
}

/** 6. Wooden Sampan (木质舢板, static or gently bobbing near Clan Jetties & harbors) */
export function addSampan(parent: T.Object3D, x: number, y: number, z: number, yaw: number, canopy = false) {
  const s = group(parent, x, y, z)
  s.rotation.y = yaw
  const wood = 0x764c2c
  const darkWood = 0x4b2e1b
  const trimRed = 0x9c3d2e
  // Tapered double-ended hull with recessed cockpit deck & thwarts
  plankHull(
    s,
    [
      [-3.1, 0.85, 0.2],
      [-2.1, 0.65, 0.84],
      [0, 0.58, 1.02],
      [2.0, 0.66, 0.8],
      [3.35, 1.02, 0],
    ],
    darkWood,
    wood,
    trimRed,
    0xc9a06a,
  )
  // Cross seating thwarts & dark bottom bilge boards
  box(s, darkWood, 0, 0.34, 0, 4.2, 0.08, 1.2)
  for (const tx of [-1.5, 0.2, 1.6]) box(s, 0xa87646, tx, 0.64, 0, 0.42, 0.1, 1.64)
  // Optional woven bamboo arched sun-hood with ribs
  if (canopy) {
    const hoodPts = (hx: number): Point[] =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (PI * i) / 6
        return [hx, 0.68 + sin(a) * 0.92, cos(a) * 0.94]
      })
    for (let i = 0; i < 3; i++) {
      const x0 = -1.6 + i * 1.1
      const x1 = x0 + 1.1
      ribbon(s, 0xb89660, hoodPts(x0), hoodPts(x1), 'wood')
      const rib = hoodPts(x0)
      for (let k = 1; k < rib.length; k++) rod(s, darkWood, 0.035, rib[k - 1], rib[k])
    }
  }
  // Stern sculling oar (yuloh) resting over the quarter
  rod(s, 0x8f6238, 0.045, [-3.4, 0.78, 0.35], [-1.3, 0.82, 0.12])
  box(s, 0x8f6238, -3.55, 0.7, 0.4, 0.58, 0.06, 0.18).rotation.z = 0.2
  return s
}

export type ShippingFleet = {
  wakeBoats: T.Object3D[]
  pinisi: T.Group
  junk: T.Group
  animate: (t: number) => void
}

export function buildChapter3Shipping(
  parent: T.Object3D,
  arch: T.MeshStandardMaterial,
  wavers: Waver[],
): ShippingFleet {
  const pinisi = buildPinisiSchooner(parent, arch, wavers)
  const junk = buildRedHeadJunk(parent, arch)
  const ferryA = buildStraitFerry(parent, arch)
  const ferryB = buildStraitFerry(parent, arch)

  // Two harbor Tongkang barges shuttling between Shophouse Quay and Clan Jetties
  const bargeA = buildTongkangBarge(parent, arch)
  const bargeB = buildTongkangBarge(parent, arch)

  // Local cruising Jukung outrigger canoes in the Karst Lagoon, Kelong & Volcano Bays
  const jukungConfigs: { cx: number; cz: number; rx: number; rz: number; speed: number; phase: number; hull: number; sail: number }[] = [
    { cx: -48, cz: -1650, rx: 26, rz: 38, speed: 0.16, phase: 0.4, hull: 0xf4f7f8, sail: 0xffe8b8 },
    { cx: 340, cz: -1940, rx: 78, rz: 66, speed: -0.14, phase: 2.1, hull: 0x26828a, sail: 0xfff2d6 },
    { cx: 332, cz: 1444, rx: 39, rz: 31, speed: 0.15, phase: 1.0, hull: 0xf2e4c4, sail: 0xffd2a8 },
    { cx: -1122, cz: 162, rx: 47, rz: 43, speed: -0.17, phase: 3.4, hull: 0x2a668a, sail: 0xfff4da },
  ]
  const jukungs = jukungConfigs.map((cfg) => ({
    cfg,
    mesh: buildJukungOutrigger(parent, arch, cfg.hull, cfg.sail),
  }))

  // Wake boats passed into createWater: indices 0 & 1 get large ocean wakes (17.5m), indices 2..5 get medium wakes
  const wakeBoats: T.Object3D[] = [pinisi, junk, ferryA, ferryB, bargeA, bargeB]

  function animate(t: number) {
    // 1. Pinisi Schooner (main loop)
    const p = sampleSeaRoute('pinisi', t)
    pinisi.position.set(p.x, 0.12 * sin(t * 1.4), p.z)
    pinisi.rotation.set(0.025 * sin(t * 1.2), p.yaw, 0.02 * cos(t * 1.5))

    // 2. Red-Head Chinese Junk (east trade route)
    const j = sampleSeaRoute('junk', t + 28)
    junk.position.set(j.x, 0.12 * sin(t * 1.5 + 1.1), j.z)
    junk.rotation.set(0.028 * cos(t * 1.3), j.yaw, 0.02 * sin(t * 1.4))

    // 3. Two opposing Straits Ferries (south volcano bay route)
    const fA = sampleSeaRoute('ferry', t)
    ferryA.position.set(fA.x, 0.09 * sin(t * 1.7), fA.z)
    ferryA.rotation.set(0.02 * sin(t * 1.5), fA.yaw, 0.015 * cos(t * 1.6))

    const fB = sampleSeaRoute('ferry', t + ferryRoute.cycle * 0.5)
    ferryB.position.set(fB.x, 0.09 * sin(t * 1.7 + 2.2), fB.z)
    ferryB.rotation.set(0.02 * cos(t * 1.5), fB.yaw, 0.015 * sin(t * 1.6))

    // 4. Local Harbor Tongkang barges gentle shuttle near Clan Jetties & Main Harbor
    const a1 = t * 0.11
    bargeA.position.set(95 + 68 * cos(a1), 0.08 * sin(t * 1.8), 115 + 32 * sin(a1))
    bargeA.rotation.y = atan2(-32 * cos(a1), -68 * sin(a1))

    const a2 = -t * 0.09 + 1.8
    bargeB.position.set(165 + 43 * cos(a2), 0.08 * sin(t * 1.9 + 1), -83 + 32 * sin(a2))
    bargeB.rotation.y = atan2(32 * cos(a2), 43 * sin(a2))

    // 5. Jukung outrigger canoes circling lagoons & coastal coves
    for (const { cfg, mesh } of jukungs) {
      const a = t * cfg.speed + cfg.phase
      const dx = -cfg.rx * sin(a) * cfg.speed
      const dz = cfg.rz * cos(a) * cfg.speed
      mesh.position.set(cfg.cx + cfg.rx * cos(a), 0.07 * sin(t * 2.1 + cfg.phase), cfg.cz + cfg.rz * sin(a))
      mesh.rotation.set(0.03 * sin(t * 2.0 + cfg.phase), atan2(-dz, dx), 0.025 * cos(t * 1.7))
    }
  }

  // Initialize starting pose at t = 0
  animate(0)
  return { wakeBoats, pinisi, junk, animate }
}
