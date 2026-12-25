import { railDistance } from './chapter2_line'
import * as T from 'three'
import { climate } from './climate'
import { createWater } from './water'
import { architecture, landscape } from './surfaces'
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
  { x: -195, yMin: 48, yMax: 266, z: -185, radius: 44 }, // Astral Clockwork Floating City elevator!
  { x: 262, yMin: 42, yMax: 268, z: 250, radius: 44 }, // Golden Cloud Dragon thermal elevator!
  { x: 145, yMin: 34, yMax: 185, z: -120, radius: 36 }, // Mirror lake eastern breeze
  { x: -145, yMin: 34, yMax: 185, z: 145, radius: 36 }, // Salt windmill updraft
  { x: 0, yMin: 54, yMax: 210, z: -1165, radius: 40 }, // Golden Dune Sea thermal
  { x: 1160, yMin: 40, yMax: 195, z: 88, radius: 38 }, // Crimson Cliffside Port cliff lift
  { x: 0, yMin: 38, yMax: 195, z: 1260, radius: 42 }, // Sakura Caldera warm geothermal lift
  { x: -1120, yMin: 75, yMax: 230, z: 95, radius: 42 }, // Basalt Wind Plateau strong ridge lift
]

function buildAncientSakuraGeo() {
  const g = new T.Group()
  const bark = 0x4b2a1e
  const barkLight = 0x5f3829
  // Flared gnarled cherry trunk splitting into 4 wide spreading umbrella boughs
  taperRod(g, bark, 0.72, 0.42, [0, 0, 0], [0.25, 3.6, -0.1], 6)
  taperRod(g, barkLight, 0.4, 0.16, [0.2, 3.3, -0.1], [2.8, 6.2, 1.4], 5)
  taperRod(g, barkLight, 0.38, 0.16, [0.2, 3.4, -0.1], [-2.7, 5.9, 1.2], 5)
  taperRod(g, bark, 0.38, 0.15, [0.2, 3.5, -0.1], [0.4, 6.5, -2.6], 5)
  taperRod(g, barkLight, 0.32, 0.14, [0.2, 3.6, -0.1], [-0.5, 6.8, 0.3], 5)
  // Layered umbrella blossom canopy: deep rose shadow base -> sakura pink mid -> sunlit petal-white crown
  oval(g, 0xe888a8, 0.1, 6.3, 0.1, 4.6, 2.1, 4.4, 7)
  oval(g, 0xf7b0c8, 2.7, 6.6, 1.4, 3.4, 1.9, 3.1, 7)
  oval(g, 0xf9bad0, -2.6, 6.3, 1.2, 3.3, 1.85, 3.0, 7)
  oval(g, 0xf29eb9, 0.5, 6.9, -2.5, 3.3, 1.9, 3.1, 7)
  oval(g, 0xffd7e5, -0.3, 7.8, 0.2, 3.6, 1.9, 3.4, 7)
  oval(g, 0xffe8f0, 1.8, 7.6, 0.7, 2.3, 1.35, 2.2, 6)
  oval(g, 0xffe4ee, -1.7, 7.4, -0.8, 2.2, 1.3, 2.1, 6)
  oval(g, 0x7cb369, 0.8, 5.7, 1.2, 1.6, 0.7, 1.5, 5)
  return bake(g).geometry
}

