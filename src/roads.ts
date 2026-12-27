import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import type { TrailStyle } from './trails'

// Survey points are [east, south, finished grade]. A span starts at the
// flagged abutment and ends at the next point, always on a straight tangent.
type Control = [number, number, number, 'span'?]
type Route = { style: TrailStyle; width: number; points: Control[] }
export type RoadSample = { x: number; y: number; z: number; bridge: boolean; approach: number }
export type Road = { style: TrailStyle; width: number; stations: RoadSample[] }

function survey({ style, width, points }: Route): Road {
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  const stations: RoadSample[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [x, z, y, flag] = points[i]
    const [u, v, h] = points[i + 1]
    const length = Math.hypot(u - x, v - z)
    const n = Math.ceil(length / 3)
    const start = stations.length
    let arc = 0
    for (let k = 0; k < n; k++) {
      const t = k / n
      const p = curve.getPoint((i + t) / (points.length - 1))
      const bridge = flag === 'span'
      if (!bridge && k > 0) {
        const last = stations[stations.length - 1]
        arc += Math.hypot(p.x - last.x, p.z - last.z)
      }
      stations.push({
        x: bridge ? x + (u - x) * t : p.x,
        z: bridge ? z + (v - z) * t : p.z,
        y: bridge ? y + (h - y) * t : arc,
        bridge,
        approach: bridge ? Math.min(t, 1 - t) * length : 0,
      })
    }
    // Catmull-Rom slows down near hairpins. Distribute the rise by distance.
    if (flag !== 'span') {
      const last = stations[stations.length - 1]
      arc += Math.hypot(u - last.x, v - last.z)
      for (let j = start; j < stations.length; j++)
        stations[j].y = y + (h - y) * stations[j].y / arc
    }
  }
  const [x, z, y] = points[points.length - 1]
  stations.push({ x, y, z, bridge: false, approach: 0 })
  // Ease grade breaks on the approaches while leaving bridge decks planar.
  for (let pass = 0; pass < 6; pass++) {
    const levels = stations.map(p => p.y)
    for (let i = 1; i < stations.length - 1; i++) {
      if (!stations[i].bridge && !stations[i - 1].bridge)
        stations[i].y = (levels[i - 1] + levels[i] * 2 + levels[i + 1]) / 4
    }
  }
  return { style, width, stations }
}

// Index the narrow road corridors once. Terrain and collision queries outside
// them stay independent of road length, including the flight loop.
function network(routes: Route[]) {
  const roads = routes.map(survey)
  const hasFork = roads.some(r => r.style === 'moon')
  type Segment = { start: RoadSample; end: RoadSample; dx: number; dz: number; invLength2: number }
  const cells = new Map<number, Segment[]>()
  const cell = (x: number) => Math.floor(x / 32)
  const key = (x: number, z: number) => cell(x) * 512 + cell(z)
  for (const { stations } of roads) for (let k = 1; k < stations.length; k++) {
    const start = stations[k - 1], end = stations[k]
    const dx = end.x - start.x, dz = end.z - start.z
    const segment = { start, end, dx, dz, invLength2: 1 / (dx * dx + dz * dz) }
    // Include both ends when a segment straddles a cell boundary.
    for (let i = cell(Math.min(start.x, end.x)) - 1; i <= cell(Math.max(start.x, end.x)) + 1; i++) {
      for (let j = cell(Math.min(start.z, end.z)) - 1; j <= cell(Math.max(start.z, end.z)) + 1; j++) {
        const id = i * 512 + j
        const list = cells.get(id)
        if (list) list.push(segment)
        else cells.set(id, [segment])
      }
    }
  }
  function project(s: Segment, x: number, z: number) {
    return MathUtils.clamp(((x - s.start.x) * s.dx + (z - s.start.z) * s.dz) * s.invLength2, 0, 1)
  }
  function distanceSquared(s: Segment, x: number, z: number, t: number) {
    return (x - s.start.x - t * s.dx) ** 2 + (z - s.start.z - t * s.dz) ** 2
  }
  function near(x: number, z: number, radius: number) {
    if (hasFork && Math.hypot(x - moonFork.x, z - moonFork.z) < moonFork.radius + radius) return true
    return cells.get(key(x, z))?.some(s => distanceSquared(s, x, z, project(s, x, z)) < radius * radius) ?? false
  }
  function grade(x: number, z: number, natural: number) {
    if (hasFork && Math.abs(z - moonFork.z) < 44) {
      const d = Math.hypot(x - moonFork.x, z - moonFork.z)
      natural = MathUtils.lerp(moonFork.y - 0.48, natural, MathUtils.smoothstep(d, moonFork.radius + 6, 44))
    }
    const list = cells.get(key(x, z))
    if (!list) return natural
    let nearest: Segment | undefined, fraction = 0
    let distance2 = 32 * 32
    for (const p of list) {
      const t = project(p, x, z)
      const d = distanceSquared(p, x, z, t)
      if (d < distance2) {
        nearest = p
        fraction = t
        distance2 = d
      }
    }
    if (!nearest) return natural
    const d = Math.sqrt(distance2)
    // Cut a bench wide enough for both verges on the 10 m triangular grid.
    // At the abutment the fill tapers away, keeping the original ravine.
    const { start, end } = nearest
    const open = MathUtils.smoothstep(MathUtils.lerp(start.approach, end.approach, fraction), 2, 17)
    const bed = MathUtils.lerp(start.y, end.y, fraction) - (hasFork && z > 980 ? 0.48 : 0.84)
    const target = MathUtils.lerp(bed, Math.min(natural, bed - 3), open)
    return MathUtils.lerp(target, natural, MathUtils.smoothstep(d, 13, 32))
  }
  return { roads, grade, near }
}

