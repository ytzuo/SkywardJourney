import * as T from 'three'
import { group, box, oval, tube, rod, taperRod, bake } from './shapes'

export type PersonOptions = {
  coat?: number
  pants?: number
  hat?: number | null
  scarf?: number
  skin?: number
  scale?: number
  yaw?: number
  wave?: boolean
  sit?: boolean
  fishing?: boolean
  spyglass?: boolean
  backpack?: boolean
}

const coats = [0xba4831, 0x2d648a, 0x28786a, 0xd88a28, 0x8d4568, 0xc95a32]

// Build a charming static low-poly villager/traveler (bakes cleanly into parent group).
export function addPerson(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  opts: PersonOptions = {},
) {
  const {
    coat = coats[0],
    pants = 0x3b312a,
    hat = 0xe8ba62,
    scarf,
    skin = 0xffc699,
    scale = 1,
    yaw = 0,
    wave = false,
    sit = false,
    fishing = false,
    spyglass = false,
    backpack = false,
  } = opts

  const p = group(parent, x, y, z)
  p.rotation.y = yaw
  p.scale.setScalar(scale)

  // Legs (standing or seated over edge/bench)
  if (sit) {
    for (const s of [-1, 1]) {
      box(p, pants, s * 0.2, 0.52, 0.28, 0.24, 0.24, 0.65)
      box(p, pants, s * 0.2, 0.16, 0.56, 0.22, 0.62, 0.24)
    }
  } else {
    for (const s of [-1, 1]) {
      box(p, pants, s * 0.19, 0.44, 0, 0.24, 0.88, 0.26)
      box(p, 0x2a211c, s * 0.19, 0.08, 0.08, 0.26, 0.16, 0.36)
    }
  }

  const hipY = sit ? 0.62 : 0.86
  // Coat / torso
  tube(p, coat, 0, hipY + 0.52, 0, 0.34, 0.48, 1.06, 7)
  // Optional warm winter scarf
  if (scarf !== undefined) {
    tube(p, scarf, 0, hipY + 1.04, 0, 0.34, 0.38, 0.22, 8)
    box(p, scarf, 0.22, hipY + 0.78, 0.28, 0.18, 0.48, 0.12).rotation.z = -0.18
  }
  // Head
  oval(p, skin, 0, hipY + 1.32, 0, 0.33, 0.36, 0.33, 8)
  // Optional hat (straw/explorer hat, knit beanie, or cap)
  if (hat !== null) {
    tube(p, hat, 0, hipY + 1.56, 0, 0.3, 0.54, 0.22, 8)
    oval(p, hat, 0, hipY + 1.66, 0, 0.3, 0.18, 0.3, 7)
  } else {
    // Simple dark hair cap
    oval(p, 0x3b2a22, 0, hipY + 1.44, -0.04, 0.34, 0.24, 0.34, 7)
  }

  // Arms (default relaxed, or waving, or holding fishing rod / spyglass)
  if (wave) {
    taperRod(p, coat, 0.13, 0.1, [0.36, hipY + 0.9, 0], [0.82, hipY + 1.58, 0.14], 6)
    oval(p, skin, 0.86, hipY + 1.66, 0.16, 0.11, 0.11, 0.11, 6)
    taperRod(p, coat, 0.13, 0.1, [-0.36, hipY + 0.9, 0], [-0.52, hipY + 0.38, 0.08], 6)
  } else if (fishing) {
    taperRod(p, coat, 0.13, 0.1, [0.34, hipY + 0.88, 0], [0.24, hipY + 0.72, 0.62], 6)
    taperRod(p, coat, 0.13, 0.1, [-0.34, hipY + 0.88, 0], [-0.14, hipY + 0.72, 0.58], 6)
    // Bamboo fishing pole & taut line dropping toward the water
    taperRod(p, 0xa8743c, 0.07, 0.025, [0.16, hipY + 0.72, 0.55], [0.16, hipY + 2.35, 4.65], 6)
    rod(p, 0xeef6fa, 0.018, [0.16, hipY + 2.35, 4.65], [0.16, -2.0, 4.95])
  } else if (spyglass) {
    taperRod(p, coat, 0.13, 0.1, [0.34, hipY + 0.9, 0], [0.16, hipY + 1.24, 0.48], 6)
    taperRod(p, coat, 0.13, 0.1, [-0.34, hipY + 0.9, 0], [-0.46, hipY + 0.42, 0.08], 6)
    taperRod(p, 0xe3a547, 0.07, 0.12, [0.12, hipY + 1.28, 0.34], [0.12, hipY + 1.38, 1.18], 7)
  } else {
    for (const s of [-1, 1]) {
      taperRod(p, coat, 0.13, 0.1, [s * 0.36, hipY + 0.88, 0], [s * 0.5, hipY + 0.36, 0.12], 6)
    }
  }

  // Optional traveler's canvas backpack
  if (backpack) {
    box(p, 0x875632, 0, hipY + 0.58, -0.44, 0.56, 0.72, 0.32)
    box(p, 0xe8cf99, 0, hipY + 0.96, -0.44, 0.52, 0.22, 0.26)
  }
  return p
}

export type Waver = {
  root: T.Group
  arm: T.Group
  baseYaw: number
  worldPos: T.Vector3
  trackYaw: boolean
}

