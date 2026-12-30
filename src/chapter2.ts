import { finishGrounding } from './grounding'
import { trackDistance, villageDistance } from './chapter2_dunes'
import { shrubBelt } from './scrub'
import { crown } from './trees'
import { meadow } from './planting'
import { driftingPoints } from './particles'
import { prepareGroves } from './groves'
import { reliefNormals } from './relief'
import { buildTerrainLod, hydrateTerrainLod } from './terrainLod'
import type { BakedGroveBatch, BakedWorldPack } from './bakedWorld'

let ch2GroveCapture: ((groves: Record<string, BakedGroveBatch>) => void) | undefined

export function setCh2GroveCapture(fn?: (groves: Record<string, BakedGroveBatch>) => void) {
  ch2GroveCapture = fn
}
import { datePalm } from './chapter2_moon'
import { mirrorRoads } from './roads'
import { railDistance } from './chapter2_line'
import * as T from 'three'
import { climate } from './climate'
import { createWater, detailLayer } from './water'
import { architecture, landscape, rockFinish } from './surfaces'
import { group, oval, tube, taperRod, bake, tau } from './shapes'
import { animateWavers, type Waver } from './people'
import { createThermals, type ThermalSite } from './effects'
import {
  ch2Extent,
  ch2Ground,
  ch2SurfaceHeight,
  ch2VertexColor,
} from './chapter2_terrain'
import { buildChapter2Landmarks } from './chapter2_landmarks'
import type { PhenomenaLevels } from './music'

const { sin, cos, abs, max, hypot } = Math

export const ch2ThermalSites: ThermalSite[] = [
  { x: -290, yMin: 48, yMax: 268, z: -280, radius: 48 }, // Astral Clockwork Floating City elevator!
  { x: 340, yMin: 42, yMax: 270, z: 320, radius: 48 }, // Golden Cloud Dragon thermal elevator!
  { x: 145, yMin: 34, yMax: 185, z: -120, radius: 38 }, // Mirror lake eastern breeze
  { x: -145, yMin: 34, yMax: 185, z: 145, radius: 38 }, // Salt windmill updraft
  { x: 103, yMin: 68, yMax: 220, z: -1200, radius: 44 }, // Golden Dune Sea approach thermal
  { x: -140, yMin: 54, yMax: 225, z: -1780, radius: 46 }, // Deep Desert Oasis thermal
  { x: 1160, yMin: 40, yMax: 195, z: 88, radius: 40 }, // Crimson Cliffside Port cliff lift
  { x: 1760, yMin: 30, yMax: 210, z: -120, radius: 46 }, // Open Eastern Sea breeze updraft
  { x: 0, yMin: 38, yMax: 215, z: 1780, radius: 48 }, // Moon Lake geothermal lift
  { x: -1350, yMin: 75, yMax: 235, z: 140, radius: 44 }, // Basalt Wind Plateau ridge lift
  { x: -1780, yMin: 95, yMax: 245, z: -220, radius: 48 }, // Deep West Airship Mesa strong updraft
]

// Organic faceted blossom puff helper using IcosahedronGeometry (no ugly UV-sphere latitude bands!)
function blossomPuff(
  g: T.Group,
  color: number,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  rotY = 0,
  tilt = 0,
) {
  const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color }))
  m.position.set(x, y, z)
  m.scale.set(rx, ry, rz)
  m.rotation.set(tilt, rotY, tilt * 0.7)
  g.add(m)
  return m
}

function buildCypressGeo() {
  const g = new T.Group()
  tube(g, 0x5d3924, 0, 1.4, 0, 0.28, 0.42, 3.0, 5)
  for(let i=0;i<5;i++) {
    const radius=1.48-.19*i
    crown(g,i%2?0x2e6b4f:0x39785b,.17*sin(i),3.55+i*1.55,.14*cos(i),radius,2.15,radius,i,.05)
  }
  return bake(g).geometry
}

function buildSaltCrystalGeo() {
  const g = new T.Group()
  tube(g, 0xfaf5eb, 0, 1.6, 0, 0.45, 0.95, 3.4, 6)
  const side = tube(g, 0xe4f5f7, 0.85, 1.1, 0.4, 0.35, 0.72, 2.4, 6)
  side.rotation.z = -0.35
  const side2 = tube(g, 0xfff0f2, -0.75, 0.9, -0.45, 0.3, 0.65, 2.0, 6)
  side2.rotation.z = 0.38
  return bake(g).geometry
}

function buildHighlandPineGeo() {
  const g = new T.Group()
  const bark = 0x4b3326
  // Wind-bent gnarled highland pine leaning gently eastward in plateau winds
  taperRod(g, bark, 0.52, 0.24, [0, 0, 0], [0.65, 4.2, 0.15], 6)
  taperRod(g, bark, 0.24, 0.1, [0.6, 4.0, 0.15], [1.65, 7.6, 0.25], 5)
  taperRod(g, bark, 0.22, 0.09, [0.45, 3.6, 0.1], [-1.45, 5.2, -0.6], 5)
  taperRod(g, bark, 0.2, 0.09, [0.85, 5.0, 0.2], [2.45, 6.2, 0.9], 5)
  const pads: [number, number, number, number, number, number, number][] = [
    [-1.4, 5.4, -0.6, 2.1, 0.95, 1.85, 0x2d5e48],
    [2.5, 6.4, 0.9, 2.25, 0.98, 1.95, 0x356a50],
    [0.8, 6.6, -1.1, 2.1, 0.95, 1.9, 0x2f634c],
    [1.6, 7.8, 0.25, 2.55, 1.1, 2.3, 0x3f7859],
    [1.9, 8.7, 0.35, 1.65, 0.85, 1.55, 0x528d66],
    [0.1, 7.2, 1.0, 1.85, 0.88, 1.7, 0x386f52],
  ]
  pads.forEach(([x, y, z, rx, ry, rz, col], idx) => {
    crown(g, col, x, y, z, rx, ry, rz, idx * 1.1, 0.12)
  })
  return bake(g).geometry
}

// The same clusters and colour patches, with one less subdivision at distance.
function bakeCluster(g: T.Group) {
  const proxy = g.clone()
  for (const child of proxy.children) {
    if (child instanceof T.Mesh) child.geometry = new T.IcosahedronGeometry(1, 0)
  }
  const full = bake(g).geometry
  full.userData.distant = bake(proxy).geometry
  return full
}

function buildHighlandScrubGeo() {
  const g = new T.Group()
  // Lush golden-olive highland tussock grass + purple/amber heather cushions + pebble
  blossomPuff(g, 0x678548, 0, 0.72, 0, 2.35, 0.92, 2.15, 0.3, 0.08)
  blossomPuff(g, 0x8ea252, 1.35, 0.62, 0.85, 1.75, 0.78, 1.65, 1.1, -0.1)
  blossomPuff(g, 0x77944e, -1.25, 0.65, -0.75, 1.85, 0.82, 1.7, 2.1, 0.1)
  blossomPuff(g, 0x9974ad, 0.65, 1.25, -0.55, 1.15, 0.62, 1.1, 0.7, 0.12)
  blossomPuff(g, 0xd8ac48, -0.65, 1.15, 0.75, 1.05, 0.56, 1.0, 1.8, -0.08)
  blossomPuff(g, 0x56606a, -1.65, 0.45, 0.95, 0.95, 0.58, 0.85, 0.5, 0.15)
  return bakeCluster(g)
}

