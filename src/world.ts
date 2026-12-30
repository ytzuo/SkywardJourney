import { facingZ,frontage,wallLight } from './frontage'
import { mark,finishGrounding } from './grounding'
import { inletBed, saltWharf } from './southBay'
import { shrubBelt } from './scrub'
import { prepareGroves } from './groves'
import { meadow, wheatRows } from './planting'
import { driftingPoints, plume } from './particles'
import { reliefNormals } from './relief'
import { buildTerrainLod, hydrateTerrainLod } from './terrainLod'
import type { BakedWorldPack } from './bakedWorld'
import { valleyGardens, campSite, lanes, laneGrade, walkLane, villageLots, decorateCottage, addDoorPath, ridgeTent, mailPost, onLane } from './lakeside'
import { flyFormation } from './flocks'
import { valleyRoads } from './roads'
import { createWater } from './water'
import { outposts } from './outposts'
import { climate } from './climate'
import { chaletSites, extent, outerHeight, blendOuterColor, islands, gorge } from './frontier'
import { architecture, landscape, finish } from './surfaces'
import * as T from 'three'
import { group, mesh, tube, box, rod, oval, bake, V, tau } from './shapes'
import {
  createBalloon,
  createEagle,
  createGull,
  createManta,
  createSloop,
  createStag,
  createZeppelin,
} from './collectibles'
import { buildBridge, buildLighthouse, buildObservatory, buildPagoda, buildWindmill } from './landmarks'
import { addPalmTree, snowPineModel, valleyTreeModels } from './trees'
import { addPerson, addWaver, animateWavers, createWalker, type Waver } from './people'
import { createThermals } from './effects'
import { createPhenomena } from './phenomena'
import { createSkyRealm } from './skyrealm'
import { addTerrainTrail } from './trails'

export type Subject = {
  id: string
  name: string
  kind: '山河志' | '万物志'
  hint: string
  description: string
  point: T.Vector3
}
export const clamp = T.MathUtils.clamp
const { sin, cos, abs, max, pow, hypot } = Math
const bump = (x: number, z: number, r: number) => Math.exp(-(x * x + z * z) / (r * r))
export function ground(x: number, z: number) {
  const river = abs(x - 48 * sin(z * 0.012)) - 106 - 24 * cos(z * 0.023)
  const rise = max(river, abs(z) - 685)
  const hills = 26 + 13 * sin(x * 0.032 + z * 0.023) + 9 * cos(z * 0.049) + 13 * sin(x * 0.012 - z * 0.025)
  const natural = outerHeight(
    x,
    z,
    -6 +
      clamp((rise + 20) / 75, 0, 1) * (10 + hills * 0.75) +
      Math.min(112, max(0, rise - 140) * 0.39) +
      31 * bump(x + 40, z + 602, 53) +
      16 * bump(x - 92 + 11*sin(z*.055), (z - 580)*.79, 42) +
      8 * bump(x - 70, z - 612, 24) +
      23 * bump(x - 119, z - 105, 48) +
      24 * bump(x + 70, z + 285, 43) +
      17 * bump(x + 155, z - 100, 58) +
      14 * bump(x - 75, z - 402, 45),
  )
  if (abs(z+1290)<56 && abs(x)<125) {
    let bed=natural
    for(const [cx,cz,,level] of chaletSites) {
      const radius=hypot(x-cx,z-cz)
      bed=T.MathUtils.lerp(level+.015*(z-cz),bed,T.MathUtils.smoothstep(radius,22,39))
    }
    return bed
  }
  if (abs(x-campSite.x)<48 && abs(z-campSite.z)<48) {
    const d = hypot((x-campSite.x)*0.94, z-campSite.z)
    return T.MathUtils.lerp(campSite.y,natural,T.MathUtils.smoothstep(d,21,44))
  }
  return valleyRoads.grade(x, z, laneGrade(x,z,inletBed(x,z,natural)))
}

// Barycentric height on the rendered grid, including steep canyon walls.
export function surfaceHeight(x: number, z: number) {
  const a = Math.floor(x / 10) * 10,
    b = Math.floor(z / 10) * 10,
    u = (x - a) / 10,
    v = (z - b) / 10
  const east = ground(a + 10, b),
    south = ground(a, b + 10)
  return u + v <= 1
    ? ground(a, b) * (1 - u - v) + east * u + south * v
    : ground(a + 10, b + 10) * (u + v - 1) + east * (1 - v) + south * (1 - u)
}
export function clearance(x: number, z: number) {
  return Math.max(ground(x, z), surfaceHeight(x, z))
}

