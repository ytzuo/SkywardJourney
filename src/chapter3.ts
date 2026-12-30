import { finishGrounding } from './grounding'
import { shrubBelt } from './scrub'
import { crown, frond } from './trees'
import { meadow } from './planting'
import { prepareGroves } from './groves'
import { reliefNormals } from './relief'
import * as T from 'three'
import { climate } from './climate'
import { createWater } from './water'
import { architecture, archipelagoGround } from './surfaces'
import { group, oval, tube, taperRod, bake, tau } from './shapes'
import { animateWavers, type Waver } from './people'
import { createThermals, type ThermalSite } from './effects'
import {
  fieldCoordinate, farmMask, streamDistance, quarters, quarterEdge, hamlets, detailedCell, terrainSample, portTerrace,
  ch3Extent,
  ch3Ground,
  ch3SurfaceHeight,
  ch3VertexColor,
  ch3VolcanoLakes,
} from './chapter3_terrain'
import { buildChapter3Landmarks } from './chapter3_landmarks'
import type { PhenomenaLevels } from './music'

const { sin, cos, abs, max, hypot } = Math

export const ch3ThermalSites: ThermalSite[] = [
  { x: -165, yMin: 38, yMax: 268, z: 295, radius: 48 }, // Southwest Strait -> Bagan Balloon Flotilla elevator
  { x: 245, yMin: 38, yMax: 270, z: -215, radius: 48 }, // Northeast Strait -> Giant Dragon & Wau Kites elevator
  { x: -245, yMin: 62, yMax: 268, z: 1525, radius: 52 }, // Mount Bromo active volcanic geothermal lift!
  { x: 0, yMin: 68, yMax: 240, z: 1820, radius: 48 }, // Kelimutu Tricolor Lakes summit updraft
  { x: 280, yMin: 28, yMax: 205, z: 1470, radius: 42 }, // Padar Tricolor Bays coastal lift
  { x: 0, yMin: 28, yMax: 215, z: -1580, radius: 46 }, // North Emerald Karst Star Lagoon updraft
  { x: -290, yMin: 32, yMax: 200, z: -1240, radius: 42 }, // Broken Beach Sea Arch approach breeze
  { x: 340, yMin: 24, yMax: 195, z: -1860, radius: 44 }, // Offshore Kelong sea breeze
  { x: 1640, yMin: 36, yMax: 225, z: -30, radius: 46 }, // East Mirror Rice Terraces valley lift
  { x: -1580, yMin: 42, yMax: 230, z: -40, radius: 46 }, // West Kek Lok Si Sacred Ridge updraft
  { x: -320, yMin: 46, yMax: 215, z: -15, radius: 44 }, // Main Island Penang Hill ridge lift
]

/** Instanced curved tropical coconut palm with ringed trunk, coconuts & 9 multi-segment pinnate fronds */
function buildCoconutPalmGeo() {
  const g = new T.Group()
  const bark1 = 0x7b5030
  const bark2 = 0x91633d
  const barkRing = 0x623d23
  const frondA = 0x2f7446
  const frondB = 0x528d3e
  const ribCol = 0x6b9446
  tube(g, barkRing, 0, 0.35, 0, 0.62, 0.92, 0.9, 6)
  const segs: [number[], number[], number, number][] = [
    [[0, 0.6, 0], [0.35, 3.2, 0.08], 0.56, 0.44],
    [[0.35, 3.1, 0.08], [1.0, 5.8, 0.14], 0.44, 0.35],
    [[1.0, 5.7, 0.14], [1.75, 8.3, 0.08], 0.35, 0.27],
    [[1.75, 8.2, 0.08], [2.35, 10.6, 0], 0.27, 0.2],
  ]
  segs.forEach(([a, b, r0, r1], idx) => {
    taperRod(g, idx % 2 ? bark2 : bark1, r0, r1, a, b, 6)
    const mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]
    tube(g, barkRing, mid[0], mid[1], mid[2], (r0 + r1) * 0.52, (r0 + r1) * 0.55, 0.22, 6)
  })
  for (let c = 0; c < 5; c++) {
    const a = (c * tau) / 5 + 0.3
    oval(g, c % 2 ? 0x5a361a : 0x6a5228, 2.35 + 0.42 * cos(a), 10.12 - (c % 2) * 0.18, 0.42 * sin(a), 0.3, 0.36, 0.3, 5)
  }
  for (let k = 0; k < 9; k++) {
    const a = (k * tau) / 9 + (k % 2) * 0.08
    const lower = k % 2 === 1
    const fg = new T.Group()
    fg.position.set(2.35, lower ? 10.52 : 10.82, 0)
    fg.rotation.y = a
    g.add(fg)
    const col = lower ? frondA : frondB
    const droop = lower ? -0.18 : 0.22
    frond(fg,col,5.12,.53+droop)
  }
  tube(g, ribCol, 2.35, 11.4, 0, 0.06, 0.24, 1.4, 5)
  return bake(g).geometry
}