function buildOliveTreeGeo() {
  const g = new T.Group()
  const bark = 0x5c422c
  // Gnarled sunlit Mediterranean / Levantine olive & umbrella stone-pine
  taperRod(g, bark, 0.56, 0.32, [0, 0, 0], [0.22, 2.9, -0.1], 6)
  taperRod(g, bark, 0.28, 0.12, [0.2, 2.7, -0.1], [1.9, 4.7, 0.9], 5)
  taperRod(g, bark, 0.26, 0.12, [0.2, 2.7, -0.1], [-1.8, 4.6, 0.7], 5)
  taperRod(g, bark, 0.25, 0.11, [0.2, 2.8, -0.1], [0.1, 4.9, -1.7], 5)
  const canopy: [number, number, number, number, number, number, number][] = [
    [1.9, 5.0, 0.9, 2.2, 1.05, 2.0, 0x5c8152],
    [-1.8, 4.9, 0.7, 2.15, 1.0, 1.95, 0x678d5a],
    [0.1, 5.2, -1.7, 2.1, 1.0, 1.95, 0x4e754a],
    [0.1, 5.9, 0.1, 2.5, 1.15, 2.35, 0x769a63],
    [0.9, 6.4, -0.4, 1.55, 0.82, 1.5, 0x89ab72],
  ]
  canopy.forEach(([x, y, z, rx, ry, rz, col], idx) => {
    crown(g, col, x, y, z, rx, ry, rz, idx * 0.95, 0.1)
  })
  return bake(g).geometry
}

function buildDesertScrubGeo() {
  const g = new T.Group()
  // Hardy desert tamarisk-sage scrub + sun-baked terracotta sandstone rocks
  blossomPuff(g, 0x788d4e, 0.3, 0.65, 0.2, 1.85, 0.78, 1.75, 0.4, 0.1)
  blossomPuff(g, 0x9aa45c, -1.1, 0.55, -0.6, 1.45, 0.65, 1.35, 1.5, -0.08)
  blossomPuff(g, 0x667b44, 1.35, 0.5, -0.75, 1.25, 0.58, 1.2, 2.3, 0.1)
  blossomPuff(g, 0xc47e48, -0.5, 0.55, 1.1, 1.25, 0.75, 1.1, 0.9, 0.15)
  blossomPuff(g, 0xd89c62, 0.95, 0.42, 1.2, 0.85, 0.52, 0.8, 1.9, -0.12)
  return bakeCluster(g)
}

function buildMossyBoulderGeo() {
  const g = new T.Group()
  // Clustered volcanic dark-basalt highland boulders crowned with olive-green moss turf
  blossomPuff(g, 0x4d5662, 0, 0.95, 0, 2.25, 1.35, 1.95, 0.4, 0.14)
  blossomPuff(g, 0x626c78, 1.65, 0.7, 0.85, 1.45, 0.98, 1.35, 1.5, -0.12)
  blossomPuff(g, 0x3e4652, -1.45, 0.62, -0.75, 1.35, 0.88, 1.25, 2.2, 0.1)
  blossomPuff(g, 0x769150, 0.1, 1.85, -0.1, 1.55, 0.55, 1.4, 0.8, 0.06)
  blossomPuff(g, 0x8aa05a, 1.55, 1.3, 0.75, 0.95, 0.42, 0.9, 1.9, -0.08)
  return bakeCluster(g)
}