export const valleyRoads = network([
  { style: 'country', width: 5.6, points: [
    [228,122,25], [269,119,29], [303,88,35], [329,35,41], [335,-44,51],
    [355,-68,56], [380,-49,61], [395,32,71], [412,97,80], [444,121,86],
    [470,99,91], [464,26,100], [478,-38,109], [511,-55,114], [537,-32,119],
    [550,26,127], [582,56,133],
  ] },
])

export const moonFork = { x: 0, z: 1430, y: 30, radius: 15 }
const gate = (angle: number): Control => [
  moonFork.radius * Math.sin(angle), moonFork.z + moonFork.radius * Math.cos(angle), moonFork.y,
]
const westGate = gate(-Math.PI / 3), northGate = gate(Math.PI), eastGate = gate(Math.PI / 3)

export const mirrorRoads = network([
  // The airport road crosses the wind gorge on its original axis. The second
  // viaduct links the two basalt shelves above the low centre of the plateau.
  { style: 'basalt', width: 7, points: [
    [-1696,-63,114.5], [-1692,-32,110], [-1666,24,103,'span'], [-1646,210,97],
    [-1640,247,92], [-1674,282,86], [-1662,318,81], [-1618,360,78.6],
    [-1550,402,78.6], [-1498,387,78.6], [-1466,356,78.6],
  ] },
  { style: 'basalt', width: 6.8, points: [
    [-1696,-63,114.5], [-1634,-78,117], [-1582,-118,115], [-1560,-159,108],
    [-1496,-180,98], [-1440,-157,90], [-1396,-115,82], [-1360,-106,80,'span'],
    [-994,-106,77], [-962,-107,76], [-927,-147,70], [-914,-184,64],
    [-892,-212,59], [-866,-182,54], [-883,-55,37], [-879,65,22],
    [-855,84,18], [-841,57,14], [-842,-12,8], [-816,-37,5.3],
  ] },
  // Wadi: wind around the dune crests and stay on the dry side of the oasis.
  { style: 'desert', width: 7.4, points: [
    [150,-1931,5.5], [144,-1900,8], [108,-1865,14], [124,-1841,19],
    [208,-1852,30], [239,-1820,36], [213,-1788,41], [138,-1761,48],
    [86,-1700,47], [102,-1650,48], [79,-1590,43], [9,-1534,34],
    [0,-1420,33.6], [10,-1310,34], [-29,-1200,31], [-95,-1138,35],
    [-112,-1095,39], [-75,-1030,45], [-55,-960,45],
  ] },
  { style: 'desert', width: 5.4, points: [
    [115,-1965,5.5], [104,-1954,5.5], [108,-1924,5.6], [150,-1931,5.5],
  ] },
  { style: 'desert', width: 5.4, points: [
    [150,-1931,5.5], [185,-1924,5.65], [191,-1940,5.72], [191,-1965,5.84],
    [210,-1965,7.73], [300,-1965,17.18],
  ] },
  // The south shore lies below the citadel. Keep the lakeside
  // carriageway low; only the submerged southern inlet needs a causeway.
  { style: 'moon', width: 6.4, points: [
    [-246,1852,10], [-238,1892,12], [-201,1964,15,'span'],
    [-54,2044,16], [12,2047,18], [116,2019,19], [189,1974,17],
    [246,1920,16], [278,1858,19], [326,1801,30],
  ] },
  // Three radial approaches terminate on the edges of one shared, level apron.
  { style: 'moon', width: 6, points: [
    [-246,1705,10], [-251,1678,13], [-229,1630,17], [-194,1586,18],
    [-133,1524,21], [-78,1482,26], [-32,1448,30], westGate,
  ] },
  { style: 'moon', width: 6, points: [
    northGate, [0,1394,30], [-18,1343,32], [-42,1280,38],
    [-39,1192,43], [-52,1142,42], [-98,1090,37], [-85,1042,34], [-32,1020,31],
  ] },
  { style: 'moon', width: 6, points: [
    [326,1715,29], [304,1667,25], [249,1602,22], [177,1545,21],
    [112,1507,24], [68,1472,28], [32,1448,30], eastGate,
  ] },
  // The vineyard switchbacks replace a disconnected row of stone slabs.
  { style: 'country', width: 5.4, points: [
    [1124,-148,5.4], [1150,-166,10], [1216,-171,19], [1254,-187,24],
    [1223,-207,29], [1129,-206,41], [1111,-226,44], [1135,-240,47],
    [1184,-241,52.5],
  ] },
  { style: 'country', width: 4.4, points: [
    [1184,-241,52.5], [1216,-246,49], [1240,-240,46],
  ] },
  { style: 'country', width: 5.8, points: [
    [1132,211,10.4], [1161,227,14], [1174,303,26], [1154,381,38],
    [1174,406,43], [1202,384,48], [1219,261,66], [1217,208,73],
    [1241,189,77], [1266,215,82], [1275,311,96], [1305,343,101],
    [1328,321,104], [1323,271,100], [1314,245,98],
  ] },
])