/** Instanced lush Southeast Asian banyan / rainforest broadleaf tree with buttress & aerial roots */
function buildRainforestTreeGeo() {
  const g = new T.Group()
  const bark = 0x4f3522
  const rootCol = 0x422b1b
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + 0.3
    taperRod(g, rootCol, 0.34, 0.16, [cos(a) * 1.65, -0.3, sin(a) * 1.65], [cos(a) * 0.32, 1.9, sin(a) * 0.32], 5)
  }
  taperRod(g, bark, 0.78, 0.48, [0, 0, 0], [0.22, 3.5, -0.1], 6)
  const boughs: [number[], number[], number, number][] = [
    [[0.2, 3.1, -0.08], [2.75, 5.5, 1.2], 0.34, 0.15],
    [[0.2, 3.2, -0.08], [-2.55, 5.3, 1.0], 0.32, 0.14],
    [[0.2, 3.3, -0.08], [0.2, 5.8, -2.5], 0.3, 0.14],
    [[0.15, 3.4, -0.05], [-1.3, 5.6, -1.8], 0.24, 0.11],
  ]
  for (const [a, b, r0, r1] of boughs) taperRod(g, bark, r0, r1, a, b, 5)
  for (const [ax, ay, az] of [
    [2.1, 4.9, 0.9],
    [-2.0, 4.8, 0.8],
    [0.15, 5.1, -2.0],
  ]) {
    taperRod(g, 0x5c422c, 0.05, 0.07, [ax, ay, az], [ax * 1.04, 0.0, az * 1.04], 4)
  }
  const clusters: [number, number, number, number, number, number, number][] = [
    [2.75, 5.7, 1.2, 2.75, 1.22, 2.55, 0x1f522f],
    [-2.55, 5.5, 1.0, 2.65, 1.18, 2.45, 0x245d35],
    [0.2, 6.0, -2.5, 2.7, 1.22, 2.45, 0x1e4c2c],
    [-1.4, 5.9, -1.6, 2.15, 1.05, 2.0, 0x2a6638],
    [0.1, 6.95, 0.1, 3.25, 1.4, 3.0, 0x32713c],
    [1.35, 7.65, -0.5, 2.25, 1.08, 2.15, 0x458042],
    [-1.25, 7.55, 0.7, 2.1, 1.02, 1.98, 0x3e783f],
    [0.2, 8.15, 0.1, 1.85, 0.88, 1.75, 0x528d48],
  ]
  clusters.forEach(([x, y, z, rx, ry, rz, col], idx) => {
    crown(g, col, x, y, z, rx, ry, rz, idx * 1.1, 0.08)
  })
  return bake(g).geometry
}

/** Instanced coastal tropical mangrove with 10 arching prop roots & dense crown */
function buildMangroveGeo() {
  const g = new T.Group()
  const rootCol = 0x583c26
  taperRod(g, rootCol, 0.34, 0.22, [0, 0.6, 0], [0, 3.0, 0], 5)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10 + (i % 2) * 0.12
    const rad = i % 2 ? 2.15 : 1.55
    const midY = i % 2 ? 1.5 : 1.15
    const mid: [number, number, number] = [cos(a) * rad * 0.68, midY, sin(a) * rad * 0.68]
    taperRod(g, rootCol, 0.16, 0.11, [cos(a) * rad, -1.65, sin(a) * rad], mid, 4)
    taperRod(g, rootCol, 0.11, 0.13, mid, [cos(a) * 0.28, 2.15, sin(a) * 0.28], 4)
  }
  crown(g, 0x225a36, 0, 3.6, 0, 2.75, 1.32, 2.55, 0.4, 0.08)
  crown(g, 0x327042, 1.35, 4.15, 0.85, 1.85, 0.98, 1.78, 1.5, -0.06)
  crown(g, 0x2a663d, -1.25, 3.95, -0.9, 1.78, 0.95, 1.72, 2.2, 0.06)
  crown(g, 0x3d7d48, 0.1, 4.45, -0.1, 1.65, 0.82, 1.55, 0.9, 0.04)
  return bake(g).geometry
}