export function createChapter2World(scene: T.Scene, baked?: BakedWorldPack) {
  let state = 8291
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const pick = (a: number[]) => a[Math.floor(random() * a.length)]

  const weather = climate(scene, ch2Extent, true, 'salt')
  const { uniforms, foliage } = weather
  const extent = ch2Extent
  const cells = extent / 5
  const capacity = 18 * (4 * cells) + 66 * 70 * 9
  const pos = new Float32Array(capacity)
  const rgb = new Float32Array(capacity)
  let cursor = 0
  const color = new T.Color()

  function tri(a: number[], b: number[], c: number[], tint: number, gain = 1) {
    pos.set(a, cursor)
    pos.set(b, cursor + 3)
    pos.set(c, cursor + 6)
    color.setHex(tint).multiplyScalar(gain)
    for (let j = 0; j < 3; j++, cursor += 3) color.toArray(rgb, cursor)
  }

  const heights = baked ? baked.heights : new Float32Array((cells + 1) ** 2)
  if (!baked) {
    for (let i = 0; i <= cells; i++) {
      for (let j = 0; j <= cells; j++) {
        heights[i * (cells + 1) + j] = ch2Ground(j * 10 - extent, i * 10 - extent)
      }
    }
  }

  function face(a: number[], b: number[], c: number[]) {
    pos.set(a, cursor)
    pos.set(b, cursor + 3)
    pos.set(c, cursor + 6)
    ch2VertexColor(a[0], a[1], a[2], color).toArray(rgb, cursor)
    ch2VertexColor(b[0], b[1], b[2], color).toArray(rgb, cursor + 3)
    ch2VertexColor(c[0], c[1], c[2], color).toArray(rgb, cursor + 6)
    cursor += 9
  }

  const shadeTerrain = reliefNormals(heights, extent)
  const terrain = group(scene)
  const terrainMat = landscape(uniforms, false)
  const terrainLod = baked
    ? hydrateTerrainLod({ terrain, chunks: baked.terrainChunks, material: terrainMat })
    : buildTerrainLod({
        terrain,
        heights,
        extent,
        material: terrainMat,
        vertexColor: ch2VertexColor,
        shadeTerrain,
      })
  let first = 0
  function flush() {
    if (cursor === first) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(pos.subarray(first, cursor), 3))
    const colBytes = new Uint8Array(cursor - first)
    for (let i = first; i < cursor; i++) colBytes[i - first] = Math.max(0, Math.min(255, Math.round(rgb[i] * 255)))
    geometry.setAttribute('color', new T.BufferAttribute(colBytes, 3, true))
    shadeTerrain(geometry)
    const patch = new T.Mesh(geometry, terrainMat)
    patch.receiveShadow = true
    patch.matrixAutoUpdate = false
    patch.updateMatrix()
    terrain.add(patch)
    first = cursor
  }

  // Rim skirt into distant horizon
  for (const sign of [-1, 1]) {
    for (const swap of [false, true]) {
      const rim = (u: number, outer: boolean) => {
        const v = sign * (outer ? extent + 530 : extent)
        const x = swap ? v : u,
          z = swap ? u : v
        return [x, outer ? -7 : ch2Ground(x, z), z]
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

  // Warm sandstone & rose-tinted distant mountain horizon ring
  for (let i = 0; i < 64; i++) {
    const angle = (tau * i) / 64
    const r = extent + 460 + random() * 260
    const x = r * sin(angle),
      z = r * cos(angle)
    const h = 155 + random() * 270
    if (x > 0 && abs(z) < 1650) continue
    const apex = [x, h, z]
    let last: number[][] = []
    for (let j = 0; j <= 4; j++) {
      const row: number[][] = []
      for (let k = 0; k < 10; k++) {
        const a = (k * tau) / 10
        const rad = j * 42 * (0.82 + random() * 0.34)
        row.push(
          j === 0 ? apex : [x + rad * sin(a), h * (1 - j * 0.26 + (random() - 0.5) * 0.18), z + rad * cos(a)],
        )
      }
      if (j) {
        for (let k = 0; k < 10; k++) {
          const q = (k + 1) % 10
          const col = pick([0x7c8698, 0x9b8b8e, 0x8a7d84, 0x6f7f94])
          tri(last[k], row[k], row[q], col)
          if (j > 1) tri(last[k], row[q], last[q], col)
        }
      }
      last = row
    }
  }
  flush()

  // ==========================================================================
  // Biome-Tailored Instanced Vegetation & Geological Formations (Low Draw Calls!)
  // ==========================================================================
  const dummy = new T.Object3D()

  // Palm groves grow near water in irregular clusters, with sparse scrub higher up.
  const palm = group()
  datePalm(palm, 0, 0, 0, 1, 0)
  const moonPlants = [bake(palm).geometry, buildOliveTreeGeo(), buildDesertScrubGeo()]
  moonPlants.forEach((geo, kind) => {
    const batch = new T.InstancedMesh(geo, foliage, [260, 130, 610][kind])
    batch.count = 0
    for (let i = 0; i < 3200 && batch.count < batch.instanceMatrix.count; i++) {
      const a = random() * tau
      const r = 209 + random() * [119, 148, 290][kind]
      const x = cos(a) * r / 0.94, z = 1780 + sin(a) * r
      if ((x < -188 && x > -388 && abs(z - 1780) < 211) || (x > 204 && abs(z - 1758) < 52)) continue
      const y = ch2SurfaceHeight(x, z)
      if (y < 0.6 || y > [14, 27, 76][kind] || mirrorRoads.near(x, z, 12)) continue
      if (kind < 2 && sin(x * 0.044) + cos(z * 0.058) < -0.08) continue
      dummy.position.set(x, y - 0.45, z)
      dummy.rotation.set(0, random() * tau, 0)
      dummy.scale.setScalar(0.66 + random() * 0.75)
      dummy.updateMatrix()
      batch.setMatrixAt(batch.count++, dummy.matrix)
    }
    batch.castShadow = batch.receiveShadow = true
    scene.add(batch)
  })

  // 2. East Crimson Cliffside Port & Flower Terraces: 620 slender Mediterranean cypresses
  const cypressMesh = new T.InstancedMesh(buildCypressGeo(), foliage, 620)
  cypressMesh.count = 0
  for (let i = 0; i < 1250 && cypressMesh.count < 620; i++) {
    const x = 760 + random() * 1120
    const z = (random() - 0.5) * 1850
    const h = ch2SurfaceHeight(x, z)
    if (
      h < 6 ||
      h > 142 ||
      mirrorRoads.near(x, z, 8) || railDistance(x, z) < 18 ||
      (x > 768 && x < 995 && z > -86 && z < 258) ||
      (x >= 950 && x < 1168 && z > 142 && z < 268) ||
      (abs(x - 1185) < 94 && abs(z + 255) < 86)
    )
      continue
    dummy.position.set(x, h - 0.9, z)
    dummy.rotation.set(0, random() * tau, 0)
    dummy.scale.setScalar(0.85 + random() * 1.45)
    dummy.updateMatrix()
    cypressMesh.setMatrixAt(cypressMesh.count++, dummy.matrix)
  }
  cypressMesh.castShadow = true
  cypressMesh.receiveShadow = true
  scene.add(cypressMesh)

  // North sandstone and west basalt share the architecture shader.
  const arch = architecture(uniforms)
  const hoodooMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 })
  const hoodooRoot = group(scene)
  const sandPalette = [0x9e4b2c, 0xb85e36, 0xce7542, 0xdf9254, 0xebaf6e, 0x893e24]
  const capRockPalette = [0xe8a664, 0xd88c4c, 0xc9743e]
  const hoodooSides = [5, 6, 7, 8]

  const addSandstoneSpire = (
    px: number,
    pz: number,
    baseR: number,
    totalH: number,
    style: 'hoodoo' | 'spire' | 'chimney',
    tiltX: number,
    tiltZ: number,
  ) => {
    const gy = ch2SurfaceHeight(px, pz)
    const sink = 4.8
    const sides = pick(hoodooSides)
    const sg = group(hoodooRoot, px, gy - sink, pz)
    sg.rotation.set(tiltX, random() * tau, tiltZ)

    if (style === 'hoodoo') {
      // Flared talus base + narrow wind-scoured fluted neck + layered overhanging caprock slab
      const layers = 4 + Math.floor(random() * 2)
      const hStep = (totalH + sink) / layers
      let curY = 0
      for (let l = 0; l < layers; l++) {
        const u = l / (layers - 1)
        // Narrowest at upper-middle neck (u ≈ 0.65), overhanging caprock at top!
        let rBot = baseR * (1.28 - u * 0.62)
        let rTop = baseR * (1.12 - u * 0.56)
        if (l === layers - 2) {
          rBot = baseR * (0.58 + random() * 0.22)
          rTop = baseR * (0.48 + random() * 0.2)
        } else if (l === layers - 1) {
          rBot = baseR * (0.72 + random() * 0.24)
          rTop = baseR * (1.15 + random() * 0.42)
        }
        const ox = (random() - 0.5) * baseR * 0.16
        const oz = (random() - 0.5) * baseR * 0.16
        const seg = tube(sg, sandPalette[(l + Math.floor(random() * 2)) % sandPalette.length], ox, curY + hStep * 0.5, oz, rTop, rBot, hStep * 1.08, sides)
        seg.rotation.y = l * 0.28
        curY += hStep
      }
      // Weathered overhanging caprock crown with subtle tilt
      const capR = baseR * (1.1 + random() * 0.48)
      const cap = oval(sg, pick(capRockPalette), (random() - 0.5) * 0.4, curY + 0.35, (random() - 0.5) * 0.4, capR, 1.1 + random() * 0.9, capR * (0.78 + random() * 0.34), 7)
      cap.rotation.set((random() - 0.5) * 0.22, random() * tau, (random() - 0.5) * 0.22)
    } else if (style === 'spire') {
      // Monument Valley stepped sandstone finger spire / narrow stratified mesa butte
      const tiers = 4 + Math.floor(random() * 3)
      const hStep = (totalH + sink) / tiers
      let curY = 0
      let r = baseR * 1.25
      for (let l = 0; l < tiers; l++) {
        const nextR = r * (0.68 + random() * 0.18)
        const ox = (random() - 0.5) * r * 0.22
        const oz = (random() - 0.5) * r * 0.22
        const col = sandPalette[(l * 2 + Math.floor(random() * 2)) % sandPalette.length]
        tube(sg, col, ox, curY + hStep * 0.5, oz, nextR, r, hStep * 1.1, sides).rotation.y = l * 0.35
        curY += hStep
        r = nextR * (0.94 + random() * 0.12)
      }
      // Jagged flat-topped sandstone cap ledge
      tube(sg, pick(capRockPalette), 0, curY + 0.5, 0, r * 0.85, r * 1.15, 1.2 + random() * 0.8, sides)
    } else {
      // Slender eroded sandstone chimney with alternating hard/soft sedimentary pinch rings
      const segs = 3 + Math.floor(random() * 2)
      const hStep = (totalH + sink) / segs
      for (let l = 0; l < segs; l++) {
        const pinch = l % 2 === 1 ? 0.72 : 1.05
        const rA = baseR * pinch * (1 - l * 0.12)
        const rB = baseR * (l % 2 === 1 ? 1.0 : 0.84) * (1 - l * 0.12)
        tube(sg, sandPalette[(l + 1) % sandPalette.length], (random() - 0.5) * 0.4, l * hStep + hStep * 0.5, (random() - 0.5) * 0.4, rA, rB, hStep * 1.06, sides)
      }
      const peak = tube(sg, pick(capRockPalette), 0, totalH + sink + 0.9, 0, baseR * 0.22, baseR * 0.65, 2.0 + random() * 1.4, sides)
      peak.rotation.set((random() - 0.5) * 0.25, 0, (random() - 0.5) * 0.25)
    }
  }

  let hoodooCount = 0
  for (let i = 0; i < 460 && hoodooCount < 185; i++) {
    const x = (random() - 0.5) * 1560
    const z = -840 - random() * 1460
    const h = ch2SurfaceHeight(x, z)
    if (mirrorRoads.near(x, z, 31) || h < 18 || hypot(x - 60, z + 1940) < 175 || hypot(x, z + 1420) < 115
      || trackDistance(x, z) < 55 || villageDistance(x, z) < 55 || (abs(x) < 86 && abs(z + 1320) < 350))
      continue
    hoodooCount++

    const archetype = Math.floor(random() * 5)
    const dir = random() * tau

    if (archetype === 0) {
      // Classic sculpted mushroom hoodoo (varied proportions, cap tilt & optional baby side hoodoo)
      const mainR = 2.4 + random() * 2.2
      const mainH = 9.5 + random() * 11.5
      addSandstoneSpire(x, z, mainR, mainH, 'hoodoo', (random() - 0.5) * 0.09, (random() - 0.5) * 0.09)
      if (random() > 0.45) {
        const dist = mainR * (1.8 + random() * 1.1)
        addSandstoneSpire(
          x + cos(dir) * dist,
          z + sin(dir) * dist,
          mainR * (0.48 + random() * 0.28),
          mainH * (0.42 + random() * 0.34),
          random() > 0.5 ? 'hoodoo' : 'chimney',
          (random() - 0.5) * 0.12,
          (random() - 0.5) * 0.12,
        )
      }
    } else if (archetype === 1) {
      // Monument Valley stepped sandstone finger spire / narrow mesa butte
      const mainR = 2.8 + random() * 2.4
      const mainH = 13.0 + random() * 13.5
      addSandstoneSpire(x, z, mainR, mainH, 'spire', (random() - 0.5) * 0.08, (random() - 0.5) * 0.08)
    } else if (archetype === 2) {
      // Wind-carved elongated Yardang fin ridge (3..4 overlapping streamlined sandstone fins!)
      const fins = 3 + Math.floor(random() * 2)
      const windA = 0.45 + (random() - 0.5) * 0.55
      const ridgeH = 8.5 + random() * 8.5
      for (let k = 0; k < fins; k++) {
        const u = k / (fins - 1)
        const offset = (k - (fins - 1) * 0.5) * (3.6 + random() * 1.2)
        const fx = x + cos(windA) * offset
        const fz = z + sin(windA) * offset
        const fy = ch2SurfaceHeight(fx, fz)
        const fh = ridgeH * (1 - u * 0.48) + 4.5
        const fw = 2.4 + (1 - u) * 1.8
        const fl = 5.4 + random() * 2.4
        const fg = group(hoodooRoot, fx, fy - 4.2, fz)
        fg.rotation.y = -windA
        const baseFin = oval(fg, sandPalette[k % sandPalette.length], 0, fh * 0.48, 0, fl * 0.55, fh * 0.56, fw * 0.55, 7)
        baseFin.rotation.z = -0.14
        oval(fg, pick(capRockPalette), 0.3, fh * 0.92, 0, fl * 0.42, 1.3 + random() * 0.7, fw * 0.44, 6)
      }
    } else if (archetype === 3) {
      // Clustered desert sandstone chimneys & mini-spires (2..4 huddled formations)
      const n = 2 + Math.floor(random() * 3)
      const mainR = 2.0 + random() * 1.6
      const mainH = 9.0 + random() * 10.5
      for (let k = 0; k < n; k++) {
        const a = dir + (k * tau) / n + (random() - 0.5) * 0.45
        const dist = k === 0 ? 0 : 3.2 + random() * 2.8
        addSandstoneSpire(
          x + cos(a) * dist,
          z + sin(a) * dist,
          mainR * (0.65 + random() * 0.45),
          mainH * (k === 0 ? 1 : 0.45 + random() * 0.45),
          k % 2 === 0 ? 'chimney' : 'spire',
          (random() - 0.5) * 0.14,
          (random() - 0.5) * 0.14,
        )
      }
    } else {
      // Natural wind-carved sandstone keyhole window / twin-pier desert archlet
      const sep = 3.8 + random() * 2.2
      const h1 = 9.5 + random() * 6.5
      const h2 = h1 * (0.8 + random() * 0.22)
      const dx = cos(dir) * sep
      const dz = sin(dir) * sep
      const gy1 = ch2SurfaceHeight(x - dx, z - dz)
      const gy2 = ch2SurfaceHeight(x + dx, z + dz)
      addSandstoneSpire(x - dx, z - dz, 2.2 + random() * 0.9, h1, 'spire', 0.05, -0.04)
      addSandstoneSpire(x + dx, z + dz, 2.0 + random() * 0.9, h2, 'spire', -0.05, 0.04)
      taperRod(
        hoodooRoot,
        pick(capRockPalette),
        1.55 + random() * 0.55,
        1.85 + random() * 0.55,
        [x - dx * 1.2, gy1 + h1 + 0.6, z - dz * 1.2],
        [x + dx * 1.2, gy2 + h2 + 0.6, z + dz * 1.2],
        7,
      )
    }

    // Weathered sandstone talus boulders half-buried at the base
    if (random() > 0.35) {
      const ba = random() * tau
      const bx = x + cos(ba) * (4.2 + random() * 3.4)
      const bz = z + sin(ba) * (4.2 + random() * 3.4)
      const by = ch2SurfaceHeight(bx, bz)
      const rock = oval(hoodooRoot, pick(sandPalette), bx, by + 0.1, bz, 1.4 + random() * 1.6, 0.9 + random() * 0.9, 1.2 + random() * 1.4, 6)
      rock.rotation.set(random(), random() * tau, random())
    }
  }
  const bakedHoodoos = bake(hoodooRoot, arch)
  rockFinish(bakedHoodoos, 'sandstone')
  bakedHoodoos.castShadow = true
  bakedHoodoos.receiveShadow = true

  // 4. West Basalt Wind Plateau: 185 genuinely unique sculpted volcanic basalt column formations (1 baked draw call!)
  const basaltRoot = group(scene)
  const basaltPalette = [0x3b434f, 0x4b5563, 0x5d6774, 0x585c62, 0x465258, 0x6b727c]
  const capPalette = [0x6b7480, 0x7b8188, 0x5e6873]
  const mossPalette = [0x768f52, 0x8d9b5a, 0x607a49]
  const basaltSides = [5, 6, 6, 7]

  const addBasaltPillar = (
    px: number,
    pz: number,
    radius: number,
    heightAbove: number,
    tiltX: number,
    tiltZ: number,
    allowMoss: boolean,
  ) => {
    const gy = ch2SurfaceHeight(px, pz)
    const rootSink = 4.6
    const totalH = heightAbove + rootSink
    const sides = pick(basaltSides)
    const col = pick(basaltPalette)
    const rTop = radius * (0.76 + random() * 0.24)
    const rBot = radius * (1.02 + random() * 0.16)
    const yaw = random() * tau

    const pg = group(basaltRoot, px, gy - rootSink, pz)
    pg.rotation.set(tiltX, yaw, tiltZ)

    if (heightAbove > 9.5 && random() > 0.35) {
      // Segmented volcanic cooling-joint drums with slight fracture offset & recessed dark seam
      const split = totalH * (0.48 + random() * 0.18)
      const rMid = rBot * 0.5 + rTop * 0.5
      tube(pg, col, 0, split * 0.5, 0, rMid, rBot, split, sides)
      tube(pg, 0x2f3640, 0, split + 0.12, 0, rMid * 0.91, rMid * 0.91, 0.35, sides)
      const upperH = totalH - split
      const ox = (random() - 0.5) * radius * 0.18
      const oz = (random() - 0.5) * radius * 0.18
      tube(pg, pick(basaltPalette), ox, split + upperH * 0.5, oz, rTop, rMid * 0.98, upperH, sides).rotation.y = 0.22
    } else {
      tube(pg, col, 0, totalH * 0.5, 0, rTop, rBot, totalH, sides)
    }

    // Distinct fractured crown or highland moss turf cushion on top (never uniform flat cylinders!)
    const crownRoll = random()
    if (allowMoss && crownRoll < 0.36) {
      const mCol = pick(mossPalette)
      oval(pg, mCol, 0, totalH + 0.18, 0, rTop * 1.06, 0.52 + random() * 0.35, rTop * 1.02, 6)
      if (random() > 0.5) {
        oval(pg, pick(mossPalette), rTop * 0.35, totalH + 0.35, -rTop * 0.2, rTop * 0.62, 0.36, rTop * 0.58, 5)
      }
    } else if (crownRoll < 0.72) {
      // Angled cleaved fracture bevel cap
      const bevelH = 0.7 + random() * 1.25
      const cap = tube(pg, pick(capPalette), 0, totalH + bevelH * 0.3, 0, rTop * 0.55, rTop * 0.98, bevelH, sides)
      cap.rotation.set((random() - 0.5) * 0.42, 0, (random() - 0.5) * 0.42)
    } else {
      // Stepped chisel-fractured half-crown notch
      const notchH = 0.9 + random() * 1.6
      tube(
        pg,
        pick(capPalette),
        rTop * 0.24,
        totalH + notchH * 0.42,
        0,
        rTop * 0.52,
        rTop * 0.68,
        notchH,
        sides,
      )
    }
  }

  let basaltCount = 0
  for (let i = 0; i < 650 && basaltCount < 275; i++) {
    const x = -840 - random() * 1480
    const z = (random() - 0.5) * 1560
    const h = ch2SurfaceHeight(x, z)
    if (mirrorRoads.near(x, z, 29) || h < 16 || (x > -880 && abs(z) < 172) || hypot(x + 1760, z + 65) < 96 || hypot(x + 1540, z - 340) < 115) continue
    basaltCount++

    const archetype = Math.floor(random() * 5)
    const baseAngle = random() * tau

    if (archetype === 0) {
      // Giant's Causeway stepped organ-pipe cluster (4..7 tightly clustered varied heights)
      const n = 4 + Math.floor(random() * 4)
      const mainH = 7.5 + random() * 11.5
      const mainR = 1.5 + random() * 1.2
      addBasaltPillar(x, z, mainR, mainH, (random() - 0.5) * 0.08, (random() - 0.5) * 0.08, true)
      for (let k = 1; k < n; k++) {
        const a = baseAngle + (k * tau) / (n - 1) + (random() - 0.5) * 0.45
        const dist = mainR * (1.2 + random() * 0.95)
        const kr = mainR * (0.62 + random() * 0.42)
        const kh = mainH * (0.28 + random() * 0.58)
        addBasaltPillar(
          x + cos(a) * dist,
          z + sin(a) * dist,
          kr,
          kh,
          (random() - 0.5) * 0.1,
          (random() - 0.5) * 0.1,
          kh < mainH * 0.65,
        )
      }
    } else if (archetype === 1) {
      // Dramatic tall volcanic monolith spire with 2..3 jagged base buttresses
      const mainH = 12.5 + random() * 11.5
      const mainR = 1.7 + random() * 1.25
      addBasaltPillar(x, z, mainR, mainH, (random() - 0.5) * 0.12, (random() - 0.5) * 0.12, false)
      const buttresses = 2 + Math.floor(random() * 2)
      for (let k = 0; k < buttresses; k++) {
        const a = baseAngle + (k * tau) / buttresses + (random() - 0.5) * 0.5
        const dist = mainR * (1.25 + random() * 0.55)
        addBasaltPillar(
          x + cos(a) * dist,
          z + sin(a) * dist,
          mainR * (0.55 + random() * 0.35),
          mainH * (0.25 + random() * 0.42),
          cos(a) * 0.12,
          sin(a) * 0.12,
          true,
        )
      }
    } else if (archetype === 2) {
      // Leaning wind-cleaved twin/triple basalt crags fanning outward
      const n = 2 + Math.floor(random() * 3)
      for (let k = 0; k < n; k++) {
        const a = baseAngle + (k * tau) / n + (random() - 0.5) * 0.4
        const dist = k === 0 ? 0 : 2.2 + random() * 2.4
        const lean = 0.08 + random() * 0.14
        addBasaltPillar(
          x + cos(a) * dist,
          z + sin(a) * dist,
          1.3 + random() * 1.15,
          6.5 + random() * 11.0,
          -sin(a) * lean,
          cos(a) * lean,
          k > 0,
        )
      }
    } else if (archetype === 3) {
      // Broad mossy stepped basalt cairn / flat-topped highland terrace outcrop
      const n = 3 + Math.floor(random() * 3)
      for (let k = 0; k < n; k++) {
        const a = baseAngle + (k * tau) / n
        const dist = k === 0 ? 0 : 2.6 + random() * 2.2
        addBasaltPillar(
          x + cos(a) * dist,
          z + sin(a) * dist,
          2.1 + random() * 1.45,
          3.2 + random() * 5.2,
          (random() - 0.5) * 0.05,
          (random() - 0.5) * 0.05,
          true,
        )
      }
    } else {
      // Natural wind-carved split-column dolmen / leaning lintel boulder
      const sep = 2.6 + random() * 1.6
      const h1 = 8.0 + random() * 7.0
      const h2 = h1 * (0.72 + random() * 0.22)
      const dx = cos(baseAngle) * sep
      const dz = sin(baseAngle) * sep
      const gy1 = ch2SurfaceHeight(x - dx, z - dz)
      const gy2 = ch2SurfaceHeight(x + dx, z + dz)
      addBasaltPillar(x - dx, z - dz, 1.55 + random() * 0.65, h1, 0.05, -0.04, false)
      addBasaltPillar(x + dx, z + dz, 1.45 + random() * 0.65, h2, -0.06, 0.05, true)
      // Slanted fractured basalt lintel slab resting cleanly across both pillar tops even on slopes!
      taperRod(
        basaltRoot,
        pick(basaltPalette),
        1.15 + random() * 0.45,
        1.35 + random() * 0.5,
        [x - dx * 1.28, gy1 + h1 + 0.45, z - dz * 1.28],
        [x + dx * 1.28, gy2 + h2 + 0.45, z + dz * 1.28],
        6,
      )
    }

    // Half-buried fallen basalt rubble drum at the base of larger clusters for natural terrain blending
    if (random() > 0.42) {
      const ra = random() * tau
      const rx = x + cos(ra) * (3.2 + random() * 2.6)
      const rz = z + sin(ra) * (3.2 + random() * 2.6)
      const ry = ch2SurfaceHeight(rx, rz)
      const drum = tube(basaltRoot, pick(basaltPalette), rx, ry + 0.15, rz, 0.8 + random() * 0.7, 0.9 + random() * 0.7, 2.2 + random() * 2.4, 6)
      drum.rotation.set(0.9 + random() * 0.8, random() * tau, (random() - 0.5) * 0.8)
    }
  }
  const bakedBasalt = bake(basaltRoot, arch)
  rockFinish(bakedBasalt, 'basalt')
  bakedBasalt.castShadow = true
  bakedBasalt.receiveShadow = true

  // 5. Center Mirror Salt Flats: 84 glistening salt crystal clusters along center isle & outer shoal rims
  const crystalMesh = new T.InstancedMesh(buildSaltCrystalGeo(), hoodooMat, 84)
  crystalMesh.count = 0
  for (let i = 0; i < 280 && crystalMesh.count < 84; i++) {
    const a = random() * tau
    const r = i < 60 ? 52 + random() * 34 : 420 + random() * 190
    const x = cos(a) * r
    const z = sin(a) * r
    const h = ch2SurfaceHeight(x, z)
    if (h < -0.5 || h > 5.5 || railDistance(x, z) < 48) continue
    dummy.position.set(x, h - 0.4, z)
    dummy.rotation.set(0, random() * tau, 0)
    dummy.scale.setScalar(0.9 + random() * 1.5)
    dummy.updateMatrix()
    crystalMesh.setMatrixAt(crystalMesh.count++, dummy.matrix)
  }
  crystalMesh.castShadow = true
  crystalMesh.receiveShadow = true
  scene.add(crystalMesh)

  // ==========================================================================
  // 6. Rich Multi-Biome Ground Carpet (6 InstancedMeshes blanketing all bare slopes!)
  // ==========================================================================
  const isClearLandmark = (x: number, z: number) => {
    if (mirrorRoads.near(x, z, 10) || railDistance(x, z) < 20) return false
    if (hypot(x + 1760, z + 65) < 88) return false // Airship Port Base
    if (hypot(x + 1540, z - 340) < 105) return false // Sail Wind Towers
    if (x > 765 && x < 1000 && z > -92 && z < 262) return false // Port Town
    if (x >= 950 && x < 1168 && z > 142 && z < 268) return false // South Bayview Quarter
    if (abs(x - 1185) < 96 && abs(z + 255) < 88) return false // Flower Terraces
    if (hypot(x - 1385, z - 245) < 75) return false // Secret Cove
    if (x < -550 && x > -855 && z > -170 && z < 140) return false // West Saltworks
    if (hypot(x - 60, z + 1940) < 165) return false // Oasis Palace & Lagoon
    if (hypot(x, z + 1420) < 92) return false // Dune Arch
    if (trackDistance(x, z) < 12 || villageDistance(x, z) < 10) return false // Sand Skiff track
    if (z > 1000 && abs(x) < 860) return false // Dedicated dry caldera biome
    if (hypot(x, z) < 62) return false // Salt Windmill Islet
    if (hypot(x - 205, z - 150) < 115) return false // Clocktower Island Station
    return true
  }

  const packMesh = (m: T.InstancedMesh): BakedGroveBatch => ({
    count: m.count,
    matrices: new Float32Array(m.instanceMatrix.array.subarray(0, m.count * 16)),
  })
  const applyMesh = (m: T.InstancedMesh, b: BakedGroveBatch) => {
    m.count = b.count
    m.instanceMatrix.array.set(b.matrices)
    m.instanceMatrix.needsUpdate = true
  }

  // 6a. Wind-Bent Highland Pines (1,200 trees: West Basalt Plateau, Airship Port ring, Mirror Lake hills!)
  const highlandPineMesh = new T.InstancedMesh(buildHighlandPineGeo(), foliage, 1200)
  // 6b. Highland Heather, Golden Tussock Grass & Wildflower Scrub (2,400 lush ground tufts!)
  const scrubMesh = new T.InstancedMesh(buildHighlandScrubGeo(), foliage, 2400)
  // 6c. Sunlit Olive & Umbrella Trees (820 trees!)
  const oliveMesh = new T.InstancedMesh(buildOliveTreeGeo(), foliage, 820)
  // 6d. Desert Sage Scrub & Sandstone Boulder Clusters (1,400 formations!)
  const desertScrubMesh = new T.InstancedMesh(buildDesertScrubGeo(), foliage, 1400)
  // 6f. Sculpted Volcanic Basalt & Mossy Highland Boulder Outcrops (950 clusters!)
  const boulderMesh = new T.InstancedMesh(buildMossyBoulderGeo(), hoodooMat, 950)

  if (baked?.groves) {
    if (baked.groves.highlandPine) applyMesh(highlandPineMesh, baked.groves.highlandPine)
    if (baked.groves.scrub) applyMesh(scrubMesh, baked.groves.scrub)
    if (baked.groves.olive) applyMesh(oliveMesh, baked.groves.olive)
    if (baked.groves.desertScrub) applyMesh(desertScrubMesh, baked.groves.desertScrub)
    if (baked.groves.boulder) applyMesh(boulderMesh, baked.groves.boulder)
  } else {
    highlandPineMesh.count = 0
    for (let i = 0; i < 42 && highlandPineMesh.count < 1200; i++) {
      const a = (i * tau) / 42 + (random() - 0.5) * 0.12
      const r = 92 + random() * 68
      const x = -1760 + cos(a) * r
      const z = -65 + sin(a) * r
      const h = ch2SurfaceHeight(x, z)
      if (h < 35 || !isClearLandmark(x, z)) continue
      dummy.position.set(x, h - 0.8, z)
      dummy.rotation.set(0, (random() - 0.5) * 0.6, 0)
      dummy.scale.setScalar(1.05 + random() * 0.85)
      dummy.updateMatrix()
      highlandPineMesh.setMatrixAt(highlandPineMesh.count++, dummy.matrix)
    }
    for (let i = 0; i < 3600 && highlandPineMesh.count < 1200; i++) {
      const zone = i % 3
      let x: number, z: number
      if (zone === 0) {
        x = -760 - random() * 1580
        z = (random() - 0.5) * 2100
      } else if (zone === 1) {
        const a = random() * tau
        const r = 560 + random() * 540
        x = cos(a) * r
        z = sin(a) * r
      } else {
        x = -760 - random() * 1450
        z = 470 + random() * 570
      }
      const h = ch2SurfaceHeight(x, z)
      if (h < 7 || h > 152 || !isClearLandmark(x, z)) continue
      dummy.position.set(x, h - 0.9, z)
      dummy.rotation.set(0, random() * tau, 0)
      dummy.scale.setScalar(0.95 + random() * 1.15)
      dummy.updateMatrix()
      highlandPineMesh.setMatrixAt(highlandPineMesh.count++, dummy.matrix)
    }

    scrubMesh.count = 0
    for (let i = 0; i < 160 && scrubMesh.count < 2400; i++) {
      const a = random() * tau
      const r = 88 + random() * 260
      const x = -1760 + cos(a) * r
      const z = -65 + sin(a) * r
      const h = ch2SurfaceHeight(x, z)
      if (h < 18 || !isClearLandmark(x, z)) continue
      dummy.position.set(x, h - 0.35, z)
      dummy.rotation.set(0, random() * tau, 0)
      dummy.scale.setScalar(1.0 + random() * 1.25)
      dummy.updateMatrix()
      scrubMesh.setMatrixAt(scrubMesh.count++, dummy.matrix)
    }
    for (let i = 0; i < 6200 && scrubMesh.count < 2400; i++) {
      const pickZone = i % 3
      let x: number, z: number
      if (pickZone === 0) {
        x = -720 - random() * 1650
        z = (random() - 0.5) * 2300
      } else if (pickZone === 1) {
        x = (random() - 0.5) * 1800
        z = (random() - 0.5) * 1800
      } else {
        x = 680 + random() * 1150
        z = (random() - 0.5) * 2200
      }
      const h = ch2SurfaceHeight(x, z)
      if (h < 4.5 || h > 165 || !isClearLandmark(x, z)) continue
      dummy.position.set(x, h - 0.35, z)
      dummy.rotation.set(0, random() * tau, 0)
      dummy.scale.setScalar(0.95 + random() * 1.45)
      dummy.updateMatrix()
      scrubMesh.setMatrixAt(scrubMesh.count++, dummy.matrix)
    }

    oliveMesh.count = 0
    for (let i = 0; i < 2400 && oliveMesh.count < 820; i++) {
      const eastSide = i % 3 !== 0
      const x = eastSide ? 660 + random() * 1180 : (random() - 0.5) * 1550
      const z = eastSide ? (random() - 0.5) * 2100 : (random() - 0.5) * 1500
      const h = ch2SurfaceHeight(x, z)
      if (h < 5.5 || h > 132 || !isClearLandmark(x, z)) continue
      dummy.position.set(x, h - 0.85, z)
      dummy.rotation.set(0, random() * tau, 0)
      dummy.scale.setScalar(0.95 + random() * 1.1)
      dummy.updateMatrix()
      oliveMesh.setMatrixAt(oliveMesh.count++, dummy.matrix)
    }

    desertScrubMesh.count = 0
    const up = new T.Vector3(0, 1, 0), slope = new T.Vector3()
    for (let i = 0; i < 3400 && desertScrubMesh.count < 1400; i++) {
      const x = (random() - 0.5) * 2400
      const z = -720 - random() * 1650
      const h = ch2SurfaceHeight(x, z)
      if (h < 5 || h > 158 || !isClearLandmark(x, z)) continue
      const dx = ch2SurfaceHeight(x - 2, z) - ch2SurfaceHeight(x + 2, z)
      const dz = ch2SurfaceHeight(x, z - 2) - ch2SurfaceHeight(x, z + 2)
      if (hypot(dx, dz) > 3) continue
      dummy.quaternion.setFromUnitVectors(up, slope.set(dx, 4, dz).normalize())
      dummy.rotateY(random() * tau)
      const scale = .95 + random() * 1.4
      dummy.position.set(x, h - .26 * scale, z)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      desertScrubMesh.setMatrixAt(desertScrubMesh.count++, dummy.matrix)
    }

    boulderMesh.count = 0
    for (let i = 0; i < 70 && boulderMesh.count < 950; i++) {
      const a = random() * tau
      const r = 90 + random() * 195
      const x = -1760 + cos(a) * r
      const z = -65 + sin(a) * r
      const h = ch2SurfaceHeight(x, z)
      if (h < 22 || !isClearLandmark(x, z)) continue
      dummy.position.set(x, h - 0.45, z)
      dummy.rotation.set(0, random() * tau, 0)
      dummy.scale.setScalar(0.95 + random() * 1.35)
      dummy.updateMatrix()
      boulderMesh.setMatrixAt(boulderMesh.count++, dummy.matrix)
    }
    for (let i = 0; i < 2800 && boulderMesh.count < 950; i++) {
      const x = i % 3 !== 0 ? -680 - random() * 1700 : (random() - 0.5) * 3200
      const z = (random() - 0.5) * 3200
      const h = ch2SurfaceHeight(x, z)
      if (h < 12 || h > 175 || !isClearLandmark(x, z)) continue
      dummy.position.set(x, h - 0.5, z)
      dummy.rotation.set(0, random() * tau, 0)
      dummy.scale.setScalar(0.9 + random() * 1.55)
      dummy.updateMatrix()
      boulderMesh.setMatrixAt(boulderMesh.count++, dummy.matrix)
    }

    ch2GroveCapture?.({
      highlandPine: packMesh(highlandPineMesh),
      scrub: packMesh(scrubMesh),
      olive: packMesh(oliveMesh),
      desertScrub: packMesh(desertScrubMesh),
      boulder: packMesh(boulderMesh),
    })
  }

  highlandPineMesh.castShadow = true
  highlandPineMesh.receiveShadow = true
  scene.add(highlandPineMesh)

  scrubMesh.receiveShadow = true
  scrubMesh.layers.set(detailLayer)
  scene.add(scrubMesh)

  oliveMesh.castShadow = true
  oliveMesh.receiveShadow = true
  scene.add(oliveMesh)

  desertScrubMesh.receiveShadow = true
  desertScrubMesh.layers.set(detailLayer)
  scene.add(desertScrubMesh)

  boulderMesh.castShadow = true
  boulderMesh.receiveShadow = true
  boulderMesh.layers.set(detailLayer)
  scene.add(boulderMesh)

  // Drifting amber-lit cumulus, low valley clouds & high sunlit cirrus wisps
  const clouds = group(scene)
  const cloudsLow = group(scene)
  const wisps = group(scene)
  const lowCloudCenters: [number, number, number][] = []
  for (let i = 0; i < 58; i++) {
    const a = i * 2.4
    const r = 520 + random() * 1420
    const x = r * sin(a),
      z = r * cos(a)
    const y = (r > 900 ? 255 : 165) + random() * 140
    for (let j = -3; j <= 3; j++) {
      const size = (4 - abs(j)) * (6 + random() * 8)
      oval(clouds, 0xfff8ea, x + j * 32, y + size * 0.35, z + random() * 26, 32 + size * 0.55, size * 0.72, 38, 7)
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16 + 0.4
    const r = 240 + (i % 4) * 185
    const x = r * sin(a),
      z = r * cos(a),
      y = 154 + (i % 4) * 14
    lowCloudCenters.push([x, y + 6, z])
    for (let j = -2; j <= 2; j++) {
      const s = (3 - abs(j)) * 7.2
      oval(cloudsLow, 0xfff9ec, x + j * 24, y + s * 0.3, z + sin(i + j) * 14, 24 + s * 0.5, s * 0.6, 28, 7)
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4
    const tuft = group(wisps, 1220 * sin(a), 312 + 76 * sin(7 * a), 1220 * cos(a))
    tuft.rotation.y = a
    for (let j = -2; j <= 2; j++)
      oval(tuft, 0xfff4dd, j * 42, 6 * cos(j + i), j * 4, 80 - 12 * abs(j), 6 + 4 * cos(j), 26, 7)
  }
  for (const g of [clouds, cloudsLow, wisps]) {
    const cloud = bake(g)
    cloud.material = weather.cloudMaterial
  }

  // Mirror water surface (Uyuni crystalline sky-mirror on salt flats + turquoise east bay + jade caldera lake!)
  const water = createWater(heights, uniforms, [], true, ch2Extent)
  scene.add(water.surface)

  const wavers: Waver[] = []
  const landmarks = buildChapter2Landmarks(scene, arch, foliage, ch2SurfaceHeight, wavers, uniforms)
  const thermals = createThermals(scene, ch2ThermalSites)

  // Windborne grains travel across the dry saddle, clear of the lake.
  const dustPos = new Float32Array(320 * 3)
  for (let i = 0; i < dustPos.length; i += 3) {
    const x = (random() - 0.5) * 390, z = 1240 + random() * 200
    dustPos.set([x, ch2SurfaceHeight(x, z) + 3 + random() * 25, z], i)
  }
  const dustGeo = new T.BufferGeometry()
  dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3))
  const dust = driftingPoints(dustGeo,uniforms)
  dust.layers.set(detailLayer)
  scene.add(dust)

  const phenomena: PhenomenaLevels = { rainbow: 0, meteors: 0, lanterns: 0, aurora: 0 }
  const flocks = {
    gulls: [landmarks.items.find((s) => s.id === 'flamingos')!.point],
    woodland: [new T.Vector3(-275, 42, 1765)],
  }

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
      const dist = Math.hypot((p.x - wx) / 68, (p.y - wy) / 24, (p.z - wz) / 48)
      if (dist < 1) best = max(best, 1 - dist * dist)
    }
    return best
  }

  const updateGrass=meadow(scene,uniforms,ch2SurfaceHeight,(x,z)=>abs(z)<920 && isClearLandmark(x,z),true,2)
  shrubBelt(scene,foliage,'salt',heights,ch2SurfaceHeight,(x,z)=>isClearLandmark(x,z), baked?.scrub)
  finishGrounding(scene,uniforms,1)
  const updateGroves = prepareGroves(scene,foliage, [boulderMesh], baked?.impostors)
  water.setReflectionHook((active, eye) => {
    updateGroves.forReflection(active, eye)
    terrainLod.forReflection(active)
  })
  return {
    items: landmarks.items,
    flocks,
    options: weather.options,
    terrain,
    updraft: thermals.updraft,
    thermalAt: thermals.thermalAt,
    cloudMist,
    phenomena,
    dynamicMailTargets: landmarks.dynamicMailTargets,
    animate(t: number, camera: T.Camera, planePos?: T.Vector3) {
      const { dark, cloud, step, refreshReflection } = weather.update(t, camera)
      updateGrass(camera.position)
      updateGroves(camera.position)
      terrainLod.update(camera.position)
      dust.position.set(28 * sin(t * 0.23), 2 * sin(t * 0.6), 6 * cos(t * 0.28))
      dust.visible = dark < 0.99 && uniforms.rain.value < 0.99
      thermals.animate(t, 1 - dark, !!planePos)
      landmarks.animate(t)
      animateWavers(wavers, t, planePos)
      water.update(t, refreshReflection)
      clouds.rotation.y = t * 0.009
      clouds.position.y = 2.4 * sin(t * 0.14)
      cloudsLow.rotation.y = t * 0.012
      cloudsLow.position.y = 2.0 * sin(t * 0.18 + 1.2)
      wisps.rotation.y = -t * 0.018
      clouds.scale.y = cloudsLow.scale.y = 1 - 0.19 * cloud
      wisps.scale.y = 1 - 0.32 * cloud

      const nearMoonLake = camera.position.z > 820 ? 1 : 0
      const isNight = dark > 0.55 ? 1 : 0
      phenomena.lanterns = nearMoonLake * 0.45 + isNight * 0.4
      phenomena.rainbow = (1 - dark) * (1 - cloud) * (camera.position.z < -820 ? 0.35 : 0)
      phenomena.aurora = 0
      phenomena.meteors = isNight * (1 - cloud) * 0.25
      return step
    },
  }
}