function buildWeepingSakuraGeo() {
  const g = new T.Group()
  const bark = 0x4e2d20
  // Graceful leaning trunk + arching boughs with cascading weeping blossom curtains (Shidarezakura)
  taperRod(g, bark, 0.62, 0.32, [0, 0, 0], [0.75, 4.4, 0.3], 6)
  taperRod(g, bark, 0.32, 0.14, [0.7, 4.2, 0.3], [2.9, 6.4, 1.2], 5)
  taperRod(g, bark, 0.3, 0.14, [0.7, 4.2, 0.3], [-1.8, 6.2, -1.5], 5)
  taperRod(g, bark, 0.28, 0.13, [0.7, 4.3, 0.3], [-0.4, 6.6, 2.2], 5)
  // Upper soft blush crown
  oval(g, 0xffcfe0, 0.7, 6.9, 0.3, 4.1, 2.0, 3.9, 7)
  oval(g, 0xffebf2, 0.8, 7.8, 0.2, 2.8, 1.35, 2.7, 6)
  // 6 drooping cascading blossom fronds draping softly downward
  const drapes = [
    [3.1, 4.8, 1.3, 0xf6a9c3],
    [2.2, 4.3, -1.8, 0xffc6da],
    [-1.7, 4.6, -1.6, 0xf29cb8],
    [-2.4, 4.4, 1.1, 0xffd2e2],
    [0.2, 4.5, 2.8, 0xf9b7ce],
    [0.6, 4.7, -2.5, 0xffdce8],
  ]
  for (const [dx, dy, dz, col] of drapes) {
    oval(g, col, dx, dy, dz, 1.55, 2.45, 1.45, 6)
  }
  return bake(g).geometry
}

function buildMountainSakuraGeo() {
  const g = new T.Group()
  const bark = 0x553123
  // Forked twin-trunk mountain cherry with lush rosy-magenta & soft-pink blossom clouds
  taperRod(g, bark, 0.58, 0.28, [0, 0, 0], [-1.1, 4.6, -0.4], 5)
  taperRod(g, bark, 0.52, 0.24, [0.1, 0.4, 0.1], [1.4, 4.2, 0.7], 5)
  oval(g, 0xeb84a6, -1.1, 5.8, -0.4, 3.4, 2.2, 3.2, 7)
  oval(g, 0xf8b2ca, 1.5, 5.4, 0.7, 3.1, 2.0, 3.0, 7)
  oval(g, 0xffd5e4, 0.1, 6.9, 0.1, 3.5, 2.1, 3.3, 7)
  oval(g, 0xfff0f5, -0.7, 7.6, -0.5, 2.1, 1.3, 2.0, 6)
  oval(g, 0x72aa5e, 0.7, 4.7, -0.9, 1.5, 0.75, 1.4, 5)
  return bake(g).geometry
}

