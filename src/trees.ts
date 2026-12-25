import * as T from 'three'
import { group, mesh, tube, oval, taperRod, bake, tau } from './shapes'

const { sin, cos } = Math

function tintHex(hex: number, mult: number) {
  const c = new T.Color(hex)
  c.multiplyScalar(mult)
  return c.getHex()
}

// Low-poly faceted foliage puff (20-face icosahedron scaled organically)
function puff(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  rotY = 0,
  rotZ = 0,
) {
  const m = mesh(parent, new T.IcosahedronGeometry(1, 0), color, x, y, z)
  m.scale.set(rx, ry, rz)
  m.rotation.set(0, rotY, rotZ)
  return m
}

// ============================================================================
// 1. Six valley tree models (3 conifer silhouettes + 3 broadleaf/autumn silhouettes)
// ============================================================================
export function valleyTreeModels() {
  const bark = 0x6b4326,
    barkDark = 0x55341d,
    barkPale = 0x87674b

  // Helper for crisp, slightly staggered low-poly conifers
  function conifer(
    baseColor: number,
    tiers: [number, number, number, number, number, number][], // [y, radius, height, offsetX, offsetZ, shade]
    trunkH: number,
    trunkTop: number,
    trunkBot: number,
    sides = 6,
  ) {
    const g = group()
    tube(g, barkDark, 0, trunkH * 0.5, 0, trunkTop, trunkBot, trunkH, 5)
    tiers.forEach(([y, r, h, ox, oz, shade], idx) => {
      const tier = tube(g, tintHex(baseColor, shade), ox, y, oz, 0, r, h, sides)
      tier.rotation.y = idx * 0.55
      tier.rotation.z = ox * 0.22
      tier.rotation.x = -oz * 0.22
    })
    return bake(g)
  }

  // Model 0: Tall slender alpine spruce (0x175746)
  const spruce = conifer(
    0x175746,
    [
      [2.55, 1.85, 2.7, 0.06, -0.04, 0.84],
      [3.95, 1.55, 2.55, -0.05, 0.05, 0.94],
      [5.25, 1.22, 2.35, 0.04, 0.03, 1.04],
      [6.4, 0.82, 2.05, -0.02, -0.02, 1.15],
    ],
    2.6,
    0.16,
    0.34,
    6,
  )

  // Model 1: Layered mountain pine (0x286444, also shared by western cedar forest)
  const pine = conifer(
    0x286444,
    [
      [2.45, 2.05, 2.65, -0.07, 0.04, 0.86],
      [3.78, 1.68, 2.45, 0.08, -0.05, 0.96],
      [5.0, 1.28, 2.25, -0.04, -0.04, 1.07],
      [6.05, 0.85, 1.95, 0.03, 0.04, 1.18],
    ],
    2.5,
    0.18,
    0.36,
    6,
  )

  // Model 2: Warm broad cypress-pine (0x43854d)
  const cypress = conifer(
    0x43854d,
    [
      [2.3, 1.95, 2.5, 0.08, 0.05, 0.85],
      [3.55, 1.65, 2.35, -0.06, -0.06, 0.97],
      [4.7, 1.28, 2.15, 0.05, -0.03, 1.08],
      [5.72, 0.88, 1.85, -0.02, 0.04, 1.18],
    ],
    2.4,
    0.17,
    0.34,
    6,
  )

  // Model 3: Broad spreading meadow oak (0x809634)
  const oak = (() => {
    const g = group()
    const base = 0x809634
    taperRod(g, bark, 0.36, 0.21, [0, 0, 0], [0.1, 2.25, 0], 5)
    taperRod(g, bark, 0.17, 0.1, [0.08, 1.95, 0], [0.95, 2.95, 0.45], 4)
    taperRod(g, bark, 0.16, 0.09, [0.06, 2.05, 0], [-0.85, 3.05, -0.35], 4)
    puff(g, tintHex(base, 0.86), -0.95, 3.25, -0.35, 1.45, 1.18, 1.35, 0.3, 0.12)
    puff(g, tintHex(base, 0.92), 1.02, 3.15, 0.48, 1.38, 1.12, 1.28, 1.1, -0.1)
    puff(g, base, 0.05, 3.55, -0.58, 1.48, 1.22, 1.32, 2.1, 0.06)
    puff(g, tintHex(base, 1.14), 0.12, 4.35, 0.18, 1.42, 1.16, 1.36, 0.7, -0.05)
    return bake(g)
  })()

  // Model 4: Graceful golden birch / ginkgo (0xe8a03a)
  const birch = (() => {
    const g = group()
    const base = 0xe8a03a
    taperRod(g, barkPale, 0.3, 0.16, [0, 0, 0], [-0.12, 2.45, 0.08], 5)
    taperRod(g, barkPale, 0.14, 0.08, [-0.1, 2.05, 0.05], [0.68, 3.15, -0.25], 4)
    taperRod(g, barkPale, 0.13, 0.07, [-0.11, 2.2, 0.06], [-0.72, 3.28, 0.38], 4)
    puff(g, tintHex(base, 0.86), -0.78, 3.35, 0.42, 1.28, 1.15, 1.22, 0.5, 0.1)
    puff(g, tintHex(base, 0.96), 0.76, 3.45, -0.32, 1.22, 1.18, 1.18, 1.7, -0.08)
    puff(g, tintHex(base, 1.06), 0.0, 4.18, 0.05, 1.38, 1.32, 1.3, 2.5, 0.04)
    puff(g, tintHex(base, 1.15), 0.18, 4.98, 0.12, 0.96, 0.94, 0.94, 1.1, 0)
    return bake(g)
  })()

  // Model 5: Warm crimson-orange autumn maple (0xd96a2c)
  const maple = (() => {
    const g = group()
    const base = 0xd96a2c
    taperRod(g, barkDark, 0.34, 0.19, [0, 0, 0], [0.08, 2.15, -0.05], 5)
    taperRod(g, barkDark, 0.16, 0.09, [0.06, 1.85, -0.04], [-0.88, 2.85, 0.32], 4)
    taperRod(g, barkDark, 0.15, 0.08, [0.07, 1.95, -0.04], [0.85, 2.95, 0.25], 4)
    puff(g, tintHex(base, 0.82), -0.92, 3.05, 0.35, 1.32, 1.05, 1.25, 0.4, 0.12)
    puff(g, tintHex(base, 0.92), 0.9, 3.12, 0.28, 1.28, 1.08, 1.22, 1.4, -0.1)
    puff(g, base, 0.0, 3.35, -0.68, 1.32, 1.12, 1.2, 2.2, 0.05)
    puff(g, tintHex(base, 1.1), 0.1, 4.05, 0.08, 1.4, 1.2, 1.32, 0.9, -0.04)
    puff(g, tintHex(base, 1.2), -0.18, 4.78, -0.08, 0.92, 0.85, 0.9, 1.8, 0.06)
    return bake(g)
  })()

  return [spruce, pine, cypress, oak, birch, maple]
}