export function valley(scene: T.Scene, baked?: BakedWorldPack) {
  let state = 4121
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const pick = (a: number[]) => a[Math.floor(random() * a.length)]
  const items: Subject[] = []
  function add(
    id: string,
    name: string,
    kind: Subject['kind'],
    hint: string,
    description: string,
    x: number,
    y: number,
    z: number,
  ) {
    const target = { id, name, kind, hint, description, point: new V(x, y, z) }
    items.push(target)
    return target
  }
  const weather = climate(scene)
  const { foliage, uniforms } = weather
  // Shared triangular terrain, sampled at the same coordinates as surface objects.
  const cells = extent / 5
  const rimCapacity = 18 * (4 * cells) + 55 * 70 * 9
  const pos = new Float32Array(rimCapacity),
    rgb = new Float32Array(rimCapacity)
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
    for (let i = 0; i <= cells; i++)
      for (let j = 0; j <= cells; j++) heights[i * (cells + 1) + j] = ground(j * 10 - extent, i * 10 - extent)
  }
  const land = (x: number, z: number) => [
    x,
    heights[((z + extent) / 10) * (cells + 1) + (x + extent) / 10],
    z,
  ]
  const sandCol = new T.Color(0xe4c388),
    meadowCol = new T.Color(0x92b957),
    highCol = new T.Color(0x629272),
    rockCol = new T.Color(0x748789)
  function vertexTint(v: number[], out: T.Color) {
    const x = v[0],
      h = v[1],
      z = v[2]
    out
      .copy(sandCol)
      .lerp(meadowCol, T.MathUtils.smoothstep(h, 0.8, 4.4))
      .lerp(highCol, T.MathUtils.smoothstep(h, 62, 92))
      .lerp(rockCol, T.MathUtils.smoothstep(h, 106, 134))
    blendOuterColor(x, z, h, out)
    out.multiplyScalar(0.86 + 0.14 * cos(x * 0.038 + sin(z * 0.05)))
    return out
  }
  function face(a: number[], b: number[], c: number[]) {
    pos.set(a, cursor)
    pos.set(b, cursor + 3)
    pos.set(c, cursor + 6)
    vertexTint(a, color).toArray(rgb, cursor)
    vertexTint(b, color).toArray(rgb, cursor + 3)
    vertexTint(c, color).toArray(rgb, cursor + 6)
    cursor += 9
  }
  // Preserve PRNG progression so village, trees and rocks keep their original layout.
  for (let i = 0; i < 172 * 172 * 2; i++) random()
  // Generate the extension with an independent stream. The original village
  // and trees retain their locations across map updates.
  const innerSeed = state
  const shadeTerrain = reliefNormals(heights, extent)
  const terrain = group(scene)
  const grass = landscape(uniforms)
  const terrainLod = baked
    ? hydrateTerrainLod({ terrain, chunks: baked.terrainChunks, material: grass })
    : buildTerrainLod({
        terrain,
        heights,
        extent,
        material: grass,
        vertexColor: (x, y, z, out) => vertexTint([x, y, z], out),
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
    const patch = new T.Mesh(geometry, grass)
    patch.receiveShadow = true
    patch.matrixAutoUpdate = false
    patch.updateMatrix()
    terrain.add(patch)
    first = cursor
  }
  // Lower the rim into the distant foothills beyond the turn-back zone.
  for (const sign of [-1, 1])
    for (const swap of [false, true]) {
      function rim(u: number, outer: boolean) {
        const v = sign * (outer ? extent + 530 : extent)
        const x = swap ? v : u,
          z = swap ? u : v
        return [x, outer ? -7 : ground(x, z), z]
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
  state = innerSeed
  // Irregular rings of foothills and snow-capped peaks.
  for (let i = 0; i < 55; i++) {
    const angle = (tau * i) / 55,
      r = extent + 400 + random() * 225
    const x = r * sin(angle),
      z = r * cos(angle),
      heightSeed = random(),
      h = 140 + heightSeed * 270
    const apex = [x, h, z]
    let last: number[][] = []
    for (let j = 0; j <= 4; j++) {
      const row: number[][] = []
      for (let k = 0; k < 10; k++) {
        const a = (k * tau) / 10,
          rad = j * 42 * (0.81 + random() * 0.35)
        row.push(
          j === 0 ? apex : [x + rad * sin(a), h * (1 - j * 0.26 + (random() - 0.5) * 0.2), z + rad * cos(a)],
        )
      }
      if (j)
        for (let k = 0; k < 10; k++) {
          const q = (k + 1) % 10
          const col =
            j === 1 && 205 + heightSeed * 215 > 312
              ? 0xfff7e6
              : pick([0x547390, 0x67839a, 0x59798b, 0x6d8b9c])
          if (cos(angle) > 0.77) continue
          tri(last[k], row[k], row[q], col)
          if (j > 1) tri(last[k], row[q], last[q], col)
        }
      last = row
    }
  }
  flush()
  // Sample the actual triangles (not the continuous height function) so little
  // stones and wildflowers sit on the visible slope. Keep tree placement stable.
  const lots = villageLots(surfaceHeight)
  const settled = (x:number,z:number,margin:number) =>
    (abs(x-60)<19+margin && abs(z-582)<14+margin) || hypot(x-campSite.x,z-campSite.z)<14+margin || onLane(x,z,4+margin) ||
    (x>98 && x<148 && z>61 && z<93) ||
    (z< -1200 && chaletSites.some(([cx,cz])=>hypot(x-cx,z-cz)<13+margin)) ||
    lots.some(l=>(l.x-x)**2+(l.z-z)**2<(8+margin)**2)
  const scatter = group(scene)
  const terrainSeed = state
  for (let gx = -860; gx < 860; gx += 10) {
    for (let gz = -860; gz < 860; gz += 10) {
      const a = land(gx, gz),
        b = land(gx + 10, gz),
        c = land(gx + 10, gz + 10),
        d = land(gx, gz + 10)
      for (const [p0, p1, p2] of [[a, d, b], [d, c, b]]) {
        const x = p0[0],
          z = p0[2]
        if (abs(x) > 390 || abs(z) > 675 || random() > 0.14) continue
        let u = random() * 0.6,
          v = random() * (1 - u)
        const sample = (axis: number) => p0[axis] * (1 - u - v) + p1[axis] * u + p2[axis] * v
        const px = sample(0),
          y = sample(1),
          pz = sample(2)
        if (y < 0 || settled(px, pz, 2) || (px > 82 && px < 184 && pz > 65 && pz < 163)) continue
        if (y < 3.2 || (y > 74 && random() < 0.25)) {
          const r = 0.75 + random() * 1.6
          oval(scatter, pick([0x8b8073, 0xbdab8d, 0x81847d]), px, y - 0.3, pz, r * 1.4, r * 0.82, r, 5)
        } else if (y < 55 && abs(pz) < 330) {
          const tint = pick([0xffe68a, 0xf9f4d9, 0xff9744])
          for (let k = 0; k < 4; k++) {
            u = random() * 0.5
            v = random() * 0.5
            const tx = sample(0),
              ty = sample(1),
              tz = sample(2)
            tube(scatter, 0x6a903b, tx, ty + 0.22, tz, 0.08, 0.36, 0.86, 4)
            if (k % 2 === 0) oval(scatter, tint, tx, ty + 0.59, tz, 0.32, 0.23, 0.32, 4)
          }
        }
      }
    }
  }
  bake(scatter).receiveShadow = true
  state = terrainSeed

  // Split cumulus into two independent drifting decks + low valley puffs so clouds visibly glide across the sky.
  const clouds = group(scene),
    cloudsHigh = group(scene),
    cloudsLow = group(scene)
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4,
      r = 425 + random() * 805
    const x = r * sin(a),
      z = r * cos(a)
    let y = (r > 655 ? 258 : 145) + random() * 175
    // Keep drifting cumulus clouds (including ±96m outer puffs) gracefully above the Westwind Airship (r ≈ 597, y ≈ 188)
    if (abs(r - 597) < 165 && y < 245) y = 252 + (y % 48)
    const deck = i % 2 ? cloudsHigh : clouds
    for (let j = -3; j <= 3; j++) {
      const size = (4 - abs(j)) * (6 + random() * 9)
      oval(
        deck,
        0xfff9e9,
        x + j * 32,
        y + size * 0.36,
        z + random() * 29,
        32 + size * 0.6,
        size * 0.74,
        40,
        8,
      )
    }
  }
  // Low sunlit cumulus puffs gliding gently above the valley so cloud motion is unmistakable during flight.
  const lowCloudCenters: [number, number, number][] = []
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12 + 0.35
    const r = 215 + (i % 3) * 105
    const x = r * sin(a),
      z = r * cos(a),
      // Keep the low cloud deck gracefully beneath the y=242..250 floating islands
      y = 158 + (i % 4) * 14
    lowCloudCenters.push([x, y + 6, z])
    for (let j = -2; j <= 2; j++) {
      const s = (3 - abs(j)) * 7.5
      oval(cloudsLow, 0xfff9eb, x + j * 24, y + s * 0.32, z + sin(i + j) * 14, 24 + s * 0.5, s * 0.62, 28, 7)
    }
  }
  // A higher deck of sunlit cirrus wisps drifts briskly in cross-wind against the cumulus.
  const wisps = group(scene)
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4
    const tuft = group(wisps, 825 * sin(a), 310 + 81 * sin(7 * a), 825 * cos(a))
    tuft.rotation.y = a
    for (let j = -2; j <= 2; j++)
      oval(tuft, 0xfff5dc, j * 42, 6 * cos(j + i), j * 4, 81 - 12 * abs(j), 6 + 4 * cos(j), 28, 7)
  }
  for (const g of [clouds, cloudsHigh, cloudsLow, wisps]) {
    const cloud = bake(g)
    cloud.material = weather.cloudMaterial
    const { position, color } = cloud.geometry.attributes
    const shade = new T.Color(0xcabfd0),
      rim = new T.Color(0xfff9e5)
    for (let i = 0; i < position.count; i++) {
      const c = shade.clone().lerp(rim, clamp((position.getY(i) - 138) / 140, 0.25, 1))
      color.setXYZ(i, c.r, c.g, c.b)
    }
  }
  // Reuse a handful of sculpted low-poly tree models for the entire valley.
  const models = valleyTreeModels()
  for (let j = 0; j < models.length; j++) {
    const count = j < 3 ? 890 : 185
    const pines = new T.InstancedMesh(models[j].geometry, foliage, count)
    pines.count = 0
    const temp = new T.Object3D()
    for (let i = 0; i < count; i++) {
      const x = (random() - 0.5) * 1140,
        z = (random() - 0.5) * 1180,
        h = ground(x, z)
      if (
        h < 1 ||
        h > 104 ||
        hypot(x - 119, z - 105) < 26 ||
        hypot(x + 155, z - 100) < 27 ||
        hypot(x + 70, z + 285) < 22 ||
        hypot(x + 40, z + 602) < 28 ||
        abs(z + 90) < 9 ||
        hypot(x - 75, z - 402) < 26
      )
        continue
      temp.position.set(x, h - 1, z)
      temp.rotation.y = random() * tau
      temp.scale.setScalar(0.72 + random() * 2.24)
      temp.updateMatrix()
      if (!valleyRoads.near(x, z, 9) && !settled(x,z,6)) pines.setMatrixAt(pines.count++, temp.matrix)
    }
    pines.castShadow = true
    pines.receiveShadow = true
    scene.add(pines)
  }
  const oldSeed = state
  const stands = new Map<number, T.InstancedMesh>()
  const tree = new T.Object3D()

  for (let i = 0; i < 5300; i++) {
    const x = -745 - 1100 * random(),
      z = (random() - 0.5) * 1020,
      h = surfaceHeight(x, z)
    if (
      h < 3 ||
      (Math.abs(z) < 15 && x > -880) ||
      hypot(x + 965, z - 103) < 30 ||
      hypot(x + 1240, z + 50) < 30 ||
      hypot(x + 1540, z - 35) < 30
    )
      continue
    const key = Math.floor(-x / 320) * 10 + Math.floor(z / 320)
    let grove = stands.get(key)
    if (!grove) {
      grove = new T.InstancedMesh(models[1].geometry, foliage, 850)
      grove.count = 0
      grove.castShadow = true
      grove.receiveShadow = true
      stands.set(key, grove)
      scene.add(grove)
    }
    tree.position.set(x, h - 1.4, z)
    tree.scale.set(1, 1.4, 1).multiplyScalar(1.6 + random() * 2.45)
    tree.rotation.y = random() * tau
    tree.updateMatrix()
    grove.setMatrixAt(grove.count, tree.matrix)
    grove.setColorAt(grove.count++, new T.Color().setRGB(0.55 + random(), 0.74 + random(), 0.65 + random()))
  }

  const palms = group(scene)
  for (const [cx, cz, r] of islands)
    for (let i = 0; i < 9; i++) {
      const a=random()*tau, scale=.72+random()*.75
      for(let tryNo=0;tryNo<8;tryNo++){
        const bearing=a+.73*tryNo, dist=r*(.45+.38*sin(i*9.7+tryNo))
        const x=cx+sin(bearing)*dist,z=cz+cos(bearing)*dist,h=surfaceHeight(x,z)
        if(h<2 || h>24 || abs(surfaceHeight(x+2,z)-surfaceHeight(x-2,z))>2.4 ||
          abs(surfaceHeight(x,z+2)-surfaceHeight(x,z-2))>2.4) continue
        addPalmTree(palms,x,h-.55,z,scale,bearing+i*.9)
        break
      }
    }
  const bakedPalms = bake(palms)
  bakedPalms.castShadow = bakedPalms.receiveShadow = true
  const snowPineGeo = snowPineModel().geometry
  const snowPines = new T.InstancedMesh(snowPineGeo, foliage, 1020)
  snowPines.name = 'snow-spruce'
  snowPines.count = 0
  for (let i = 0; i < 1020; i++) {
    const x = (random() - 0.5) * 680,
      z = -795 - random() * 998,
      y = ground(x, z)
    if (y < 25 || y > 112 || chaletSites.some(([cx,cz])=>hypot(x-cx,z-cz)<17)) continue
    tree.position.set(x, surfaceHeight(x, z) - 1.6, z)
    tree.scale.setScalar(1 + random() * 1.6)
    tree.rotation.set(0, (i * 2.39996) % tau, 0)
    tree.updateMatrix()
    snowPines.setMatrixAt(snowPines.count++, tree.matrix)
  }
  snowPines.castShadow = true
  snowPines.receiveShadow = true
  scene.add(snowPines)
  const flocks = { gulls: [] as T.Vector3[], woodland: [new T.Vector3(119, surfaceHeight(119, 105) + 12, 105)] }
  const frontierAnchors = { tramway: new V(-18, 125, -939), dolphins: new V(-10, 4, 911) }
  const wavers: Waver[] = []
  const wildlife = outposts(scene, surfaceHeight, uniforms, foliage, flocks, frontierAnchors, wavers)
  const thermals = createThermals(scene)
  state = oldSeed
  const fixed = group(scene),
    plaster = 0xffe0aa,
    tile = 0xb6361c,
    wood = 0x653820,
    glass = 0x234458
  const chimneys: T.Vector3[] = []
  function house(lot: typeof lots[number]) {
    const { x,y,z,scale,variant,yaw } = lot
    const plaster = [0xffe0aa,0xf2ce97,0xe8dda7,0xffe9ce][variant]
    const tile = [0xb6361c,0x685953,0x98432a,0xb55832][variant]
    const shutter = [0x297269,0x496c93,0x6b812d,0x973f32][variant]
    const g = group(fixed,x,y,z)
    g.scale.setScalar(scale)
    g.rotation.y = yaw
    const entry=facingZ(g)
    frontage(entry,3,0,4)
    wallLight(entry,3.36,2.95,1.1,0)
    for(const side of [-1,1]) mark(g,4.4*side,0,0,3,3,0,.38)
    decorateCottage(g,variant,tile,shutter)
    addDoorPath(fixed,lot,surfaceHeight)
    chimneys.push(g.localToWorld(new V(2, 7.6, 0)))
    finish(box(g, plaster, 0, 1, 0, 8, 7, 6), 'plaster')
    for (const end of [-4, 4]) {
      const gable = new T.BufferGeometry()
      gable.setAttribute('position', new T.Float32BufferAttribute([end, 4, -3, end, 4, 3, end, 6.35, 0], 3))
      mesh(g, gable, plaster, 0, 0, 0)
    }
    box(g, wood, 0, 4, 0, 8.16, 0.28, 6.2)
    box(g, wood, 0, 6.52, 0, 9.3, 0.32, 0.42)
    finish(box(g, 0xbd9673, 0, -2.75, 0, 8.23, 5.5, 6.22), 'stone')
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        box(g, wood, side * 3.88, 2.23, end * 2.96, 0.32, 3.88, 0.32)
        finish(box(g, glass, side * 4.01, 2.42, end * 1.22, 0.14, 1.75, 1.18), 'lit')
      }
      box(g, wood, side * 2.46, 2.56, 3.1, 0.095, 1.46, 0.14)
      box(g, wood, side * 2.46, 1.82, 3.12, 1.56, 0.15, 0.37)
      for (const dir of [-1, 1]) box(g, shutter, side * 2.46 + dir * 0.82, 2.56, 3.065, 0.38, 1.42, 0.14)
      finish(box(g, tile, 0, 5.28, side * 1.78, 9, 0.5, 4.54), 'tile').rotation.x = side * 0.57
      finish(box(g, glass, side * 2.46, 2.56, 3.02, 1.18, 1.36, 0.12), 'lit')
    }
    if (variant!==3) for(const side of [-1,1]) {
      finish(box(g,glass,side*2.05,2.35,-3.05,1.35,1.62,0.14),'lit')
      box(g,wood,side*2.05,2.35,-3.15,0.1,1.65,0.1)
      box(g,wood,side*2.05,1.49,-3.18,1.66,0.13,0.38)
    }
    finish(box(g, wood, 0, 1.72, 3.04, 1.42, 3.44, 0.12), 'wood')
    finish(box(g, plaster, 2, 6, 0, 0.72, 3, 0.74), 'plaster')
  }
  const arch = architecture(uniforms)
  const { millY, blades } = buildWindmill(fixed, scene, ground, wavers)
  add(
    'mill',
    '风车牧场',
    '山河志',
    '从起点向右看，风车就立在金色的坡地上。',
    '清晨第一阵湖风吹过山坡，磨坊的叶片便开始转动。',
    119,
    millY + 18,
    105,
  )
  lots.forEach(house)
  valleyGardens(fixed,surfaceHeight,lots)
  buildBridge(fixed)
  add(
    'arch',
    '七孔石桥',
    '山河志',
    '沿湖向北飞，石拱横跨两岸。',
    '桥拱在湖中投下七道弯月，老飞行员常在这里练习低空飞行。',
    -36,
    20,
    -90,
  )
  const towerY = buildLighthouse(fixed, scene, ground, wavers)
  add(
    'light',
    '白帆灯塔',
    '山河志',
    '越过石桥，向北岸的湖心小岛飞去。',
    '红白相间的塔身，是穿越山雾后最先映入眼帘的航标。',
    -70,
    towerY + 26,
    -285,
  )
  const balloon = createBalloon(scene, arch, wavers)
  const aerostat = add(
    'balloon',
    '逐日号气球',
    '山河志',
    '寻找西岸上空的红黄条纹。',
    '逐日号只在风平浪静时升空，吊篮里总带着一张旧航图。',
    -118,
    158,
    -25,
  )
  const herd = [
    createStag(scene, -155, ground(-155, 100), 100, 4.25),
    createStag(scene, -138, ground(-138, 103), 103, 1.33),
    createStag(scene, -175, ground(-175, 112), 112, 1.56),
  ]
  add(
    'deer',
    '金角白尾鹿',
    '万物志',
    '西岸的草坡上，金色的鹿角高过树梢。',
    '头鹿面朝湖面，在它低头饮水前，幼鹿总会先一步跑到岸边。',
    -155,
    ground(-155, 100) + 14,
    100,
  )
  saltWharf(fixed)
  // Lakeside docks, moorings, lanterns, anglers and moored skiffs.
  const dockCoats = [0x2b688d, 0xc84e2e, 0x28786a, 0xd88b2a]
  ;[
    [45, 105],
    [-25, -285],
    [18, -602],

  ].forEach(([x, z], idx) => {
    const sign = x > 30 || z > 500 ? 1 : -1
    for (let i = 0; i < 24; i++) {
      finish(box(fixed, i % 2 ? 0xb47242 : 0xc38c56, x + sign * i * 1.5, 1.7, z, 1.42, 0.55, 6), 'wood')
      if (i % 5 === 0)
        for (const side of [-3, 3]) {
          tube(fixed, wood, x + sign * i * 1.5, 0, z + side, 0.4, 0.45, 6, 6)
          tube(fixed, 0x8f5932, x + sign * i * 1.5, 2.35, z + side, 0.36, 0.38, 0.9, 6)
        }
    }
    tube(fixed, wood, x, 6, z, 0.22, 0.22, 11)
    box(fixed, tile, x + 2, 10, z, 4, 2, 0.16)
    finish(box(fixed, 0xffbe49, x, 6.4, z + 2.4, 0.65, 0.95, 0.65), 'lit')
    rod(fixed, wood, 0.12, [x, 6.9, z], [x, 6.9, z + 2.4])
    // Seated angler fishing off the pier end + a small moored wooden rowboat
    addPerson(fixed, x - sign * 0.4, 2.0, z + 1.2, {
      coat: dockCoats[idx],
      hat: 0xf2d48c,
      scale: 1.45,
      yaw: sign > 0 ? -Math.PI / 2 : Math.PI / 2,
      sit: true,
      fishing: true,
    })
    const skiff = group(fixed, x + sign * 8, 0.35, z - 5.2)
    skiff.rotation.y = 0.22
    oval(skiff, idx % 2 ? 0x196665 : tile, 0, 0, 0, 3.6, 0.9, 1.45, 8)
    oval(skiff, plaster, 0, 0.42, 0, 3.2, 0.5, 1.25, 8)
    box(skiff, wood, 0, 0.72, 0, 0.85, 0.16, 2.4)
  })
  // Lakeside travelers' camp on the sunlit eastern cove (tents, glowing campfire & 2 campers)
  const {x:campX,z:campZ} = campSite
  const campY = surfaceHeight(campX,campZ)
  {
    const camp = group(scene, campX, campY, campZ)
    camp.name = 'tea-camp'
    camp.rotation.y = -0.55
    ridgeTent(camp,-4.7,-2.6,0.25,0xffdd91)
    ridgeTent(camp,4.6,-3.3,-0.35,0x26756b)
    mailPost(camp)
    // Campfire ring of stones + glowing ember log fire
    for (let k = 0; k < 7; k++) {
      const a = (k * tau) / 7
      oval(camp, 0x8b7e72, 1.15 * cos(a), 0.25, 1.8 + 1.15 * sin(a), 0.36, 0.25, 0.32, 5)
    }
    finish(tube(camp, 0xff9f38, 0, 0.68, 1.8, 0.14, 0.68, 1.35, 6), 'lit')
    box(camp, wood, -1.8, 0.45, 3.4, 2.8, 0.65, 0.72).rotation.y = 0.22
    addPerson(camp, -2.2, 0.6, 3.4, { coat: 0xc9492a, hat: 0xf4dca0, scale: 1.4, yaw: 2.8, sit: true })
    const campMesh = bake(camp,arch)
    campMesh.castShadow = campMesh.receiveShadow = true
    const sparks = new T.BufferGeometry()
    sparks.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:48*3},(_,i)=>
      i%3===1 ? 0.76 : Math.sin(i*2.43)*0.38),3))
    const fire=driftingPoints(sparks,uniforms,true)
    fire.position.z=1.8
    camp.add(fire)
    const campWaverOffset = new V(2.4, 0.05, 2.2).applyAxisAngle(new V(0, 1, 0), -0.55)
    addWaver(
      scene,
      campX + campWaverOffset.x,
      campY + campWaverOffset.y,
      campZ + campWaverOffset.z,
      { coat: 0x2c6b8c, hat: 0x6b4226, scale: 1.45, yaw: -1.65 },
      wavers,
    )
  }
  const coralSloop = createSloop(scene, arch, wavers)
  const water = createWater(heights, uniforms, [coralSloop.boat, ...scene.getObjectsByProperty('name', 'outrigger')])
  scene.add(water.surface)
  const sloop = add(
    'sloop',
    '珊瑚号帆船',
    '山河志',
    '沿南湾盐栈的双灯泊位向南，循出海口寻找红帆。',
    '珊瑚号从南湾盐栈起航，在两座岬角间驶入琉璃群岛，再循西侧航道返港。',
    -6,
    14,
    582,
  )

  const observatory = buildObservatory(fixed, scene, ground, wavers)
  add(
    'summit',
    '星落天文台',
    '山河志',
    '向东爬升至 180 米，找山脊上的蓝色圆顶。',
    '守夜人用黄铜望远镜记下流星坠落的方向。',
    594,
    observatory.position.y + 30,
    54,
  )

  const temple = buildPagoda(fixed, scene, ground, wavers)
  const phenomena = createPhenomena(scene, temple.position.y)
  const skyRealm = createSkyRealm(scene, arch)
  add(
    'pagoda',
    '松月四重塔',
    '山河志',
    '越过灯塔继续向北，湖尽头的小岛上立着四层青瓦。',
    '每到月圆，四层灯火就会照亮北岸的归途。',
    -40,
    temple.position.y + 28,
    -602,
  )

  const zeppelin = createZeppelin(scene, arch, wavers)
  const airship = add(
    'zeppelin',
    '西风邮艇',
    '山河志',
    '飞向西侧山脊，寻找金色的空中邮局。',
    '邮差从吊舱抛下系着红绸的信袋，风会把信送进山谷。',
    -593,
    188,
    -70,
  )
  const walkingDirection = new V()
  const walkers = [0xba4831, 0x305d87, 0x297568, 0xd58028, 0x8f4668, 0xc75c2c].map((coat, i) => {
    const w = createWalker(scene, coat, i % 2 ? 0xeebb63 : 0xf4e3bd, i % 3 === 0 ? 0xd94226 : undefined)
    w.person.scale.setScalar(1.32)
    return w
  })
  const bridgeWalkers = [0x2a668a, 0xc9482a, 0xd98a2b, 0x28786a].map((coat, i) => {
    const w = createWalker(scene, coat, i % 2 ? 0xf5dfa2 : 0x5c3a24, i % 2 ? 0xb9371e : 0xffd15c)
    w.person.scale.setScalar(1.38)
    return w
  })
  const smoke = plume('smoke', chimneys.length * 5, 1.45, 0xfff2e0, 0.46)
  const puff = new T.Object3D()
  const beam = new T.Mesh(
    new T.ConeGeometry(22, 188, 18, 1, true).translate(0, -94, 0).rotateZ(Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xffda83,
      transparent: true,
      opacity: 0.13,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  beam.position.set(-70, towerY + 35, -285)
  scene.add(smoke, beam)
  for (const lane of lanes) addTerrainTrail(fixed,surfaceHeight,lane,{width:5.4,style:'country',props:false})
  addTerrainTrail(
    fixed,
    surfaceHeight,
    [
      [-68, -285],
      [-40, -285],
    ],
    { width: 4.4, style: 'country', props: false },
  )
  for (const road of valleyRoads.roads) addTerrainTrail(fixed, surfaceHeight, road)

  const scenery = bake(fixed, arch)
  scenery.castShadow = scenery.receiveShadow = true

  const birds = Array.from({ length: 10 }, (_, i) => (i === 9 ? createEagle(scene) : createGull(scene)))
  const gulls = add(
    'gulls',
    '银翼湖鸥',
    '万物志',
    '起飞后直视前方，白色鸟群正在湖面上空盘旋。',
    '银灰色的翼尖掠过水面时，整支队伍会一起改变航向。',
    0,
    0,
    0,
  )
  flocks.gulls.push(gulls.point)
  const eagle = add(
    'eagle',
    '山地金雕',
    '万物志',
    '风车东北方，抬头寻找独自盘旋的褐色大鸟。',
    '金雕在山坡上方展开双翼，乘着暖气流缓缓升高。',
    0,
    0,
    0,
  )
  const ray = createManta(scene)
  const manta = add(
    'ray',
    '云海飞鳐',
    '万物志',
    '回头朝南飞，南端云下有一道宽阔的蓝色身影。',
    '它的双翼会拨开薄云。湖边渔民把这道影子当作晴天的预兆。',
    0,
    0,
    0,
  )
  // Four outer frontier compendium subjects ("四境远航")
  const tramwayItem = add(
    'tramway',
    '雪峰缆车',
    '山河志',
    '从霜冠雪山出发，向北寻找悬于雪谷间的红色缆车。',
    '红色车厢载着旅人缓缓滑过冰谷，窗内总有人朝掠过的双翼机挥手。',
    -18,
    125,
    -939,
  )
  const dolphinsItem = add(
    'dolphins',
    '琉璃跃豚',
    '万物志',
    '从琉璃群岛出发，低飞巡视碧蓝海湾里成群跃水的身影。',
    '四只海豚排成弧线跃出浪尖，溅起的浪花在阳光下像碎裂的琉璃。',
    -10,
    4,
    911,
  )
  add(
    'canyon',
    '丹霞悬桥',
    '山河志',
    '从丹霞峡谷出发，沿赤壁河谷向东寻找挂满红幡的吊桥。',
    '峡谷山风吹得红幡猎猎作响，徒步的旅人正从百米高空缓步过桥。',
    984,
    126,
    gorge(984),
  )
  add(
    'fireflies',
    '杉海萤湖',
    '万物志',
    '从杉海森林出发，越过金红林带飞向深处大湖，入夜可见漫湖金萤。',
    '暮色降临，数百点金萤从湖面升起，与林梢瞭望塔的灯光遥相呼应。',
    -1370,
    24,
    18,
  )
  // High-altitude Sky Realm compendium subjects ("云上奇谭")
  add(
    'skymill',
    '云端风车浮岛',
    '山河志',
    '借助热气流爬升至 230 米以上的西南云海，寻找流淌着天际瀑布的风车浮岛。',
    '云端风车在浮岛上缓缓转动，清泉从草甸边缘倾泻而下，在半空化作轻纱云雾。',
    skyRealm.windmillCenter.x,
    skyRealm.windmillCenter.y,
    skyRealm.windmillCenter.z,
  )
  add(
    'skyring',
    '云上古代石环',
    '山河志',
    '爬升至东北方 250 米高空，八根古石柱正托起一座悬浮着青晶的巨型石环门。',
    '穿行于古老石环之间，青晶方尖碑与黄铜星仪在云海之上悄然流转。',
    skyRealm.portalCenter.x,
    skyRealm.portalCenter.y,
    skyRealm.portalCenter.z,
  )
  const skyWhaleItem = add(
    'skywhale',
    '云海巨鲸',
    '万物志',
    '在 250 米以上的云海缓缓盘旋，寻找深蓝巨鲸摆动尾鳍穿云而过的身影。',
    '巨大的云鲸在流云间无声巡游，只有敢于乘风高飞的飞行员能与它并肩而行。',
    skyRealm.whalePos.x,
    skyRealm.whalePos.y,
    skyRealm.whalePos.z,
  )
  const skyJellyItem = add(
    'skyjelly',
    '发光空水母',
    '万物志',
    '在两座云端浮岛之间的高空空域，寻找半透明伞盖轻轻脉动的空水母群。',
    '它们随高空暖风舒张飘荡，黄昏与夜色降临时会在星海间泛起柔和微光。',
    skyRealm.jellyPos.x,
    skyRealm.jellyPos.y,
    skyRealm.jellyPos.z,
  )
  // Deep frontier wonders ("四境秘境")
  add(
    'seaarch',
    '琉璃海拱门',
    '山河志',
    '从琉璃群岛继续向南飞越水上集市，珊瑚浅海间矗立着可低空穿行的天然巨石拱门。',
    '海风与潮汐雕琢出宽阔的天然石拱，低空掠穿时可见拱下清澈斑斓的珊瑚礁。',
    28,
    22,
    1145,
  )
  add(
    'redarch',
    '丹霞天生桥',
    '山河志',
    '沿丹霞峡谷越过悬崖飞瀑继续向东，寻找横跨赤壁之上的天然红岩天生桥。',
    '万载风沙与河谷流水切开百米红岩，留下一道可凌空穿行的壮丽天生石拱。',
    1235,
    96,
    gorge(1235),
  )
  add(
    'auroralake',
    '极光冰湖村',
    '山河志',
    '从霜冠雪山翻越第一道雪脊向北深入，冰瀑与暖光灯标环抱的冰湖岸边藏着几座木屋。',
    '越过寒风呼啸的雪脊豁然见湖，屋檐暖灯与夜空极光在静谧冰面上交相辉映。',
    -22,
    18,
    -1345,
  )
  add(
    'spirittree',
    '杉海树灵古树',
    '万物志',
    '在杉海森林深处的萤火大湖北岸，寻找挂满暖灯的巨冠古树与朱红鸟居神社。',
    '苍劲树冠守护着隐秘的湖畔船屋与苔藓鸟居，入夜时风灯与萤火一同点亮林间。',
    -1370,
    26,
    -114,
  )
  function cloudMist(pos: T.Vector3) {
    const a = cloudsLow.rotation.y
    const ca = cos(a),
      sa = sin(a),
      dy = cloudsLow.position.y
    let best = 0
    for (const [cx, cy, cz] of lowCloudCenters) {
      const wx = cx * ca + cz * sa
      const wz = -cx * sa + cz * ca
      const wy = cy + dy
      const dist = Math.hypot((pos.x - wx) / 68, (pos.y - wy) / 24, (pos.z - wz) / 48)
      if (dist < 1) best = max(best, 1 - dist * dist)
    }
    return best
  }
  shrubBelt(scene,foliage,'valley',heights,surfaceHeight,(x,z)=>
    abs(z+90)>10 && z> -1250 && !settled(x,z,3) && !valleyRoads.near(x,z,7) &&
    hypot(x-119,z-105)>29 && hypot(x+155,z-100)>29 && hypot(x-75,z-402)>30, baked?.scrub)
  finishGrounding(scene,uniforms,0)
  const updateGroves=prepareGroves(scene,foliage,[],baked?.impostors)
  water.setReflectionHook((active, eye) => {
    updateGroves.forReflection(active, eye)
    terrainLod.forReflection(active)
  })
  const updateGrass=meadow(scene,uniforms,surfaceHeight,(x,z,y)=>!(z< -740 && Math.abs(x)<708 && y>69) && !settled(x,z,1) && !valleyRoads.near(x,z,5),false,2)
  const updateWheat=wheatRows(scene,uniforms,surfaceHeight)
  return {
    items,
    flocks,
    options: weather.options,
    terrain,
    updraft: thermals.updraft,
    thermalAt: thermals.thermalAt,
    cloudMist,
    phenomena: phenomena.state,
    animate(t: number, camera: T.Camera, planePos?: T.Vector3) {
      const { dark, rain, cloud, mist, step, refreshReflection } = weather.update(t, camera)
      updateGroves(camera.position)
      terrainLod.update(camera.position)
      updateGrass(camera.position)
      updateWheat(camera.position)
      wildlife(t, camera.position, dark, rain, planePos)
      thermals.animate(t, 1 - dark, !!planePos)
      phenomena.update(t, 1 - dark, cloud, rain, mist, weather.options.forecast, camera.position.z)
      skyRealm.animate(t, dark)
      animateWavers(wavers, t, planePos)
      tramwayItem.point.copy(frontierAnchors.tramway)
      dolphinsItem.point.copy(frontierAnchors.dolphins)
      skyWhaleItem.point.copy(skyRealm.whalePos)
      skyJellyItem.point.copy(skyRealm.jellyPos)
      beam.visible = dark > 0.04
      beam.rotation.y = t * 0.67
      beam.material.opacity = 0.15 * dark
      walkers.forEach(({ person, feet }, i) => {
        const distance = walkLane(t,i,person.position,walkingDirection)
        const {x,z} = person.position
        person.position.y = surfaceHeight(x,z)+0.42
        person.rotation.y = Math.atan2(-walkingDirection.z,walkingDirection.x)
        feet[0].rotation.z = 0.55*sin(distance*3.6)
        feet[1].rotation.z = -feet[0].rotation.z
      })
      bridgeWalkers.forEach(({ person, feet }, i) => {
        const phase = t * 0.042 + i * 1.55
        const x = -36 + 118 * sin(phase)
        const z = -90 + (i % 2 ? 2.4 : -2.4)
        person.position.set(x, 24.75, z)
        person.rotation.y = cos(phase) >= 0 ? 0 : Math.PI
        feet[0].rotation.z = 0.55 * sin(x * 3.2)
        feet[1].rotation.z = -feet[0].rotation.z
      })
      chimneys.forEach((chimney, i) => {
        for (let j = 0; j < 5; j++) {
          const phase = (t * 0.13 + j / 5 + i * 0.34) % 1
          puff.position.copy(chimney)
          puff.position.x += phase * phase * (10 + rain * 9) + sin(phase * 6 + i) * phase
          puff.position.y += phase * 14
          puff.rotation.z = i + t * 0.32
          puff.scale.setScalar(0.4 + 2.25 * sin(phase * Math.PI))
          puff.updateMatrix()
          smoke.age.setX(i * 5 + j, phase)
          smoke.setMatrixAt(i * 5 + j, puff.matrix)
        }
      })
      smoke.age.needsUpdate = true
      smoke.instanceMatrix.needsUpdate = true
      herd.forEach(
        (head, i) =>
          (head.rotation.z =
            -1.42 * T.MathUtils.smoothstep(sin(t * 0.76 + i * 2), -0.45, 0.7) + 0.035 * sin(t * 3 + i)),
      )
      coralSloop.animate(t)
      sloop.point.copy(coralSloop.boat.position)
      sloop.point.y += 14
      water.update(t, refreshReflection)
      blades.rotation.z = t * 0.47 + 0.6
      clouds.rotation.y = t * 0.0095
      clouds.position.y = 2.6 * sin(t * 0.14)
      cloudsHigh.rotation.y = t * 0.015
      cloudsHigh.position.y = 3.2 * cos(t * 0.11)
      cloudsLow.rotation.y = t * 0.012
      cloudsLow.position.y = 2.0 * sin(t * 0.18 + 1.2)
      wisps.rotation.y = -t * 0.018
      clouds.scale.y = cloudsHigh.scale.y = cloudsLow.scale.y = 1 - 0.19 * cloud
      wisps.scale.y = 1 - 0.32 * cloud
      const balloonBoost = planePos
        ? 1 - T.MathUtils.smoothstep(planePos.distanceTo(balloon.group.position), 26, 120)
        : 0
      balloon.animate(t, dark, balloonBoost)
      aerostat.point.copy(balloon.group.position)
      zeppelin.animate(t)
      airship.point.copy(zeppelin.group.position)
      birds.forEach(({ g, wings }, i) => {
        if (i !== 9) {
          flyFormation(g, wings, i, t, false)
          if (!i) gulls.point.copy(g.position)
          return
        }
        const a = t * 0.174 + 0.2
        g.position.set(158 + 91 * sin(a), 111 + 10 * sin(0.52 * t), -54 + 91 * cos(a))
        g.rotation.set(0.22*cos(0.52*t), a - Math.PI / 2, 0.27, 'YXZ')
        eagle.point.copy(g.position)
        const beat = 0.16 + 0.42 * sin(t*3.4) * T.MathUtils.smoothstep(cos(t*0.52), 0.15, 0.85)
        wings[0].rotation.z = -beat
        wings[1].rotation.z = beat
      })
      ray.animate(t)
      manta.point.copy(ray.group.position)
      return step
    },
  }
}
