import * as T from 'three'
import type { BakedScrubData, BakedScrubSet } from './bakedWorld'
import { bake, group, mesh, oval, taperRod } from './shapes'
import { crown } from './trees'
import { detailLayer } from './water'

type Region = 'valley' | 'salt' | 'islands'
const { sin, cos, hypot } = Math
const palettes = {
  valley: [0x385f32, 0x627e33, 0x81a34b, 0xacbd5a],
  salt: [0x60633b, 0x7b824e, 0x999954, 0xc8ad64],
  islands: [0x155337, 0x287b45, 0x70a339, 0x98c652],
}

let captureHook: ((data: BakedScrubData) => void) | undefined

export function setScrubCapture(fn?: (data: BakedScrubData) => void) {
  captureHook = fn
}

function bush(region: Region, snow = false) {
  const near = group(), far = group()
  const colors = snow ? [0x25433f, 0x305047, 0x456056, 0x537065] : palettes[region]
  for (let i = 0; i < 4; i++) {
    const angle = i * 2.4, r = i === 3 ? .18 : .87
    const x = cos(angle) * r, z = sin(angle) * r, y = [.48, .73, .58, 1.16][i]
    const width = i === 3 ? .96 : 1.13
    taperRod(near, 0x634630, .12, .045, [0, -.32, 0], [x, y, z], 5)
    crown(near, colors[i], x, y, z, width, .77, width * .78, angle, .17)
    if (snow) {
      oval(near, i === 3 ? 0xf0f7ff : 0xd1e3f3, x, y + .44, z, width * .94, .49, width * .76, 8)
      mesh(far, new T.IcosahedronGeometry(1, 0), 0xdeeefa, x, y + .39, z).scale.set(width, .57, width * .85)
    }
    if (i !== 2) mesh(far, new T.IcosahedronGeometry(1, 0), colors[i], x, y, z).scale.set(width, .77, width * .86)
  }
  const full = bake(near).geometry
  full.userData.distant = bake(far).geometry
  return full
}

export function extractScrubData(
  region: Region,
  heights: Float32Array,
  height: (x: number, z: number) => number,
  clear: (x: number, z: number, y: number) => boolean,
): BakedScrubData {
  const n = Math.sqrt(heights.length), half = (n - 1) * 5
  const slopeMatrices: T.Matrix4[] = [], snowMatrices: T.Matrix4[] = []
  const dummy = new T.Object3D(), up = new T.Vector3(0, 1, 0), normal = new T.Vector3()
  let seed = 0x412c
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 2; i < n - 2; i++) for (let j = 2; j < n - 2; j++) {
    const k = i * n + j, h = heights[k]
    if (h < 5 || h > 178) continue
    const dx = (heights[k + 1] - heights[k - 1]) / 20, dz = (heights[k + n] - heights[k - n]) / 20
    const slope = hypot(dx, dz)
    if (slope > .95) continue
    const x = j * 10 - half, z = i * 10 - half
    const patch = sin(.033 * x + .014 * z) + cos(.057 * z - .023 * x) + .45 * sin(.091 * x)
    const mountain = h > 27 && slope > .14
    if (rand() > (mountain ? .069 : .013) * (1 + .34 * patch)) continue
    const a = Math.atan2(dz, dx) + Math.PI / 2 + .48 * (rand() - .5)
    const count = mountain ? 3 + Math.floor(rand() * 4) : 2
    for (let l = 0; l < count; l++) {
      const run = 3.75 * (l - count * .5) + rand() * 2
      const u = x + run * cos(a) + rand() * 3 - 1.5, v = z + run * sin(a) + rand() * 3 - 1.5
      const y = height(u, v)
      if (y < 4 || !clear(u, v, y)) continue
      const gx = (height(u + 1, v) - height(u - 1, v)) * .5, gz = (height(u, v + 1) - height(u, v - 1)) * .5
      if (hypot(gx, gz) > .98) continue
      const size = (.56 + rand() * .88) * (region === 'salt' ? .78 : region === 'islands' ? 1.21 : 1)
      dummy.position.set(u, y - .16 * size, v)
      dummy.quaternion.setFromUnitVectors(up, normal.set(-gx * .83, 1, -gz * .83).normalize())
      dummy.rotateY(rand() * 6.28)
      dummy.scale.set(size, size * (.69 + .49 * rand()), size * (.78 + .41 * rand()))
      dummy.updateMatrix()
      const snowy = region === 'valley' && v < -750 && Math.abs(u) < 700 && y > 75 - 5 * sin(.08 * u)
      ;(snowy ? snowMatrices : slopeMatrices).push(dummy.matrix.clone())
    }
  }

  const tint = new T.Color()
  const pack = (matrices: T.Matrix4[], snowy: boolean): BakedScrubSet | undefined => {
    if (!matrices.length) return undefined
    const mArr = new Float32Array(matrices.length * 16)
    const cArr = new Float32Array(matrices.length * 3)
    for (let i = 0; i < matrices.length; i++) {
      matrices[i].toArray(mArr, i * 16)
      tint.setRGB(.68 + rand() * .58, .77 + rand() * .34, .67 + rand() * .48)
      if (snowy) tint.setScalar(.88 + .12 * tint.g)
      tint.toArray(cArr, i * 3)
    }
    return { count: matrices.length, matrices: mArr, colors: cArr }
  }

  return {
    slope: pack(slopeMatrices, false),
    snow: pack(snowMatrices, true),
  }
}

// Sample a sparse set of contour-parallel thickets. The height grid supplies
// the local gradient, and the actual terrain sampler roots each separate bush.
export function shrubBelt(
  scene: T.Scene,
  foliage: T.Material,
  region: Region,
  heights: Float32Array,
  height: (x: number, z: number) => number,
  clear: (x: number, z: number, y: number) => boolean,
  baked?: BakedScrubData,
) {
  const data = baked ?? extractScrubData(region, heights, height, clear)
  if (!baked) captureHook?.(data)
  if (!data.slope && !data.snow) return

  const model = bush(region)
  const winter = region === 'valley' ? bush(region, true) : model
  for (const [snowy, set] of [[false, data.slope], [true, data.snow]] as const) {
    if (!set || !set.count) continue
    const plants = new T.InstancedMesh(snowy ? winter : model, foliage, set.count)
    plants.name = snowy ? 'snow-scrub' : 'slope-scrub'
    plants.castShadow = false
    plants.receiveShadow = true
    plants.layers.set(detailLayer)
    plants.instanceMatrix.array.set(set.matrices)
    plants.instanceMatrix.needsUpdate = true
    plants.instanceColor = new T.InstancedBufferAttribute(new Float32Array(set.colors), 3)
    scene.add(plants)
  }
}
