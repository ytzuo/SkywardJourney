import * as T from 'three'
import { climate } from './climate'
import { createWater } from './water'
import { architecture, landscape } from './surfaces'
import { group, oval, tube, taperRod, bake, tau } from './shapes'
import { animateWavers, type Waver } from './people'
import { createThermals, type ThermalSite } from './effects'
import {
  portTerrace,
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

function puff(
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
  m.rotation.set(tilt, rotY, tilt * 0.6)
  g.add(m)
  return m
}

/** Instanced curved tropical coconut palm */
function buildCoconutPalmGeo() {
  const g = new T.Group()
  const bark1 = 0x87562f
  const bark2 = 0x9b683c
  const frondA = 0x327e4c
  const frondB = 0x5c9e3e
  taperRod(g, bark1, 0.56, 0.42, [0, 0, 0], [0.45, 3.6, 0], 5)
  taperRod(g, bark2, 0.42, 0.3, [0.45, 3.5, 0], [1.25, 7.2, 0], 5)
  taperRod(g, bark1, 0.3, 0.2, [1.25, 7.1, 0], [2.15, 10.2, 0], 5)
  for (let c = 0; c < 3; c++) {
    const a = (c * tau) / 3
    oval(g, 0x58341b, 2.15 + 0.38 * cos(a), 9.8, 0.38 * sin(a), 0.32, 0.38, 0.32, 5)
  }
  for (let k = 0; k < 7; k++) {
    const a = (k * tau) / 7
    const fg = new T.Group()
    fg.position.set(2.15, 10.25, 0)
    fg.rotation.y = a
    g.add(fg)
    const col = k % 2 ? frondA : frondB
    const inner = oval(fg, col, 1.65, 0.48, 0, 1.85, 0.2, 0.78, 5)
    inner.rotation.z = 0.28
    const outer = oval(fg, col, 4.0, 0.08, 0, 1.8, 0.16, 0.58, 5)
    outer.rotation.z = -0.44
  }
  return bake(g).geometry
}

/** Instanced lush Southeast Asian rainforest banyan / broadleaf canopy tree */
function buildRainforestTreeGeo() {
  const g = new T.Group()
  const bark = 0x523622
  taperRod(g, bark, 0.72, 0.42, [0, 0, 0], [0.2, 3.4, -0.1], 5)
  taperRod(g, bark, 0.36, 0.16, [0.18, 3.0, -0.08], [2.3, 5.4, 1.1], 5)
  taperRod(g, bark, 0.34, 0.15, [0.18, 3.1, -0.08], [-2.2, 5.2, 0.9], 5)
  taperRod(g, bark, 0.32, 0.14, [0.18, 3.2, -0.08], [0.2, 5.8, -2.1], 5)
  const clusters: [number, number, number, number, number, number, number][] = [
    [2.3, 5.8, 1.1, 2.6, 1.35, 2.4, 0x245c34],
    [-2.2, 5.6, 0.9, 2.5, 1.3, 2.35, 0x2a683a],
    [0.2, 6.1, -2.1, 2.55, 1.35, 2.35, 0x205430],
    [0.0, 6.9, 0.1, 3.0, 1.55, 2.85, 0x357a40],
    [1.2, 7.6, -0.5, 2.1, 1.15, 2.0, 0x4b8e46],
    [-1.1, 7.5, 0.6, 1.95, 1.08, 1.85, 0x428642],
  ]
  clusters.forEach(([x, y, z, rx, ry, rz, col], idx) => {
    puff(g, col, x, y, z, rx, ry, rz, idx * 1.1, 0.1)
  })
  return bake(g).geometry
}

/** Instanced coastal tropical mangrove with arching stilt roots */
function buildMangroveGeo() {
  const g = new T.Group()
  const rootCol = 0x5c3e28
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    taperRod(g, rootCol, 0.22, 0.14, [cos(a) * 1.8, -1.6, sin(a) * 1.8], [cos(a) * 0.4, 2.2, sin(a) * 0.4], 5)
  }
  puff(g, 0x26663d, 0, 3.6, 0, 2.6, 1.4, 2.4, 0.4, 0.08)
  puff(g, 0x387d48, 1.2, 4.1, 0.8, 1.8, 1.05, 1.7, 1.5, -0.06)
  puff(g, 0x2f7042, -1.1, 3.9, -0.9, 1.7, 1.0, 1.65, 2.2, 0.06)
  return bake(g).geometry
}