function buildCypressGeo() {
  const g = new T.Group()
  tube(g, 0x5d3924, 0, 1.4, 0, 0.28, 0.42, 3.0, 5)
  tube(g, 0x2e6b4f, 0, 6.2, 0, 0.22, 1.65, 8.6, 7)
  tube(g, 0x3b7d5b, 0, 8.6, 0, 0.14, 1.15, 5.4, 7)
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

export function createChapter2World(scene: T.Scene) {
  let state = 8291
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const pick = (a: number[]) => a[Math.floor(random() * a.length)]

  const weather = climate(scene)
  const { uniforms, foliage } = weather
  const extent = ch2Extent
  const cells = extent / 5
  const capacity = 18 * (cells * cells + 4 * cells) + 55 * 70 * 9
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

  const heights = new Float32Array((cells + 1) ** 2)
  for (let i = 0; i <= cells; i++) {
    for (let j = 0; j <= cells; j++) {
      heights[i * (cells + 1) + j] = ch2Ground(j * 10 - extent, i * 10 - extent)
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
    ch2VertexColor(a[0], a[1], a[2], color).toArray(rgb, cursor)
    ch2VertexColor(b[0], b[1], b[2], color).toArray(rgb, cursor + 3)
    ch2VertexColor(c[0], c[1], c[2], color).toArray(rgb, cursor + 6)
    cursor += 9
  }

  const terrain = group(scene)
  const terrainMat = landscape(uniforms)
  let first = 0
  function flush() {
    if (cursor === first) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(pos.subarray(first, cursor), 3))
    geometry.setAttribute('color', new T.BufferAttribute(rgb.subarray(first, cursor), 3))
    const patch = new T.Mesh(geometry, terrainMat)
    patch.receiveShadow = true
    terrain.add(patch)
    first = cursor
  }

  for (let ox = -extent; ox < extent; ox += 490) {
    for (let oz = -extent; oz < extent; oz += 490) {
      for (let x = ox; x < Math.min(ox + 490, extent); x += 10) {
        for (let z = oz; z < Math.min(oz + 490, extent); z += 10) {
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
  for (let i = 0; i < 52; i++) {
    const angle = (tau * i) / 52
    const r = extent + 410 + random() * 220
    const x = r * sin(angle),
      z = r * cos(angle)
    const h = 135 + random() * 240
    if (x > 0 && abs(z) < 1300) continue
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

  // 1. South Sakura Caldera: ~1,150 lush multi-archetype swaying sakura trees blanketing the caldera & shoreline!
  const sakuraGeos = [buildAncientSakuraGeo(), buildWeepingSakuraGeo(), buildMountainSakuraGeo()]
  const sakuraBuckets: { x: number; y: number; z: number; rot: number; s: number }[][] = [[], [], []]
  const canPlaceSakura = (x: number, z: number, h: number) => {
    if (h < 1.8 || h > 118) return false
    // Keep clear of the expanded Ryokan, Hot Spring Terraces + Bathhouse, and central Torii Sanctuary core
    if (hypot(x + 195, z - 1250) < 56) return false
    if (hypot(x - 222, z - 1248) < 78) return false
    if (hypot(x, z - 1265) < 22) return false
    return true
  }
  // 1a. Curated weeping & ancient sakura framing the central lake Torii islet outer shoreline (r = 23..35)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16 + (random() - 0.5) * 0.22
    // Leave front northern approach to the Grand Water Torii open!
    if (sin(a) < -0.55 && abs(cos(a)) < 0.6) continue
    const r = 24 + random() * 10
    const x = cos(a) * r
    const z = 1265 + sin(a) * r
    const h = ch2SurfaceHeight(x, z)
    if (h > 1.2) {
      sakuraBuckets[i % 2 === 0 ? 1 : 0].push({ x, y: h - 0.9, z, rot: random() * tau, s: 1.05 + random() * 0.45 })
    }
  }
  // 1b. Dense inner caldera ring & lakeside blossom groves (720 trees around the volcanic bowl!)
  for (let i = 0; i < 1250 && sakuraBuckets[0].length + sakuraBuckets[1].length + sakuraBuckets[2].length < 740; i++) {
    const a = random() * tau
    const r = 175 + random() * 255
    const x = cos(a) * r * 1.06
    const z = 1265 + sin(a) * r
    const h = ch2SurfaceHeight(x, z)
    if (!canPlaceSakura(x, z, h)) continue
    // Favor weeping sakura near the lake shoreline, ancient & mountain sakura up the caldera walls!
    const kind = r < 235 ? (random() < 0.55 ? 1 : 0) : Math.floor(random() * 3)
    sakuraBuckets[kind].push({ x, y: h - 1.2, z, rot: random() * tau, s: 1.15 + random() * 0.85 })
  }
  // 1c. Outer southern valley & mountain foothill sakura forest (+410 trees)
  for (let i = 0; i < 950 && sakuraBuckets[0].length + sakuraBuckets[1].length + sakuraBuckets[2].length < 1150; i++) {
    const x = (random() - 0.5) * 1040
    const z = 815 + random() * 910
    const h = ch2SurfaceHeight(x, z)
    if (!canPlaceSakura(x, z, h)) continue
    const kind = Math.floor(random() * 3)
    sakuraBuckets[kind].push({ x, y: h - 1.2, z, rot: random() * tau, s: 1.1 + random() * 0.85 })
  }
  sakuraBuckets.forEach((list, idx) => {
    const mesh = new T.InstancedMesh(sakuraGeos[idx], foliage, Math.max(1, list.length))
    for (let i = 0; i < list.length; i++) {
      const it = list[i]
      dummy.position.set(it.x, it.y, it.z)
      dummy.rotation.set(0, it.rot, 0)
      dummy.scale.setScalar(it.s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.count = list.length
    mesh.castShadow = true
    scene.add(mesh)
  })

  // 2. East Crimson Cliffside Port & Flower Terraces: 280 slender Mediterranean cypresses
  const cypressMesh = new T.InstancedMesh(buildCypressGeo(), foliage, 280)
  cypressMesh.count = 0
  for (let i = 0; i < 520 && cypressMesh.count < 280; i++) {
    const x = 830 + random() * 880
    const z = (random() - 0.5) * 960
    const h = ch2SurfaceHeight(x, z)
    if (h < 6 || h > 135 || railDistance(x, z) < 18 || (x < 995 && abs(z) < 145) ||
      (abs(x - 1185) < 94 && abs(z + 255) < 86)) continue
    dummy.position.set(x, h - 0.9, z)
    dummy.rotation.set(0, random() * tau, 0)
    dummy.scale.setScalar(0.9 + random() * 1.4)
    dummy.updateMatrix()
    cypressMesh.setMatrixAt(cypressMesh.count++, dummy.matrix)
  }
  cypressMesh.castShadow = true
  scene.add(cypressMesh)

  // 3. North Golden Dune Sea: 115 genuinely unique wind-carved red-sandstone hoodoos, spires & yardangs (1 baked draw call!)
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
  for (let i = 0; i < 280 && hoodooCount < 115; i++) {
    const x = (random() - 0.5) * 980
    const z = -820 - random() * 880
    const h = ch2SurfaceHeight(x, z)
    if (h < 18 || hypot(x - 40, z + 1340) < 135 || hypot(x, z + 1040) < 95 || hypot(x + 185, z + 1175) < 175)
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
  const bakedHoodoos = bake(hoodooRoot, hoodooMat)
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
  for (let i = 0; i < 420 && basaltCount < 185; i++) {
    const x = -820 - random() * 890
    const z = (random() - 0.5) * 960
    const h = ch2SurfaceHeight(x, z)
    if (h < 16 || (x > -880 && abs(z) < 172) || hypot(x + 1265, z + 45) < 68 || hypot(x + 1095, z - 225) < 90) continue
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
  const bakedBasalt = bake(basaltRoot, hoodooMat)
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
  scene.add(crystalMesh)

  // Drifting amber-lit cumulus, low valley clouds & high sunlit cirrus wisps
  const clouds = group(scene)
  const cloudsLow = group(scene)
  const wisps = group(scene)
  const lowCloudCenters: [number, number, number][] = []
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4
    const r = 460 + random() * 780
    const x = r * sin(a),
      z = r * cos(a)
    const y = (r > 700 ? 255 : 165) + random() * 140
    for (let j = -3; j <= 3; j++) {
      const size = (4 - abs(j)) * (6 + random() * 8)
      oval(clouds, 0xfff8ea, x + j * 32, y + size * 0.35, z + random() * 26, 32 + size * 0.55, size * 0.72, 38, 7)
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12 + 0.4
    const r = 225 + (i % 3) * 110
    const x = r * sin(a),
      z = r * cos(a),
      y = 154 + (i % 4) * 14
    lowCloudCenters.push([x, y + 6, z])
    for (let j = -2; j <= 2; j++) {
      const s = (3 - abs(j)) * 7.2
      oval(cloudsLow, 0xfff9ec, x + j * 24, y + s * 0.3, z + sin(i + j) * 14, 24 + s * 0.5, s * 0.6, 28, 7)
    }
  }
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4
    const tuft = group(wisps, 840 * sin(a), 312 + 76 * sin(7 * a), 840 * cos(a))
    tuft.rotation.y = a
    for (let j = -2; j <= 2; j++)
      oval(tuft, 0xfff4dd, j * 42, 6 * cos(j + i), j * 4, 80 - 12 * abs(j), 6 + 4 * cos(j), 26, 7)
  }
  for (const g of [clouds, cloudsLow, wisps]) {
    const cloud = bake(g)
    cloud.material = weather.cloudMaterial
  }

  // Mirror water surface (Uyuni crystalline sky-mirror on salt flats + turquoise east bay + jade caldera lake!)
  const water = createWater(heights, uniforms, [], true)
  scene.add(water.surface)

  const arch = architecture(uniforms)
  const wavers: Waver[] = []
  const landmarks = buildChapter2Landmarks(scene, arch, foliage, ch2SurfaceHeight, wavers)
  const thermals = createThermals(scene, ch2ThermalSites)

  // Chapter 2 Exclusive Phenomena: Drifting Sakura Petals over South Caldera
  const petalCount = 360
  const petalPos = new Float32Array(petalCount * 3)
  const petalSeed = new Float32Array(petalCount)
  for (let i = 0; i < petalCount; i++) {
    const a = (i * 2.39996) % tau
    const r = 70 + (i % 21) * 16
    petalPos[i * 3] = cos(a) * r
    petalPos[i * 3 + 1] = 24 + (i % 14) * 9
    petalPos[i * 3 + 2] = 1265 + sin(a) * r
    petalSeed[i] = i * 0.37
  }
  const petalGeo = new T.BufferGeometry()
  petalGeo.setAttribute('position', new T.BufferAttribute(petalPos, 3))
  petalGeo.setAttribute('aSeed', new T.BufferAttribute(petalSeed, 1))
  const phenomUniforms = { clock: { value: 0 }, daylight: { value: 1 } }
  const petals = new T.Points(
    petalGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: phenomUniforms,
      vertexShader: `
        attribute float aSeed;
        uniform float clock;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float fall = fract(aSeed * 0.13 - clock * 0.045);
          p.y = 16.0 + fall * 136.0;
          p.x += sin(clock * 0.9 + aSeed) * 18.0;
          p.z += cos(clock * 0.75 + aSeed * 1.3) * 15.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float distFade = 1.0 - smoothstep(240.0, 580.0, -mv.z);
          vAlpha = sin(fall * 3.14159) * distFade * 0.9;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(860.0 / max(1.0, -mv.z), 2.0, 9.5);
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(1.0, 0.78, 0.86, vAlpha * (1.0 - smoothstep(0.2, 0.5, d)));
        }
      `,
    }),
  )
  petals.frustumCulled = false
  scene.add(petals)

  const phenomena: PhenomenaLevels = { rainbow: 0, meteors: 0, lanterns: 0, aurora: 0 }
  const flocks = {
    gulls: [landmarks.items.find((s) => s.id === 'flamingos')!.point],
    woodland: [new T.Vector3(-195, 40, 1250)],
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
      const { dark, cloud, step } = weather.update(t, camera)
      phenomUniforms.clock.value = t
      phenomUniforms.daylight.value = 1 - dark
      thermals.animate(t, 1 - dark, !!planePos)
      landmarks.animate(t)
      animateWavers(wavers, t, planePos)
      water.update(t)
      clouds.rotation.y = t * 0.009
      clouds.position.y = 2.4 * sin(t * 0.14)
      cloudsLow.rotation.y = t * 0.012
      cloudsLow.position.y = 2.0 * sin(t * 0.18 + 1.2)
      wisps.rotation.y = -t * 0.018
      clouds.scale.y = cloudsLow.scale.y = 1 - 0.19 * cloud
      wisps.scale.y = 1 - 0.32 * cloud

      const nearSakura = camera.position.z > 820 ? 1 : 0
      const isNight = dark > 0.55 ? 1 : 0
      phenomena.lanterns = nearSakura * 0.45 + isNight * 0.4
      phenomena.rainbow = (1 - dark) * (1 - cloud) * (camera.position.z < -820 ? 0.35 : 0)
      phenomena.aurora = 0
      phenomena.meteors = isNight * (1 - cloud) * 0.25
      return step
    },
  }
}