// Build a reactive waving person whose raised arm waves eagerly when the biplane flies low nearby!
export function addWaver(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  opts: PersonOptions,
  registry: Waver[],
  trackYaw = true,
) {
  const {
    coat = coats[0],
    pants = 0x3b312a,
    hat = 0xe8ba62,
    scarf,
    skin = 0xffc699,
    scale = 1,
    yaw = 0,
    backpack = false,
  } = opts

  const p = group(parent, x, y, z)
  p.rotation.y = yaw
  p.scale.setScalar(scale)

  const body = group(p)
  for (const s of [-1, 1]) {
    box(body, pants, s * 0.19, 0.44, 0, 0.24, 0.88, 0.26)
    box(body, 0x2a211c, s * 0.19, 0.08, 0.08, 0.26, 0.16, 0.36)
  }
  const hipY = 0.86
  tube(body, coat, 0, hipY + 0.52, 0, 0.34, 0.48, 1.06, 7)
  if (scarf !== undefined) {
    tube(body, scarf, 0, hipY + 1.04, 0, 0.34, 0.38, 0.22, 8)
    box(body, scarf, 0.22, hipY + 0.78, 0.28, 0.18, 0.48, 0.12).rotation.z = -0.18
  }
  oval(body, skin, 0, hipY + 1.32, 0, 0.33, 0.36, 0.33, 8)
  if (hat !== null) {
    tube(body, hat, 0, hipY + 1.56, 0, 0.3, 0.54, 0.22, 8)
    oval(body, hat, 0, hipY + 1.66, 0, 0.3, 0.18, 0.3, 7)
  } else {
    oval(body, 0x3b2a22, 0, hipY + 1.44, -0.04, 0.34, 0.24, 0.34, 7)
  }
  // Relaxed left arm
  taperRod(body, coat, 0.13, 0.1, [-0.36, hipY + 0.9, 0], [-0.52, hipY + 0.38, 0.08], 6)
  if (backpack) {
    box(body, 0x875632, 0, hipY + 0.58, -0.44, 0.56, 0.72, 0.32)
    box(body, 0xe8cf99, 0, hipY + 0.96, -0.44, 0.52, 0.22, 0.26)
  }
  const bakedBody = bake(body)
  bakedBody.castShadow = bakedBody.receiveShadow = true

  // Pivoted waving right arm mounted at right shoulder
  const arm = group(p, 0.36, hipY + 0.9, 0)
  taperRod(arm, coat, 0.13, 0.1, [0, 0, 0], [0.46, 0.68, 0.14], 6)
  oval(arm, skin, 0.5, 0.76, 0.16, 0.11, 0.11, 0.11, 6)
  bake(arm).castShadow = true

  registry.push({ root: p, arm, baseYaw: yaw, worldPos: new T.Vector3(), trackYaw })
  return p
}

export function animateWavers(wavers: Waver[], t: number, planePos?: T.Vector3) {
  for (let i = 0; i < wavers.length; i++) {
    const w = wavers[i]
    let prox = 0
    if (planePos) {
      w.root.getWorldPosition(w.worldPos)
      const dist = w.worldPos.distanceTo(planePos)
      prox = 1 - T.MathUtils.smoothstep(dist, 22, 115)
    }
    if (prox > 0.01) {
      // Enthusiastic overhead arm-waving salute when the plane flies low nearby
      w.arm.rotation.z = -0.05 + (0.14 + 0.58 * prox) * Math.sin(t * 10.5 + i * 1.4)
      if (w.trackYaw && planePos) {
        const targetYaw = Math.atan2(planePos.x - w.worldPos.x, planePos.z - w.worldPos.z)
        const delta = Math.atan2(Math.sin(targetYaw - w.baseYaw), Math.cos(targetYaw - w.baseYaw))
        w.root.rotation.y = w.baseYaw + delta * prox
      }
    } else {
      w.arm.rotation.z = -0.22 + 0.1 * Math.sin(t * 2.1 + i * 1.4)
      if (w.trackYaw) w.root.rotation.y = w.baseYaw
    }
  }
}

// Build an animated walking villager (baked body + swinging legs).
export function createWalker(
  parent: T.Object3D,
  coat: number,
  hat = 0xeebb63,
  scarf?: number,
) {
  const person = group(parent)
  const body = group(person)
  tube(body, coat, 0, 1.32, 0, 0.34, 0.49, 1.06, 7)
  if (scarf !== undefined) tube(body, scarf, 0, 1.84, 0, 0.34, 0.38, 0.22, 7)
  oval(body, 0xffc496, 0, 2.12, 0, 0.33, 0.36, 0.33, 7)
  tube(body, hat, 0, 2.38, 0, 0.3, 0.58, 0.22, 8)
  for (const s of [-1, 1]) {
    taperRod(body, coat, 0.12, 0.09, [0, 1.66, s * 0.38], [0.12 * s, 1.14, s * 0.48], 5)
  }
  const bakedBody = bake(body)
  bakedBody.castShadow = bakedBody.receiveShadow = true
  const feet = [-1, 1].map((side) => {
    const f = box(person, 0x493324, 0, 0.42, 0.19 * side, 0.25, 0.86, 0.24)
    f.castShadow = true
    return f
  })
  return { person, feet }
}