/** Instanced Nanyang flowering courtyard tree (frangipani / muted bougainvillea & flame tree) */
function buildFloweringTropicalGeo() {
  const g = new T.Group()
  const bark = 0x5c4636
  taperRod(g, bark, 0.42, 0.24, [0, 0, 0], [0.16, 2.6, -0.08], 5)
  const limbs: [number[], number[]][] = [
    [[0.14, 2.4, -0.06], [1.9, 4.1, 0.9]],
    [[0.14, 2.45, -0.06], [-1.75, 4.25, 0.8]],
    [[0.14, 2.5, -0.06], [0.15, 4.45, -1.7]],
  ]
  for (const [a, b] of limbs) taperRod(g, bark, 0.2, 0.09, a, b, 4)
  crown(g, 0x356e40, 1.8, 4.35, 0.9, 1.65, 0.85, 1.55, 0.4, 0.1)
  crown(g, 0x3b7644, -1.7, 4.4, 0.75, 1.6, 0.82, 1.5, 1.2, -0.08)
  crown(g, 0x2f643a, 0.15, 4.65, -1.65, 1.55, 0.82, 1.48, 2.1, 0.05)
  crown(g, 0x458049, 0.05, 5.15, 0.1, 1.85, 0.88, 1.75, 0.8, 0.04)
  crown(g, 0xe8d9a8, 2.05, 4.95, 1.05, 0.72, 0.42, 0.68, 0.5, 0.06)
  crown(g, 0xc86c58, -1.65, 5.05, 0.85, 0.68, 0.4, 0.65, 1.4, -0.08)
  crown(g, 0xe6d6a2, 0.2, 5.65, -0.15, 0.85, 0.44, 0.78, 2.2, 0.05)
  crown(g, 0xc9745e, 0.25, 5.2, -1.8, 0.64, 0.38, 0.62, 0.9, 0.06)
  return bake(g).geometry
}