// ============================================================================
// 2. Snow-laden northern spruce (for InstancedMesh in frost peaks)
// ============================================================================
export function snowPineModel() {
  const g = group()
  const bark = 0x4c3526,
    spruce = 0x26545e,
    spruceDark = 0x1d434c,
    snow = 0xe8f6ff,
    snowShade = 0xcfe4f4

  tube(g, bark, 0, 1.8, 0, 0.32, 0.56, 3.8, 5)
  const tiers: [number, number, number, number, number][] = [
    [4.2, 3.35, 4.4, 0.08, -0.06],
    [6.7, 2.72, 4.0, -0.07, 0.08],
    [9.0, 1.95, 3.5, 0.05, 0.04],
  ]
  tiers.forEach(([y, r, h, ox, oz], i) => {
    const foliage = tube(g, i === 0 ? spruceDark : spruce, ox, y, oz, 0, r, h, 6)
    foliage.rotation.y = i * 0.52
    // Snow cap resting naturally on top of each spruce skirt (leaving dark green bough tips visible beneath)
    const cap = tube(g, i === 0 ? snowShade : snow, ox, y + 0.96, oz, 0, r * 0.86, h * 0.62, 6)
    cap.rotation.y = i * 0.52
  })
  // Rounded snowy crown tuft at apex
  puff(g, snow, 0.04, 10.65, 0.02, 0.78, 0.65, 0.78, 0.4, 0)
  return bake(g)
}