export function createChapter3World(scene: T.Scene) {
  let state = 9417
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }

  // allowAurora = false: Equatorial Southeast Asian Archipelago never displays polar aurora!
  const weather = climate(scene, ch3Extent, false)
  const { uniforms, foliage } = weather
  const extent = ch3Extent
  const cells = extent / 5
  const capacity = 18 * (cells * cells + 4 * cells) + 1024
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

  const terrain = group(scene)
  const terrainMat = landscape(uniforms, false)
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

  // Keep vegetation cleanly off architectural plazas, dense urban quarters, craters, and docks
  function isClearForTree(x: number, z: number, h: number) {
    // Center Expanded Nanyang Old Town, Peranakan Mansions, Khoo Kongsi & Penang Hill residential clusters
    if (abs(z) > 235 && abs(z) < (z < 0 ? 466 : 392) && abs(x - portTerrace(z)) < 94) return false
    if (x > -312 && x < -25 && abs(z) < 242) return false
    if (hypot(x + 125, z - 182) < 46) return false
    if (hypot(x - 225, z + 185) < 38) return false
    // West Kek Lok Si terraces, Candi Bentar plaza, Tanah Lot & Pilgrim Harbor Town
    if (x > -1825 && x < -1585 && z > -140 && z < 30) return false
    if (x > -1500 && x < -1380 && z > -42 && z < 84) return false
    if (x > -1415 && x < -1260 && z > -365 && z < -90) return false
    if (hypot(x + 1225, z - 225) < 44) return false
    // East Horn-Roof village plateau, waterfall face & Riverside Trading Town
    if (x > 1670 && x < 1850 && z > 128 && z < 262) return false
    if (x > 1255 && x < 1415 && z > -230 && z < 185) return false
    if (hypot(x - 1910, z + 125) < 48) return false
    // South Kelimutu craters, Bromo ash sea, Padar lookout & Coastal Fishing Town
    if (hypot(x + 245, z - 1525) < 178) return false
    for (const [lx, lz, lr] of ch3VolcanoLakes) {
      if (hypot(x - lx, z - lz) < lr * 1.15) return false
    }
    if (x > -75 && x < 230 && z > 1295 && z < 1420) return false
    if (hypot(x - 252, z - 1515) < 28) return false
    // North dock & sea arch channel
    if (hypot(x + 65, z + 1355) < 40) return false
    if (h < 1.2) return false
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

  for (const [cx, cz, rx, rz, palmGoal, jungleGoal] of islandBoxes) {
    let pCount = 0
    let jCount = 0
    for (let i = 0; i < (palmGoal + jungleGoal) * 6 && (pCount < palmGoal || jCount < jungleGoal); i++) {
      const x = cx + (random() - 0.5) * 2 * rx
      const z = cz + (random() - 0.5) * 2 * rz
      const h = ch3SurfaceHeight(x, z)
      if (!isClearForTree(x, z, h)) continue

      // Coconut palms favor coastal sands, rice terrace bunds & mid-low elevations
      const isEastTerrace = cx > 1000 && hypot((x - 1630) / 230, (z + 15) / 205) < 1.0
      if (pCount < palmGoal && (h < 18 || isEastTerrace || random() < 0.25) && h < 66) {
        dummy.position.set(x, h - 0.6, z)
        dummy.rotation.set(0, random() * tau, (random() - 0.5) * 0.14)
        dummy.scale.setScalar(0.85 + random() * 0.65)
        dummy.updateMatrix()
        palmMatrices.push(dummy.matrix.clone())
        pCount++
      } else if (jCount < jungleGoal && h >= 8 && h < 115 && !isEastTerrace) {
        dummy.position.set(x, h - 1.1, z)
        dummy.rotation.set(0, random() * tau, 0)
        dummy.scale.setScalar(1.0 + random() * 0.95)
        dummy.updateMatrix()
        jungleMatrices.push(dummy.matrix.clone())
        jCount++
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
    const m = new T.InstancedMesh(geo, foliage, Math.max(1, matrices.length))
    matrices.forEach((mat, i) => m.setMatrixAt(i, mat))
    m.count = matrices.length
    m.castShadow = true
    m.receiveShadow = true
    scene.add(m)
  }
  addInstanced(palmGeo, palmMatrices)
  addInstanced(jungleGeo, jungleMatrices)
  addInstanced(mangroveGeo, mangroveMatrices)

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
  const landmarks = buildChapter3Landmarks(scene, arch, foliage, ch3SurfaceHeight, wavers)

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
      const { dark, cloud, step } = weather.update(t, camera)
      const daylight = 1 - dark
      const nightLevel = Math.max(0, Math.min(1, (dark - 0.35) / 0.45))
      lanternUniforms.clock.value = t
      lanternUniforms.night.value = nightLevel

      thermals.animate(t, daylight, !!planePos)
      landmarks.animate(t, daylight, planePos)
      animateWavers(wavers, t, planePos)
      water.update(t)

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