export function createChapter3World(scene: T.Scene) {
  let state = 9417
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }

  // allowAurora = false: Equatorial Southeast Asian Archipelago never displays polar aurora!
  const weather = climate(scene, ch3Extent, false, 'islands')
  const { uniforms, foliage } = weather
  const extent = ch3Extent
  const cells = extent / 5
  let fineCells = 0
  for (let x = -extent; x < extent; x += 10)
    for (let z = -extent; z < extent; z += 10) if (detailedCell(x,z)) fineCells++
  const capacity = 18 * (cells * cells + 4 * cells + 15 * fineCells)
  const pos = new Float32Array(capacity)
  const rgb = new Float32Array(capacity)
  let cursor = 0
  const color = new T.Color()

  const heights = new Float32Array((cells + 1) ** 2)
  for (let i = 0; i <= cells; i++) {
    for (let j = 0; j <= cells; j++) {
      heights[i * (cells + 1) + j] = ch3Ground(j * 10 - extent, i * 10 - extent)
    }
  }
  const land = (x: number, z: number) => [
    x,
    heights[((z + extent) / 10) * (cells + 1) + (x + extent) / 10],
    z,
  ]

  function face(a: number[], b: number[], c: number[]) {
    pos.set(a, cursor)
    pos.set(b, cursor + 3)
    pos.set(c, cursor + 6)
    ch3VertexColor(a[0], a[1], a[2], color).toArray(rgb, cursor)
    ch3VertexColor(b[0], b[1], b[2], color).toArray(rgb, cursor + 3)
    ch3VertexColor(c[0], c[1], c[2], color).toArray(rgb, cursor + 6)
    cursor += 9
  }

  const shadeTerrain = reliefNormals(heights, extent, terrainSample)
  const terrain = group(scene)
  const terrainMat = archipelagoGround(uniforms)
  const fieldMat = archipelagoGround(uniforms, true)
  let first = 0
  function flush() {
    if (cursor === first) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(pos.subarray(first, cursor), 3))
    geometry.setAttribute('color', new T.BufferAttribute(rgb.subarray(first, cursor), 3))
    shadeTerrain(geometry)
    const patch = new T.Mesh(geometry, terrainMat)
    geometry.computeBoundingBox()
    const bounds = geometry.boundingBox!
    if (bounds.max.x > 1414 && bounds.min.x < 1882 && bounds.max.z > -236 && bounds.min.z < 206) {
      const data = new Float32Array(cursor-first)
      for (let i=first;i<cursor;i+=3) {
        const x=pos[i], z=pos[i+2]
        const mask=farmMask(x,z)
        if (!mask) continue
        data[i-first]=fieldCoordinate(x,z)
        data[i-first+1]=mask
        data[i-first+2]=streamDistance(x,z)
      }
      geometry.setAttribute('farm',new T.BufferAttribute(data,3))
      patch.material = fieldMat
      patch.name = 'irrigated-paddies'
    }
    patch.receiveShadow = true
    terrain.add(patch)
    first = cursor
  }

  for (let ox = -extent; ox < extent; ox += 490) {
    for (let oz = -extent; oz < extent; oz += 490) {
      for (let x = ox; x < Math.min(ox + 490, extent); x += 10) {
        for (let z = oz; z < Math.min(oz + 490, extent); z += 10) {
          if (detailedCell(x,z)) {
            const grid: number[][] = []
            for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
              const u = x + i * 2.5, v = z + j * 2.5
              grid.push([u,terrainSample(u,v),v])
              if (i && j) {
                const k = grid.length - 1
                face(grid[k-6],grid[k-1],grid[k-5])
                face(grid[k-1],grid[k],grid[k-5])
              }
            }
            continue
          }
          const a = land(x, z),
            b = land(x + 10, z),
            c = land(x + 10, z + 10),
            d = land(x, z + 10)
          face(a, d, b)
          face(d, c, b)
        }
      }
      flush()
    }
  }

  // Underwater rim skirt extending smoothly beneath the open tropical horizon
  for (const sign of [-1, 1]) {
    for (const swap of [false, true]) {
      const rim = (u: number, outer: boolean) => {
        const v = sign * (outer ? extent + 530 : extent)
        const x = swap ? v : u,
          z = swap ? u : v
        return [x, outer ? -14 : ch3Ground(x, z), z]
      }
      for (let i = -extent; i < extent; i += 10) {
        const a = rim(i, false),
          b = rim(i + 10, false),
          c = rim(i + 10, true),
          d = rim(i, true)
        face(a, b, c)
        face(a, c, d)
      }
    }
  }
  flush()

  // ==========================================================================
  // Tropical Archipelago Instanced Vegetation (3 low-draw-call InstancedMeshes!)
  // ==========================================================================
  const dummy = new T.Object3D()
  const palmGeo = buildCoconutPalmGeo()
  const jungleGeo = buildRainforestTreeGeo()
  const mangroveGeo = buildMangroveGeo()
  const flowerGeo = buildFloweringTropicalGeo()

  // Keep vegetation cleanly off architectural plazas, dense urban quarters, craters, docks & steep cliffs
  function isClearForTree(x: number, z: number, h: number, maxSlope = 0.72) {
    if(quarters.some(site=>quarterEdge(site,x,z)<2))return false
    for (const site of hamlets)
      if (abs(x-site.x)<site.rx+6 && abs(z-site.z)<site.rz+6) return false
    // Center Expanded Nanyang Old Town, Peranakan Mansions, Khoo Kongsi & Penang Hill residential clusters
    if (abs(z) > 235 && abs(z) < (z < 0 ? 466 : 392) && abs(x - portTerrace(z)) < 94) return false
    if (x > -312 && x < -25 && abs(z) < 242) return false
    if (hypot(x + 125, z - 182) < 46) return false
    if (hypot(x - 225, z + 185) < 44) return false
    // West Kek Lok Si terraces, Candi Bentar plaza, Tanah Lot & Pilgrim Harbor Town
    if (x > -1605 && x < -1480 && abs(z+75-1.32*(x+1560))<14) return false
    if (x > -1400 && x < -1270 && z > -104 && z < 25 && (abs(z+94+0.39*(x+1286))<9 || abs(x+1360+0.376*(z+65))<9)) return false
    if (x > -1832 && x < -1595 && z > -148 && z < 32) return false
    if (x > -1505 && x < -1375 && z > -46 && z < 88) return false
    if (x > -1415 && x < -1260 && z > -365 && z < -90) return false
    if (hypot(x + 1225, z - 225) < 44) return false
    // East Malay village plateau, waterfall face & Riverside Trading Town
    if (x > 1672 && x < 1850 && z > 128 && z < 262) return false
    if (x > 1255 && x < 1415 && z > -230 && z < 185) return false
    if (x>1760 && x<1900 && abs(z+125)<18) return false
    // South Kelimutu craters, Bromo ash sea, Padar lookout & Coastal Fishing Town
    if (z>1040 && h>68) return false
    if (hypot(x + 245, z - 1525) < 178) return false
    for (const [lx, lz, lr] of ch3VolcanoLakes) {
      if (hypot(x - lx, z - lz) < lr * 1.15) return false
    }
    if (x > -75 && x < 230 && z > 1295 && z < 1434) return false
    // North dock & sea arch channel
    if (hypot(x + 65, z + 1376) < 50 || hypot(x-1265,z+25)<49 || hypot(x+1275,z+165)<49 || hypot(x-135,z-1305)<49) return false
    if (h < 1.2) return false
    // Prevent trees floating on steep karst limestone cliffs
    const gx = abs(ch3SurfaceHeight(x + 3, z) - ch3SurfaceHeight(x - 3, z)) / 6
    const gz = abs(ch3SurfaceHeight(x, z + 3) - ch3SurfaceHeight(x, z - 3)) / 6
    if (Math.max(gx, gz) > maxSlope) return false
    return true
  }

  // Island sampling boxes [cx, cz, rx, rz, palmTarget, jungleTarget]
  const islandBoxes: [number, number, number, number, number, number][] = [
    [-269, -38, 438, 500, 220, 470], // Center Main Island (Penang Hill)
    [0, -1650, 660, 493, 215, 345], // North Emerald Karst peaks
    [0, 1740, 710, 590, 204, 316], // South Volcano flanks
    [1680, 0, 563, 711, 285, 526], // East Rice Terraces & Jungle Valley
    [-1700, 0, 576, 687, 242, 475], // West Sacred Temple Island
  ]

  const palmMatrices: T.Matrix4[] = []
  const jungleMatrices: T.Matrix4[] = []
  const mangroveMatrices: T.Matrix4[] = []
  const flowerMatrices: T.Matrix4[] = []

  const curatedFlowers: [number, number, number][] = [
    [-156, -42, 1.05], [-156, 42, 1.1], [-244, -46, 1.15], [-244, 46, 1.0],
    [-162, -126, 0.92], [-162, 128, 0.95], [-242, -138, 1.0], [-240, 134, 0.98],
    [-1600, -24, 1.05], [-1600, -128, 1.05], [-1712, -26, 1.1], [-1712, -124, 1.05],
    [-1396, -24, 0.95], [-1396, 62, 0.95], [1676, 136, 1.05], [1846, 136, 1.05],
    [1676, 256, 0.98], [1846, 256, 0.98],
  ]
  for (const [fx, fz, fsc] of curatedFlowers) {
    const fh = ch3SurfaceHeight(fx, fz)
    if (fh < 2.0) continue
    dummy.position.set(fx, fh - 0.35, fz)
    dummy.rotation.set(0, random() * tau, 0)
    dummy.scale.setScalar(fsc)
    dummy.updateMatrix()
    flowerMatrices.push(dummy.matrix.clone())
  }

  for (const [cx, cz, rx, rz, palmGoal, jungleGoal] of islandBoxes) {
    let pCount = 0
    let jCount = 0
    for (let i = 0; i < (palmGoal + jungleGoal) * 6 && (pCount < palmGoal || jCount < jungleGoal); i++) {
      const x = cx + (random() - 0.5) * 2 * rx
      const z = cz + (random() - 0.5) * 2 * rz
      const h = ch3SurfaceHeight(x, z)
      // Coconut palms favor coastal sands, rice terrace bunds & mid-low elevations
      const isEastTerrace = cx > 1000 && hypot((x - 1630) / 230, (z + 15) / 205) < 1.0
      if (isEastTerrace || (z > 1040 && h > 68)) continue
      if (pCount < palmGoal && (h < 18 || random() < 0.09) && h < 66) {
        if (!isClearForTree(x, z, h, 0.88)) continue
        const grad = Math.max(
          abs(ch3SurfaceHeight(x + 2, z) - ch3SurfaceHeight(x - 2, z)),
          abs(ch3SurfaceHeight(x, z + 2) - ch3SurfaceHeight(x, z - 2)),
        ) / 4
        dummy.position.set(x, h - 0.85 - grad * 0.75, z)
        dummy.rotation.set(0, random() * tau, (random() - 0.5) * 0.14)
        dummy.scale.setScalar(0.85 + random() * 0.65)
        dummy.updateMatrix()
        palmMatrices.push(dummy.matrix.clone())
        pCount++
      } else if (jCount < jungleGoal && h >= 8 && h < 115 && !isEastTerrace) {
        if (!isClearForTree(x, z, h, 0.62)) continue
        const grad = Math.max(
          abs(ch3SurfaceHeight(x + 3, z) - ch3SurfaceHeight(x - 3, z)),
          abs(ch3SurfaceHeight(x, z + 3) - ch3SurfaceHeight(x, z - 3)),
        ) / 6
        dummy.position.set(x, h - 1.6 - grad * 1.6, z)
        dummy.rotation.set(0, random() * tau, 0)
        dummy.scale.setScalar(1.0 + random() * 0.95)
        dummy.updateMatrix()
        if (flowerMatrices.length < 180 && h < 72 && random() < 0.085) {
          flowerMatrices.push(dummy.matrix.clone())
        } else {
          jungleMatrices.push(dummy.matrix.clone())
        }
        jCount++
      }
    }
  }

  // Mixed lowland canopy with occasional emergent dipterocarps.
  // A jittered lattice fills the ridges missed by the random coastal samples.
  const crowns: T.Matrix4[] = []
  for (const [cx,cz,rx,rz] of islandBoxes) {
    for (let i = cx-rx-90; i < cx+rx+90; i += 13) {
      for (let j = cz-rz-90; j < cz+rz+90; j += 13) {
        const x = i + random()*10, z = j + random()*10
        const h = ch3SurfaceHeight(x,z)
        if (h < 8 || (z > 1040 && h > 65) || !isClearForTree(x,z,h,1.18)) continue
        if (hypot((x-1630)/230,(z+15)/205) < 1 || (x > -1380 && x < -1180 && z < -85 && z > -370)) continue
        if (random() < 0.16 + 0.14*sin(x/38)*cos(z/28)) continue
        const emergent = random() < 0.15
        const r = 0.69 + random()*0.64
        dummy.position.set(x,h-1.8,z)
        dummy.scale.set(r, emergent ? 1.42+r*0.55 : 0.4+r*0.52, r)
        dummy.rotation.set(0,random()*tau,0)
        dummy.updateMatrix()
        crowns.push(dummy.matrix.clone())
      }
    }
  }

  // Coastal mangroves tucked into shallow sheltered island shorelines (h in [-1.4, 1.4])
  for (let i = 0; i < 1600 && mangroveMatrices.length < 240; i++) {
    const boxSpec = islandBoxes[i % islandBoxes.length]
    const x = boxSpec[0] + (random() - 0.5) * 2 * boxSpec[2]
    const z = boxSpec[1] + (random() - 0.5) * 2 * boxSpec[3]
    const h = ch3SurfaceHeight(x, z)
    if (h < -1.4 || h > 1.35) continue
    // Keep harbors, piers & Clan Jetties unobstructed
    if (x > -140 && x < 210 && z > -165 && z < 320) continue
    if (hypot(x + 1275, z + 165) < 75 || hypot(x - 1265, z + 25) < 75) continue
    if (hypot(x + 65, z + 1355) < 75 || hypot(x - 135, z - 1305) < 75) continue
    dummy.position.set(x, 0.2, z)
    dummy.rotation.set(0, random() * tau, 0)
    dummy.scale.setScalar(0.95 + random() * 0.65)
    dummy.updateMatrix()
    mangroveMatrices.push(dummy.matrix.clone())
  }

  function addInstanced(geo: T.BufferGeometry, matrices: T.Matrix4[]) {
    if (!matrices.length) return
    const m = new T.InstancedMesh(geo, foliage, matrices.length)
    matrices.forEach((mat,i) => {
      m.setMatrixAt(i,mat)
      const v = 0.7 + (i * 0.618 % 1)*0.5
      m.setColorAt(i,new T.Color(v,0.55+v*0.46,1.2-v*0.31))
    })
    m.castShadow = m.receiveShadow = true
    scene.add(m)
  }
  const dipterocarp = new T.Group()
  // Keep a connected trunk and seven distinct crowns in the distance.
  const silhouette=group()
  taperRod(silhouette,0x634730,.84,.34,[0,-1,0],[0,14,0],5)
  taperRod(dipterocarp,0x634730,.94,.56,[0,-1,0],[.56,7,-.28],9)
  taperRod(dipterocarp,0x71533b,.57,.2,[.56,6.9,-.28],[-.9,14,.8],8)
  for(let i=0;i<7;i++){
    const a=i*2.4, r=4.55-i*.48
    const x=cos(a)*r,z=sin(a)*r,y=10.4+i*1.04
    const joint=[x*.67,y-2.15,z*.57]
    taperRod(dipterocarp,0x59412e,.34,.21,[.53-i*.18,6.85+i*.87,-.25+i*.13],joint,6)
    taperRod(dipterocarp,0x624733,.23,.08,joint,[x,y,z],5)
    const col=[0x235635,0x317143,0x396f37,0x488345,0x54883e,0x518039,0x689945][i]
    const canopy=new T.Mesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:col}))
    canopy.position.set(x,y,z)
    canopy.scale.set(4.4+.65*cos(i),2.77+.37*sin(a),4.1)
    canopy.rotation.set(.15,a,.24*sin(i))
    silhouette.add(canopy)
    crown(dipterocarp,col,x,y,z,4.15+.65*cos(i),2.65+.37*sin(a),3.95,a,.13*sin(i))
    if(i<4)taperRod(dipterocarp,0x614331,.41,.78,[.22,3,0],[x*.51,-.8,z*.51],6)
  }
  const rainforest=bake(dipterocarp).geometry
  const midRainforest=bake(silhouette).geometry
  const horizonSil=group()
  taperRod(horizonSil,0x634730,.85,.38,[0,-1,0],[0,12,0],4)
  for(const [hx,hy,hz,sx,sy,sz,col] of [
    [-1.4,12.2,0.6,5.8,3.6,5.2,0x317143],
    [1.8,14.0,-0.8,5.1,3.2,4.7,0x488345],
  ] as const){
    const puff=new T.Mesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:col}))
    puff.position.set(hx,hy,hz)
    puff.scale.set(sx,sy,sz)
    horizonSil.add(puff)
  }
  midRainforest.userData.distant=bake(horizonSil).geometry
  rainforest.userData.distant=midRainforest
  addInstanced(rainforest,crowns)
  addInstanced(palmGeo, palmMatrices)
  addInstanced(jungleGeo, jungleMatrices)
  addInstanced(mangroveGeo, mangroveMatrices)
  addInstanced(flowerGeo, flowerMatrices)

  // ==========================================================================
  // Tropical Trade-Wind Cumulus Clouds & Monsoon Cloud Sea
  // ==========================================================================
  const clouds = group(scene)
  const cloudsLow = group(scene)
  const wisps = group(scene)
  const lowCloudCenters: [number, number, number][] = []
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28 + 0.25
    const r = 460 + (i % 4) * 430
    const x = r * sin(a)
    const z = r * cos(a)
    const y = 202 + (i % 3) * 24
    for (let j = -2; j <= 2; j++) {
      const s = (3 - abs(j)) * 8.6
      oval(clouds, 0xfff9f0, x + j * 25, y + s * 0.35, z + cos(i + j) * 14, 24 + s * 0.55, s * 0.72, 26, 7)
    }
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20 + 0.5
    const r = 520 + (i % 3) * 480
    const x = r * sin(a)
    const z = r * cos(a)
    const y = 170 + (i % 3) * 18
    lowCloudCenters.push([x, y, z])
    for (let j = -2; j <= 2; j++) {
      const s = (3 - abs(j)) * 7.4
      oval(cloudsLow, 0xfffaf2, x + j * 24, y + s * 0.28, z + sin(i + j) * 14, 24 + s * 0.5, s * 0.58, 28, 7)
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4
    const tuft = group(wisps, 1240 * sin(a), 310 + 74 * sin(7 * a), 1240 * cos(a))
    tuft.rotation.y = a
    for (let j = -2; j <= 2; j++)
      oval(tuft, 0xfff6e6, j * 42, 6 * cos(j + i), j * 4, 80 - 12 * abs(j), 6 + 4 * cos(j), 26, 7)
  }
  for (const g of [clouds, cloudsLow, wisps]) {
    const cloud = bake(g)
    cloud.material = weather.cloudMaterial
  }

  // ==========================================================================
  // Landmarks, Ships, Tropical Water (with Live Ship Wakes!) & Thermals
  // ==========================================================================
  const arch = architecture(uniforms)
  const wavers: Waver[] = []
  const landmarks = buildChapter3Landmarks(scene, arch, foliage, ch3SurfaceHeight, wavers, uniforms)

  // Mode 2 = Maritime Southeast Asian Archipelago water (turquoise coral reefs + deep indigo straits + ship wakes!)
  const water = createWater(heights, uniforms, landmarks.wakeBoats, 2, ch3Extent)
  scene.add(water.surface)

  const thermals = createThermals(scene, ch3ThermalSites)

  // Subtle Rising Festive Sky Lanterns drifting over Nanyang Port & Kek Lok Si at dusk/night!
  const lanternCount = 120
  const lPos = new Float32Array(lanternCount * 3)
  const lSeed = new Float32Array(lanternCount)
  for (let i = 0; i < lanternCount; i++) {
    const west = i >= 80
    const cx = west ? -1680 : -95
    const cz = west ? -55 : 40
    const a = (i * 2.39996) % tau
    const r = 25 + (i % 16) * 14
    lPos[i * 3] = cx + cos(a) * r
    lPos[i * 3 + 1] = 18 + (i % 12) * 10
    lPos[i * 3 + 2] = cz + sin(a) * r
    lSeed[i] = i * 0.47
  }
  const lanternGeo = new T.BufferGeometry()
  lanternGeo.setAttribute('position', new T.BufferAttribute(lPos, 3))
  lanternGeo.setAttribute('aSeed', new T.BufferAttribute(lSeed, 1))
  const lanternUniforms = { clock: { value: 0 }, night: { value: 0 } }
  const skyLanterns = new T.Points(
    lanternGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: lanternUniforms,
      vertexShader: `
        attribute float aSeed;
        uniform float clock, night;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float rise = fract(aSeed * 0.17 + clock * 0.022);
          p.y = 14.0 + rise * 145.0;
          p.x += sin(clock * 0.45 + aSeed) * 12.0;
          p.z += cos(clock * 0.38 + aSeed * 1.2) * 10.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float distFade = 1.0 - smoothstep(260.0, 720.0, -mv.z);
          vAlpha = sin(rise * 3.14159) * distFade * night * 0.92;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(920.0 / max(1.0, -mv.z), 2.5, 11.0);
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          vec3 col = mix(vec3(1.0, 0.48, 0.14), vec3(1.0, 0.88, 0.52), 1.0 - smoothstep(0.0, 0.38, d));
          gl_FragColor = vec4(col, vAlpha * (1.0 - smoothstep(0.22, 0.5, d)));
        }
      `,
    }),
  )
  skyLanterns.frustumCulled = false
  scene.add(skyLanterns)

  const phenomena: PhenomenaLevels = { rainbow: 0, meteors: 0, lanterns: 0, aurora: 0 }

  function cloudMist(p: T.Vector3) {
    const a = cloudsLow.rotation.y
    const ca = cos(a),
      sa = sin(a),
      dy = cloudsLow.position.y
    let best = 0
    for (const [cx, cy, cz] of lowCloudCenters) {
      const wx = cx * ca + cz * sa
      const wz = -cx * sa + cz * ca
      const wy = cy + dy
      const dist = hypot((p.x - wx) / 68, (p.y - wy) / 24, (p.z - wz) / 48)
      if (dist < 1) best = max(best, 1 - dist * dist)
    }
    return best
  }

  const updateGrass=meadow(scene,uniforms,ch3SurfaceHeight,(x,z,h)=>farmMask(x,z)<.06 && isClearForTree(x,z,h,.48))
  shrubBelt(scene,foliage,'islands',heights,ch3SurfaceHeight,(x,z,h)=>
    farmMask(x,z)<.02 && isClearForTree(x,z,h,.88))
  finishGrounding(scene,uniforms,2)
  const updateGroves = prepareGroves(scene,foliage)
  water.setReflectionHook((active, eye) => {
    updateGroves.forReflection(active, eye)
    landmarks.forReflectionDetail(active, eye)
  })
  return {
    items: landmarks.items,
    flocks: landmarks.flocks,
    options: weather.options,
    terrain,
    updraft: thermals.updraft,
    thermalAt: thermals.thermalAt,
    cloudMist,
    phenomena,
    dynamicMailTargets: landmarks.dynamicMailTargets,
    animate(t: number, camera: T.Camera, planePos?: T.Vector3) {
      const { dark, cloud, step, mist, rain, refreshReflection } = weather.update(t, camera)
      updateGrass(camera.position)
      landmarks.updateRice(camera.position)
      landmarks.updateDetail(camera)
      updateGroves(camera.position)
      const daylight = 1 - dark
      const nightLevel = Math.max(0, Math.min(1, (dark - 0.35) / 0.45))
      lanternUniforms.clock.value = t
      lanternUniforms.night.value = nightLevel

      thermals.animate(t, daylight, !!planePos)
      landmarks.animate(t, daylight, planePos, mist + .5*rain)
      animateWavers(wavers, t, planePos)
      water.update(t, refreshReflection)

      clouds.rotation.y = t * 0.009
      clouds.position.y = 2.4 * sin(t * 0.14)
      cloudsLow.rotation.y = t * 0.012
      cloudsLow.position.y = 2.0 * sin(t * 0.18 + 1.2)
      wisps.rotation.y = -t * 0.018
      clouds.scale.y = cloudsLow.scale.y = 1 - 0.19 * cloud
      wisps.scale.y = 1 - 0.32 * cloud

      phenomena.lanterns = nightLevel * 0.72
      phenomena.rainbow = daylight * (1 - cloud) * (camera.position.z < -780 ? 0.35 : 0.12)
      phenomena.aurora = 0
      phenomena.meteors = nightLevel * (1 - cloud) * 0.28
      return step
    },
  }
}