// ============================================================================
// 3. Western autumn forest instanced crown (tinted per-instance by setColorAt)
// ============================================================================
export function autumnGroveModel() {
  const g = group()
  const bark = 0x6f472d
  taperRod(g, bark, 0.78, 0.42, [0, 0, 0], [0.25, 5.2, 0.1], 5)
  taperRod(g, bark, 0.36, 0.2, [0.2, 4.4, 0.08], [-1.9, 6.8, 0.9], 4)
  taperRod(g, bark, 0.34, 0.18, [0.22, 4.6, 0.08], [2.1, 6.9, -0.7], 4)
  // Neutral bright-to-shaded cream puffs so instance colors produce rich sunlit depth
  puff(g, 0xd8c3a5, -2.2, 7.6, 1.1, 3.4, 2.8, 3.1, 0.4, 0.1)
  puff(g, 0xe5d1b4, 2.3, 7.8, -0.9, 3.3, 2.9, 3.0, 1.5, -0.08)
  puff(g, 0xf2dfc2, -0.3, 8.6, -1.6, 3.5, 3.1, 3.1, 2.3, 0.04)
  puff(g, 0xfff0d6, 0.2, 10.2, 0.3, 3.6, 3.1, 3.4, 0.9, -0.05)
  return bake(g)
}

// ============================================================================
// 4. Curved tropical island palm with arched drooping fronds & coconuts
// ============================================================================
export function addPalmTree(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  yaw: number,
) {
  const palm = group(parent, x, y, z)
  palm.scale.setScalar(scale)
  palm.rotation.y = yaw

  const trunk1 = 0x8f5b33,
    trunk2 = 0xa26c3f,
    coconut = 0x5c361c,
    frondA = 0x388456,
    frondB = 0x64a342

  // Gently curving 3-segment tapered trunk
  taperRod(palm, trunk1, 0.72, 0.56, [0, 0, 0], [0.45, 4.2, 0], 6)
  taperRod(palm, trunk2, 0.56, 0.43, [0.45, 4.1, 0], [1.35, 8.4, 0], 6)
  taperRod(palm, trunk1, 0.43, 0.32, [1.35, 8.3, 0], [2.45, 12.2, 0], 6)

  // Cluster of 3 coconuts tucked under the frond crown
  for (let c = 0; c < 3; c++) {
    const ca = (c * tau) / 3 + 0.4
    oval(palm, coconut, 2.45 + 0.45 * cos(ca), 11.72, 0.45 * sin(ca), 0.38, 0.46, 0.38, 5)
  }

  // 7 gracefully arched 2-segment palm fronds (rising then drooping outward)
  for (let k = 0; k < 7; k++) {
    const a = (k * tau) / 7
    const frond = group(palm, 2.45, 12.25, 0)
    frond.rotation.y = a
    const col = k % 2 ? frondA : frondB
    const lift = 0.28 + 0.14 * sin(k * 2.1)
    // Inner arching blade segment
    const inner = oval(frond, col, 1.9, 0.55 + lift, 0, 2.15, 0.24, 0.92, 5)
    inner.rotation.z = 0.26 + lift * 0.4
    // Outer drooping blade tip
    const outer = oval(frond, col, 4.65, 0.15 + lift * 0.6, 0, 2.15, 0.18, 0.68, 5)
    outer.rotation.z = -0.42 + lift * 0.25
  }
  // Small upright central crown shoot
  tube(palm, frondB, 2.45, 13.0, 0, 0.08, 0.35, 1.5, 5)
  return palm
}
