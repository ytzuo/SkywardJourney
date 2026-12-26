import * as T from 'three'
import { group, mesh, box, oval, tube, rod, taperRod, ring, lathe, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'
import { addPerson, addWaver, type Waver } from './people'

const { sin, cos, PI } = Math

// Helper for curved billowing sails (cambered quad mesh, DoubleSide matte).
function camberedSail(
  parent: T.Object3D,
  color: number,
  corners: [number[], number[], number[], number[]], // [bottomA, bottomB, topB, topA]
  belly: number,
  uSegs = 6,
  vSegs = 6,
) {
  const [p00, p10, p11, p01] = corners
  const positions: number[] = []
  const sample = (u: number, v: number) => {
    const b0 = p00[0] * (1 - u) + p10[0] * u
    const b1 = p00[1] * (1 - u) + p10[1] * u
    const b2 = p00[2] * (1 - u) + p10[2] * u
    const t0 = p01[0] * (1 - u) + p11[0] * u
    const t1 = p01[1] * (1 - u) + p11[1] * u
    const t2 = p01[2] * (1 - u) + p11[2] * u
    const puff = belly * sin(u * PI) * sin(v * PI)
    return [b0 * (1 - v) + t0 * v, b1 * (1 - v) + t1 * v, b2 * (1 - v) + t2 * v + puff]
  }
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = sample(i / uSegs, j / vSegs)
      const b = sample((i + 1) / uSegs, j / vSegs)
      const c = sample((i + 1) / uSegs, (j + 1) / vSegs)
      const d = sample(i / uSegs, (j + 1) / vSegs)
      positions.push(...a, ...b, ...c, ...a, ...c, ...d)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  return mesh(parent, geo, color)
}

// ============================================================================
// 1. 云海飞鳐 (Sky Manta Ray)
// Local forward: -Z, dorsal: +Y, span: ±X
// ============================================================================
export function createManta(scene: T.Scene) {
  const root = group(scene)
  const deep = 0x24496c,
    mid = 0x35698f,
    bright = 0x4b89ae,
    aqua = 0x7fd0e2,
    glow = 0xcbf4fb,
    belly = 0xffefd4,
    gill = 0xcbb394,
    gold = 0xffcf6a,
    ink = 0x162230

  // Sculpted central body (baked into 1 mesh)
  const body = group(root)
  // Main dorsal carapace & streamlined snout/stern taper
  oval(body, deep, 0, 0.35, -0.4, 6.4, 1.95, 11.4, 14)
  oval(body, mid, 0, 0.88, -1.6, 4.9, 1.45, 9.2, 12)
  // Raised central spine ridge tapering back toward the tail base
  oval(body, deep, 0, 1.55, 0.5, 1.65, 0.92, 8.8, 10)
  oval(body, mid, 0, 1.12, 7.6, 2.5, 0.85, 4.4, 10)
  // Smooth cream-ivory belly
  oval(body, belly, 0, -0.78, -0.5, 6.15, 1.38, 11.1, 14)
  oval(body, belly, 0, -0.48, 7.2, 2.35, 0.72, 4.2, 10)
  // Wide recessed crescent mouth across the snout
  oval(body, ink, 0, -0.22, -10.55, 3.3, 0.42, 0.95, 10)
  oval(body, deep, 0, 0.32, -10.1, 3.9, 0.55, 1.5, 10)
  // Dorsal luminous sky-aqua markings & crescent chevrons
  for (let i = 0; i < 5; i++) {
    const z = -6.2 + i * 2.95
    const w = 1.65 - i * 0.22
    oval(body, aqua, 0, 2.18 - i * 0.14, z, w, 0.22, 0.95, 8)
    if (i < 4) oval(body, glow, 0, 2.28 - i * 0.14, z + 0.15, w * 0.52, 0.16, 0.45, 6)
  }
  for (const s of [-1, 1]) {
    // Shoulder chevron patches & luminous spots
    oval(body, aqua, s * 3.1, 1.52, -4.4, 1.9, 0.28, 1.15, 8).rotation.y = s * 0.48
    oval(body, glow, s * 3.3, 1.62, -4.4, 0.95, 0.18, 0.55, 6).rotation.y = s * 0.48
    oval(body, aqua, s * 3.7, 1.32, -1.2, 1.5, 0.22, 0.85, 7).rotation.y = s * 0.35
    oval(body, glow, s * 2.6, 1.46, 2.4, 0.75, 0.18, 0.55, 6)
    // Ventral gill slits (5 pairs)
    for (let g = 0; g < 5; g++) {
      box(body, gill, s * (2.25 - g * 0.16), -1.78 + g * 0.08, -5.6 + g * 1.45, 1.35 - g * 0.12, 0.14, 0.22)
        .rotation.y = s * 0.22
    }
    // Sculpted curved cephalic lobes (horn-like front fins curving gently inward)
    taperRod(body, deep, 1.12, 0.85, [s * 4.35, 0.05, -9.2], [s * 4.45, -0.08, -12.4], 8)
    taperRod(body, mid, 0.85, 0.42, [s * 4.45, -0.08, -12.4], [s * 3.35, -0.25, -15.4], 8)
    taperRod(body, belly, 0.62, 0.28, [s * 3.9, -0.35, -9.5], [s * 3.1, -0.42, -14.8], 7)
    // Raised eye ridge, golden iris, dark pupil & bright specular dot
    oval(body, deep, s * 4.95, 0.42, -8.35, 0.95, 0.55, 1.25, 8)
    oval(body, gold, s * 5.42, 0.18, -8.55, 0.48, 0.46, 0.54, 8)
    oval(body, ink, s * 5.74, 0.18, -8.68, 0.24, 0.3, 0.32, 7)
    oval(body, glow, s * 5.84, 0.3, -8.84, 0.1, 0.1, 0.1, 5)
    // Pelvic fins flanking tail root
    const pelv = new T.Shape()
    pelv.moveTo(0, 0)
    pelv.quadraticCurveTo(s * 2.2, 0.4, s * 3.4, 2.3)
    pelv.quadraticCurveTo(s * 1.8, 3.6, 0, 2.8)
    pelv.closePath()
    const pf = extrude(body, mid, pelv, 0.32, 0.08, s * 1.4, -0.1, 8.6)
    pf.rotation.x = PI / 2
    pf.rotation.y = -s * 0.12
  }
  // Small swept dorsal fin at tail base
  const dFin = new T.Shape()
  dFin.moveTo(0, 0)
  dFin.quadraticCurveTo(0.8, 2.1, 2.8, 2.35)
  dFin.quadraticCurveTo(2.4, 0.8, 3.4, 0)
  dFin.closePath()
  const df = extrude(body, deep, dFin, 0.32, 0.08, 0, 1.05, 8.4)
  df.rotation.y = -PI / 2
  const bakedManta = bake(body)
  bakedManta.castShadow = bakedManta.receiveShadow = true

  // Two-stage articulated undulating wings (inner + outer per side)
  const innerWings: T.Group[] = []
  const outerWings: T.Group[] = []
  for (const s of [-1, 1]) {
    const inner = group(root, s * 4.3, 0.12, -0.6)
    const inShape = new T.Shape()
    // Shape X = span outward (0 .. s*11.2), Shape Y = Z aft (-7.6 leading .. +7.8 trailing)
    inShape.moveTo(0, -7.2)
    inShape.quadraticCurveTo(s * 5.2, -5.8, s * 11.2, -1.6)
    inShape.lineTo(s * 11.2, 4.4)
    inShape.quadraticCurveTo(s * 5.6, 5.2, 0, 7.6)
    inShape.closePath()
    const inTop = extrude(inner, mid, inShape, 0.56, 0.14, 0, 0.22, 0)
    inTop.rotation.x = PI / 2
    // Cream belly veneer under inner wing
    const inBelly = extrude(inner, belly, inShape, 0.26, 0.06, 0, -0.22, 0)
    inBelly.rotation.x = PI / 2
    inBelly.scale.set(0.95, 0.92, 1)
    // Bright aqua leading edge stripe & wing pattern dots
    taperRod(inner, aqua, 0.34, 0.24, [s * 0.4, 0.44, -6.7], [s * 11.0, 0.36, -1.35], 7)
    oval(inner, bright, s * 5.2, 0.46, 0.4, 4.4, 0.26, 2.8, 8).rotation.y = -s * 0.25
    oval(inner, aqua, s * 4.8, 0.56, -2.1, 1.85, 0.18, 0.95, 7).rotation.y = -s * 0.35
    oval(inner, glow, s * 7.8, 0.52, -0.6, 1.35, 0.16, 0.72, 6).rotation.y = -s * 0.32
    oval(inner, glow, s * 5.6, 0.52, 2.1, 0.95, 0.15, 0.65, 6)
    const bakedInner = bake(inner)
    bakedInner.castShadow = bakedInner.receiveShadow = true

    // Outer swept wingtip mounted at outer edge of inner wing
    const outer = group(inner, s * 10.9, 0.04, 1.2)
    const outShape = new T.Shape()
    outShape.moveTo(0, -2.85)
    outShape.quadraticCurveTo(s * 6.5, -1.2, s * 12.6, 3.6)
    outShape.quadraticCurveTo(s * 11.4, 5.1, s * 8.8, 4.8)
    outShape.quadraticCurveTo(s * 4.6, 3.8, 0, 3.2)
    outShape.closePath()
    const outTop = extrude(outer, bright, outShape, 0.34, 0.09, 0, 0.12, 0)
    outTop.rotation.x = PI / 2
    const outBelly = extrude(outer, belly, outShape, 0.16, 0.04, 0, -0.14, 0)
    outBelly.rotation.x = PI / 2
    outBelly.scale.set(0.92, 0.88, 1)
    // Pale sky-aqua wingtip blaze & leading trim
    taperRod(outer, glow, 0.22, 0.1, [s * 0.1, 0.28, -2.55], [s * 12.1, 0.18, 3.45], 6)
    oval(outer, aqua, s * 5.4, 0.3, 1.1, 3.2, 0.14, 1.25, 7).rotation.y = -s * 0.38
    oval(outer, glow, s * 8.6, 0.26, 2.7, 2.0, 0.12, 0.72, 6).rotation.y = -s * 0.42
    const bakedOuter = bake(outer)
    bakedOuter.castShadow = bakedOuter.receiveShadow = true

    innerWings.push(inner)
    outerWings.push(outer)
  }

  // Segmented articulated whip tail (4 linked segments + delicate glowing tail ribbon)
  const tailSegs: T.Group[] = []
  let tailParent: T.Object3D = root
  const segLens = [6.2, 5.8, 5.2, 4.6]
  const segRadii = [0.68, 0.46, 0.3, 0.18, 0.08]
  for (let i = 0; i < segLens.length; i++) {
    const seg = group(tailParent, 0, i === 0 ? 0.12 : 0, i === 0 ? 10.6 : segLens[i - 1])
    const len = segLens[i]
    taperRod(seg, i < 2 ? deep : mid, segRadii[i], segRadii[i + 1], [0, 0, 0], [0, 0, len], 7)
    // Subtle aqua dorsal finlets along the whip tail
    if (i < 3) {
      oval(seg, aqua, 0, segRadii[i] * 0.75 + 0.12, len * 0.5, 0.12, 0.38 - i * 0.07, len * 0.32, 5)
    } else {
      // Delicate glowing aqua-ivory forked ribbon tip
      for (const s of [-1, 1]) {
        const rib = new T.Shape()
        rib.moveTo(0, 0)
        rib.quadraticCurveTo(s * 0.9, 1.8, s * 0.45, 4.4)
        rib.quadraticCurveTo(s * 0.15, 2.4, 0, 1.6)
        rib.closePath()
        const rf = extrude(seg, glow, rib, 0.08, 0.02, 0, 0, len * 0.65)
        rf.rotation.x = PI / 2
      }
    }
    bake(seg).castShadow = true
    tailSegs.push(seg)
    tailParent = seg
  }

  return {
    group: root,
    animate(t: number) {
      const a = t * 0.101
      root.position.set(95 * sin(a), 123 + 10 * sin(t * 0.45), 422 + 49 * cos(a))
      const dx = 95 * cos(a),
        dz = -49 * sin(a)
      const yaw = Math.atan2(-dx, -dz)
      root.rotation.set(0.08 * sin(t * 0.9), yaw, 0.14 * sin(t * 0.68), 'YXZ')
      const wave = t * 1.48
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1
        innerWings[i].rotation.z = s * (0.04 + 0.23 * sin(wave))
        outerWings[i].rotation.z = s * (0.05 + 0.34 * sin(wave - 0.92))
      }
      for (let k = 0; k < tailSegs.length; k++) {
        tailSegs[k].rotation.x = 0.085 * sin(wave - 0.72 * (k + 1))
        tailSegs[k].rotation.y = 0.095 * sin(t * 0.92 - 0.68 * k)
      }
    },
  }
}

// ============================================================================
// 2. 逐日号气球 (Sun-Chaser Hot Air Balloon)
// ============================================================================
export function createBalloon(scene: T.Scene, arch: T.MeshStandardMaterial, wavers: Waver[] = []) {
  const root = group(scene, -118, 158, -25)
  const crimson = 0xb92c1b,
    gold = 0xffbc46,
    ivory = 0xfff0c8,
    jade = 0x195e63,
    wood = 0x6f3e23,
    wicker = 0xa86f3b,
    wickerDark = 0x86542a,
    leather = 0x4b2819,
    brass = 0xe3a849,
    iron = 0x2a363d,
    sand = 0xe6cb98

  const staticParts = group(root)

  // Teardrop Montgolfier envelope profile [radius, y]
  const profile: [number, number][] = [
    [3.15, -14.2],
    [4.4, -12.0],
    [6.9, -8.8],
    [10.2, -4.6],
    [12.9, -0.2],
    [14.25, 3.8],
    [13.85, 7.6],
    [11.75, 11.4],
    [8.2, 14.3],
    [3.8, 16.0],
    [0.01, 16.6],
  ]
  const gores = 16
  for (let i = 0; i < gores; i++) {
    const a = (tau * i) / gores
    const goreColor = i % 2 ? gold : crimson
    // Slightly puffed meridian gore (3 horizontal segments per gore)
    const goreProfile = profile.map(([r, y]) => [r, y] as [number, number])
    lathe(staticParts, goreColor, goreProfile, 0, 0, 0, 3, a, tau / gores)
    // Cream meridian seam piping along lower-to-upper envelope
    for (let k = 0; k < profile.length - 2; k++) {
      const [r0, y0] = profile[k]
      const [r1, y1] = profile[k + 1]
      rod(
        staticParts,
        ivory,
        0.11,
        [(r0 + 0.08) * cos(a), y0, (r0 + 0.08) * sin(a)],
        [(r1 + 0.08) * cos(a), y1, (r1 + 0.08) * sin(a)],
      )
    }
    // Suspension cable from lower skirt seam down to load ring
    rod(
      staticParts,
      iron,
      0.075,
      [3.15 * cos(a), -14.1, 3.15 * sin(a)],
      [2.85 * cos(a), -16.8, 2.85 * sin(a)],
    )
    // Equatorial golden diamond ornament (local group guarantees flush upright alignment 360 deg)
    const midA = a + tau / (gores * 2)
    const ornament = group(staticParts, 14.42 * cos(midA), 3.6, 14.42 * sin(midA))
    ornament.rotation.y = -midA
    box(ornament, i % 2 ? crimson : gold, 0, 0, 0, 0.24, 1.85, 1.85).rotation.x = PI / 4
    // Scalloped bunting flag around load ring
    const flagColor = [crimson, gold, jade, ivory][i % 4]
    const flag = tube(staticParts, flagColor, 3.15 * cos(midA), -17.45, 3.15 * sin(midA), 0.55, 0.02, 1.1, 3)
    flag.rotation.y = -midA
  }
  // Equatorial jade-teal belly band hugging the exact envelope curve (zero clipping)
  lathe(
    staticParts,
    jade,
    [
      [13.86, 1.9],
      [14.34, 3.6],
      [14.34, 5.2],
    ],
    0,
    0,
    0,
    48,
  )
  ring(staticParts, ivory, 0, 5.2, 0, 14.38, 0.22, 6, 48).rotation.x = PI / 2
  ring(staticParts, ivory, 0, 1.9, 0, 13.9, 0.22, 6, 48).rotation.x = PI / 2
  // Upper decorative shoulder ring & crimson-brass crown rosette cap
  ring(staticParts, brass, 0, 11.4, 0, 11.82, 0.18, 6, 28).rotation.x = PI / 2
  tube(staticParts, crimson, 0, 16.45, 0, 1.8, 3.4, 0.75, 16)
  tube(staticParts, brass, 0, 16.9, 0, 0.55, 1.15, 0.65, 12)
  ring(staticParts, brass, 0, 17.5, 0, 0.48, 0.1, 6, 12)

  // Fireproof ivory throat skirt & dark inner throat + load ring
  tube(staticParts, ivory, 0, -15.05, 0, 3.32, 3.05, 1.9, 16)
  tube(staticParts, leather, 0, -15.95, 0, 3.12, 3.08, 0.34, 16)
  tube(staticParts, iron, 0, -14.7, 0, 2.9, 2.75, 1.4, 14)
  ring(staticParts, brass, 0, -16.85, 0, 2.9, 0.19, 8, 24).rotation.x = PI / 2

  // Burner assembly (brass square frame + twin burner coils + fuel risers)
  const bSize = 1.45
  for (const s of [-1, 1]) {
    box(staticParts, brass, 0, -17.65, s * bSize, bSize * 2, 0.18, 0.18)
    box(staticParts, brass, s * bSize, -17.65, 0, 0.18, 0.18, bSize * 2)
    // Twin burner nozzles & heat coils
    tube(staticParts, iron, s * 0.58, -17.45, 0, 0.38, 0.28, 0.68, 10)
    ring(staticParts, brass, s * 0.58, -17.18, 0, 0.42, 0.08, 6, 14).rotation.x = PI / 2
    for (const k of [-1, 1]) {
      // Corner leather-wrapped uprights from basket to burner frame
      rod(staticParts, wood, 0.14, [s * 2.12, -21.2, k * 2.12], [s * bSize, -17.65, k * bSize])
      // Suspension cables from load ring to uprights
      rod(staticParts, iron, 0.075, [s * 2.05, -16.85, k * 2.05], [s * bSize, -17.65, k * bSize])
    }
  }

  // Detailed hollow woven wicker gondola (basket y = -25.1 .. -21.2, width 4.6 x 4.6)
  const bw = 4.6,
    bh = 3.7,
    bt = 0.34,
    by = -23.15
  finish(box(staticParts, wood, 0, -25.0, 0, bw + 0.2, 0.38, bw + 0.2), 'wood')
  for (const s of [-1, 1]) {
    finish(box(staticParts, wicker, 0, by, s * (bw / 2 - bt / 2), bw, bh, bt), 'wood')
    finish(box(staticParts, wicker, s * (bw / 2 - bt / 2), by, 0, bt, bh, bw - bt * 2), 'wood')
    // Padded dark-leather bolster rim
    tube(staticParts, leather, 0, -21.25, s * (bw / 2 - 0.12), 0.27, 0.27, bw + 0.15, 8).rotation.z = PI / 2
    tube(staticParts, leather, s * (bw / 2 - 0.12), -21.25, 0, 0.27, 0.27, bw + 0.15, 8).rotation.x = PI / 2
    // Woven horizontal rattan rib stripes
    for (let r = 0; r < 4; r++) {
      const ry = -24.4 + r * 0.85
      box(staticParts, wickerDark, 0, ry, s * (bw / 2 + 0.03), bw + 0.14, 0.16, 0.12)
      box(staticParts, wickerDark, s * (bw / 2 + 0.03), ry, 0, 0.12, 0.16, bw + 0.14)
    }
    // Reinforced corner leather straps
    for (const k of [-1, 1]) {
      box(staticParts, leather, s * (bw / 2 - 0.02), by, k * (bw / 2 - 0.02), 0.42, bh + 0.12, 0.42)
    }
    // Twin brass fuel cylinders tucked inside corners
    tube(staticParts, brass, s * 1.45, -23.35, -1.45, 0.44, 0.44, 2.75, 10)
    oval(staticParts, brass, s * 1.45, -21.98, -1.45, 0.44, 0.25, 0.44, 8)
    rod(staticParts, iron, 0.06, [s * 1.45, -21.8, -1.45], [s * 0.65, -17.65, -0.3])
    // Sandbags (ballast pouches) hung outside the basket
    for (const off of [-1.25, 0, 1.25]) {
      const sx = s * (bw / 2 + 0.42)
      rod(staticParts, wood, 0.04, [s * (bw / 2), -21.3, off], [sx, -22.25, off])
      oval(staticParts, sand, sx, -22.75, off, 0.36, 0.62, 0.38, 7)
      tube(staticParts, leather, sx, -22.28, off, 0.16, 0.24, 0.22, 6)
    }
  }
  // Explorer props: rolled old nautical chart ("旧航图") + red ribbon + brass spyglass + glowing lantern
  const chart = group(staticParts, 0.55, -21.02, 1.98)
  chart.rotation.set(0.08, 0.28, 0.05)
  tube(chart, ivory, 0, 0, 0, 0.22, 0.22, 2.35, 10).rotation.z = PI / 2
  tube(chart, crimson, 0, 0, 0, 0.24, 0.24, 0.26, 10).rotation.z = PI / 2
  // Brass nameplate on basket front
  box(staticParts, brass, 0, -22.4, bw / 2 + 0.12, 1.95, 0.68, 0.1)
  // Hanging navigation lantern off front-right corner (glows warmly at dusk/night)
  rod(staticParts, iron, 0.06, [bw / 2, -21.1, bw / 2], [bw / 2 + 0.65, -21.25, bw / 2 + 0.55])
  tube(staticParts, brass, bw / 2 + 0.65, -21.55, bw / 2 + 0.55, 0.22, 0.38, 0.32, 8)
  finish(tube(staticParts, gold, bw / 2 + 0.65, -22.05, bw / 2 + 0.55, 0.28, 0.26, 0.72, 8), 'lit')
  tube(staticParts, brass, bw / 2 + 0.65, -22.48, bw / 2 + 0.55, 0.34, 0.2, 0.22, 8)

  // Spyglass aeronaut baked in basket; waving aeronaut mounted on root for reactive flyby salute
  addPerson(staticParts, 0.85, -23.55, -0.35, {
    coat: 0xc97b28,
    hat: 0xf4dc9e,
    scarf: jade,
    scale: 1.46,
    yaw: -0.7,
    spyglass: true,
  })
  const baked = bake(staticParts, arch)
  baked.castShadow = baked.receiveShadow = true
  addWaver(
    root,
    -0.78,
    -23.55,
    0.55,
    {
      coat: 0x2c6487,
      hat: 0x6b3d22,
      scarf: crimson,
      scale: 1.5,
      yaw: 0.4,
    },
    wavers,
    false,
  )

  // Animated burner flame + warm pulsing lantern halo illuminating the envelope at dusk/night
  const flame = group(root, 0, -17.05, 0)
  const outerFlame = new T.Mesh(
    new T.ConeGeometry(0.95, 2.85, 10).translate(0, 1.42, 0),
    new T.MeshBasicMaterial({ color: 0xff7b22, transparent: true, opacity: 0.88 }),
  )
  const innerFlame = new T.Mesh(
    new T.ConeGeometry(0.5, 1.85, 8).translate(0, 0.95, 0),
    new T.MeshBasicMaterial({ color: 0xfff199 }),
  )
  flame.add(outerFlame, innerFlame)
  const glowPts = profile.slice(0, 7).map(([r, y]) => new T.Vector2(r * 1.014, y))
  const lanternGlowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { strength: { value: 0 } },
    vertexShader: `varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float strength; varying float vY;
      void main(){
        float g = smoothstep(5.5, -13.8, vY);
        vec3 col = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.85, 0.42), g * g);
        gl_FragColor = vec4(col, strength * g * 0.52);
      }`,
  })
  const lanternGlow = new T.Mesh(new T.LatheGeometry(glowPts, 24), lanternGlowMat)
  root.add(lanternGlow)

  return {
    group: root,
    animate(t: number, dark = 0, boost = 0) {
      root.position.y = 158 + 4 * sin(t * 0.36) + 2.4 * boost
      root.rotation.set(0.022 * cos(t * 0.39), 0.14 * sin(t * 0.19), 0.032 * sin(t * 0.48), 'YXZ')
      const basePulse = 0.68 + 0.46 * (0.5 + 0.5 * sin(t * 6.8)) * (0.6 + 0.4 * sin(t * 2.1 + 0.7))
      const flare = basePulse + boost * (1.15 + 0.35 * sin(t * 16.5))
      const wide = 0.86 + 0.18 * sin(t * 9.3) + boost * 0.48
      flame.scale.set(wide, flare, 0.86 + 0.18 * cos(t * 8.1) + boost * 0.48)
      const glowLevel = Math.max(dark * (0.55 + 0.45 * basePulse), boost * (0.72 + 0.28 * sin(t * 14)))
      lanternGlow.visible = glowLevel > 0.03
      lanternGlowMat.uniforms.strength.value = glowLevel
    },
  }
}

// ============================================================================
// 3. 西风邮艇 (Westwind Postal Airship / Zeppelin)
// Local length: Z (-49 prow .. +49 stern), max radius ~17.2
// ============================================================================
export function createZeppelin(scene: T.Scene, arch: T.MeshStandardMaterial, wavers: Waver[] = []) {
  const root = group(scene, -593, 188, -70)
  const goldHull = 0xffd58a,
    ochre = 0xe8b25c,
    ivory = 0xfff1cc,
    jade = 0x196665,
    red = 0xb9341d,
    wood = 0x6b3a22,
    brass = 0xe3a447,
    iron = 0x26323a,
    glass = 0x234458

  const staticParts = group(root)

  // Streamlined classic cigar hull along Z (LatheGeometry around Y, rotated +PI/2 around X -> Y becomes +Z)
  const hullProfile: [number, number][] = [
    [0.01, -48.5],
    [4.4, -46.2],
    [9.4, -41.5],
    [13.6, -34.0],
    [16.1, -24.5],
    [17.2, -13.0],
    [17.3, -1.0],
    [16.5, 11.5],
    [14.5, 23.0],
    [11.2, 33.0],
    [6.8, 41.2],
    [2.6, 46.2],
    [0.01, 48.5],
  ]
  const hull = lathe(staticParts, goldHull, hullProfile, 0, 0, 0, 20)
  hull.rotation.x = PI / 2

  // Helper to sample exact hull radius at any Z along the cigar profile
  const hullRadius = (z: number) => {
    for (let k = 0; k < hullProfile.length - 1; k++) {
      const [r0, z0] = hullProfile[k]
      const [r1, z1] = hullProfile[k + 1]
      if (z >= z0 && z <= z1) return r0 + ((r1 - r0) * (z - z0)) / (z1 - z0)
    }
    return 0
  }
  // Hull-hugging jade-teal transverse bands (exact 20-segment alignment, zero clipping)
  for (const [zStart, zEnd] of [
    [-35.2, -31.8],
    [-5.0, 0.2],
    [21.4, 25.4],
  ]) {
    const zMid = (zStart + zEnd) * 0.5
    const band = lathe(
      staticParts,
      jade,
      [
        [hullRadius(zStart) + 0.16, zStart],
        [hullRadius(zMid) + 0.18, zMid],
        [hullRadius(zEnd) + 0.16, zEnd],
      ],
      0,
      0,
      0,
      20,
    )
    band.rotation.x = PI / 2
    for (const zEdge of [zStart, zEnd]) {
      const trim = lathe(
        staticParts,
        ivory,
        [
          [hullRadius(zEdge - 0.25) + 0.24, zEdge - 0.25],
          [hullRadius(zEdge + 0.25) + 0.24, zEdge + 0.25],
        ],
        0,
        0,
        0,
        20,
      )
      trim.rotation.x = PI / 2
    }
  }
  // Longitudinal structural ribs (8 subtle ochre ridges) & hull-hugging flank postal stripes
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8 + PI / 8
    const ca = cos(a),
      sa = sin(a)
    for (let k = 1; k < hullProfile.length - 2; k++) {
      const [r0, z0] = hullProfile[k]
      const [r1, z1] = hullProfile[k + 1]
      rod(staticParts, ochre, 0.16, [(r0 + 0.1) * ca, (r0 + 0.1) * sa, z0], [(r1 + 0.1) * ca, (r1 + 0.1) * sa, z1])
    }
  }
  for (const s of [-1, 1]) {
    // Hull-hugging curved crimson & ivory postal stripes following the exact hull contour
    for (let k = 2; k < hullProfile.length - 3; k++) {
      const [r0, z0] = hullProfile[k]
      const [r1, z1] = hullProfile[k + 1]
      for (const dy of [-0.72, 0.72]) {
        rod(staticParts, red, 0.52, [s * (r0 + 0.06), dy, z0], [s * (r1 + 0.06), dy, z1])
      }
      rod(staticParts, ivory, 0.26, [s * (r0 + 0.18), 0, z0], [s * (r1 + 0.18), 0, z1])
    }
    // Winged letter emblem flush on mid-hull flank
    box(staticParts, ivory, s * 17.55, 0, -2.5, 0.25, 4.6, 7.2)
    box(staticParts, red, s * 17.64, 0, -2.5, 0.2, 3.6, 6.2)
    rod(staticParts, ivory, 0.22, [s * 17.7, 1.7, -5.4], [s * 17.7, -0.3, -2.5])
    rod(staticParts, ivory, 0.22, [s * 17.7, 1.7, 0.4], [s * 17.7, -0.3, -2.5])
  }

  // Brass mooring nose cone, collar & spike at prow (-Z)
  tube(staticParts, brass, 0, 0, -47.6, 3.2, 0.9, 2.8, 16).rotation.x = PI / 2
  ring(staticParts, red, 0, 0, -46.2, 4.45, 0.28, 6, 18)
  taperRod(staticParts, brass, 0.55, 0.1, [0, 0, -48.6], [0, 0, -53.2], 8)
  // Stern tail cone cap (+Z)
  tube(staticParts, brass, 0, 0, 47.4, 0.7, 2.4, 2.4, 14).rotation.x = PI / 2

  // Belly structural keel spine connecting hull down to gondola
  box(staticParts, wood, 0, -16.8, -1.5, 3.6, 2.4, 44)
  box(staticParts, brass, 0, -17.9, -1.5, 4.1, 0.45, 44)

  // 4-fin cruciform swept empennage (top, bottom, port, starboard) + bracing wires
  const finShape = new T.Shape()
  // Shape X = Z along tail (0..19.2), Shape Y = radial outward from r=3.2 (0..17.2)
  finShape.moveTo(0, 9.5)
  finShape.lineTo(13.5, 17.2)
  finShape.lineTo(18.5, 16.4)
  finShape.lineTo(19.2, 0.2)
  finShape.lineTo(13.5, 0.2)
  finShape.lineTo(0, 4.5)
  finShape.closePath()
  const rudderShape = new T.Shape()
  rudderShape.moveTo(14.2, 2.2)
  rudderShape.lineTo(14.0, 16.2)
  rudderShape.lineTo(18.2, 15.6)
  rudderShape.lineTo(18.6, 2.2)
  rudderShape.closePath()
  for (let i = 0; i < 4; i++) {
    const finGroup = group(staticParts, 0, 0, 25.5)
    finGroup.rotation.z = (i * PI) / 2
    const fin = extrude(finGroup, red, finShape, 0.82, 0.16, 0, 3.2, 0)
    fin.rotation.y = -PI / 2
    const rud = extrude(finGroup, ivory, rudderShape, 0.96, 0.08, 0, 3.2, 0.1)
    rud.rotation.y = -PI / 2
    // Jade leading-edge trim along fin
    taperRod(finGroup, jade, 0.32, 0.22, [0, 12.7, 0.6], [0, 20.3, 13.5], 7)
    // Bracing cable to neighboring fin
    const a1 = (i * PI) / 2,
      a2 = ((i + 1) * PI) / 2
    rod(
      staticParts,
      iron,
      0.13,
      [16.5 * cos(a1), 16.5 * sin(a1), 37.5],
      [16.5 * cos(a2), 16.5 * sin(a2), 37.5],
    )
  }

  // Detailed underslung "空中邮局" postal gondola (y = -23.5, z = -14..+14)
  const gon = group(staticParts, 0, -23.5, -1)
  // Tapered boat-like timber hull bottom & brass keel
  finish(box(gon, wood, 0, -1.6, 0, 8.2, 3.0, 24.5), 'wood')
  oval(gon, wood, 0, -1.5, -12.2, 4.1, 1.5, 4.5, 10)
  oval(gon, wood, 0, -1.5, 12.2, 4.0, 1.45, 3.4, 10)
  box(gon, brass, 0, -3.15, 0, 1.4, 0.55, 29.5)
  // Upper cabin enclosure with ivory trim & glowing panoramic windows
  finish(box(gon, ivory, 0, 1.45, -1.2, 7.9, 3.1, 21.5), 'plaster')
  finish(box(gon, jade, 0, 3.25, -1.2, 8.5, 0.65, 23.0), 'wood')
  // Forward rounded bridge nose with glowing panoramic bridge windows
  finish(tube(gon, glass, 0, 1.5, -12.0, 3.85, 4.0, 2.5, 10), 'panes')
  tube(gon, jade, 0, 2.95, -12.0, 4.15, 4.2, 0.55, 10)
  // Side glowing cabin windows & wooden vertical mullions
  for (const s of [-1, 1]) {
    finish(box(gon, glass, s * 4.0, 1.55, -1.2, 0.2, 2.15, 19.2), 'panes')
    for (let w = -9.5; w <= 7.5; w += 3.4) {
      box(gon, wood, s * 4.08, 1.55, w, 0.24, 2.45, 0.36)
    }
    // Decorative brass rub-rail & side postal nameboard
    box(gon, brass, s * 4.22, -0.05, -0.5, 0.28, 0.38, 25.5)
    box(gon, red, s * 4.24, -1.2, -0.5, 0.22, 0.85, 22.0)
    // Lower hull brass portholes
    for (let p = -8; p <= 8; p += 4) {
      ring(gon, brass, s * 4.18, -1.8, p, 0.65, 0.12, 6, 12).rotation.y = PI / 2
      finish(box(gon, glass, s * 4.14, -1.8, p, 0.14, 0.9, 0.9), 'lit')
    }
  }
  // Aft wooden observation & mail-drop balcony (z = +9.6 .. +15.8)
  finish(box(gon, wood, 0, -0.1, 12.6, 7.6, 0.42, 6.2), 'wood')
  for (const s of [-1, 1]) {
    box(gon, wood, s * 3.65, 1.15, 12.6, 0.24, 0.24, 5.8)
    for (const z of [10.4, 12.6, 15.3]) box(gon, wood, s * 3.65, 0.55, z, 0.22, 1.35, 0.22)
    // Balcony roof support posts
    rod(gon, brass, 0.13, [s * 3.6, 0.1, 15.2], [s * 3.6, 3.1, 14.2])
  }
  box(gon, wood, 0, 1.15, 15.4, 7.4, 0.24, 0.24)
  for (let x = -2.4; x <= 2.4; x += 1.2) box(gon, wood, x, 0.55, 15.4, 0.18, 1.3, 0.18)
  // Glowing stern balcony lantern
  finish(box(gon, goldHull, 0, 2.35, 14.5, 0.72, 1.05, 0.72), 'lit')
  tube(gon, brass, 0, 2.95, 14.5, 0.18, 0.58, 0.35, 8)
  // Mail-drop davit crane + plump mailbag tied with bright crimson silk ribbons ("系着红绸的信袋")!
  rod(gon, brass, 0.18, [2.6, 0.1, 14.2], [3.6, 3.2, 16.5])
  rod(gon, iron, 0.08, [3.6, 3.2, 16.5], [3.6, -1.2, 16.5])
  oval(gon, ivory, 3.6, -2.35, 16.5, 1.15, 1.55, 1.05, 9)
  tube(gon, red, 3.6, -1.25, 16.5, 0.42, 0.58, 0.45, 8)
  // Trailing red silk ribbons on the mailbag
  box(gon, red, 3.6, -2.1, 17.55, 0.32, 0.12, 2.2).rotation.x = 0.22
  box(gon, red, 3.9, -2.45, 17.45, 0.28, 0.12, 1.9).rotation.x = -0.18

  // Central access ladder shaft connecting gondola roof into hull keel
  tube(gon, wood, 0, 4.9, -2.0, 1.45, 1.65, 3.8, 10)
  // Suspension struts & cross-bracing cables from gondola to hull
  for (const s of [-1, 1]) {
    for (const z of [-10, -3, 4, 11]) {
      rod(staticParts, iron, 0.24, [s * 3.8, -20.5, z - 1], [s * 8.6, -13.2, z - 1])
      if (z < 10) rod(staticParts, iron, 0.1, [s * 3.8, -20.5, z - 1], [s * 8.6, -13.2, z + 6])
    }
    // Outrigger engine nacelle mounted on triangulated iron struts (x = ±10.6, y = -19.2, z = +1.5)
    rod(staticParts, iron, 0.28, [s * 4.1, -21.2, 0.5], [s * 10.4, -19.2, 1.5])
    rod(staticParts, iron, 0.22, [s * 4.1, -24.2, 0.5], [s * 10.4, -19.2, 1.5])
    rod(staticParts, iron, 0.22, [s * 11.2, -11.5, 1.5], [s * 10.4, -19.2, 1.5])
    const nac = group(staticParts, s * 10.6, -19.2, 1.5)
    oval(nac, iron, 0, 0, 0, 1.85, 1.85, 5.4, 12)
    tube(nac, brass, 0, 0, -4.3, 1.35, 1.72, 1.8, 12).rotation.x = PI / 2
    tube(nac, red, 0, 0, 0, 1.92, 1.92, 1.4, 12).rotation.x = PI / 2
    // Twin copper exhaust pipes
    taperRod(nac, brass, 0.24, 0.18, [s * 1.4, 0.7, -1.2], [s * 2.1, 1.6, 2.2], 6)
    taperRod(nac, brass, 0.24, 0.18, [s * 1.4, -0.5, -0.6], [s * 2.0, -0.8, 2.5], 6)
  }

  const baked = bake(staticParts, arch)
  baked.castShadow = baked.receiveShadow = true
  // Reactive sky-postman waving from the aft mail-drop balcony beside the mailbag crane!
  addWaver(
    root,
    0.4,
    -23.38,
    12.4,
    {
      coat: 0x295d8a,
      hat: 0x22384f,
      scarf: red,
      scale: 1.42,
      yaw: 0.35,
    },
    wavers,
    false,
  )

  // Live spinning twin propellers on the engine nacelles
  const props = [-1, 1].map((s) => {
    const p = group(root, s * 10.6, -19.2, -4.0)
    oval(p, brass, 0, 0, -0.45, 0.62, 0.62, 0.75, 10)
    for (let k = 0; k < 3; k++) {
      const blade = group(p)
      blade.rotation.z = (tau * k) / 3
      oval(blade, wood, 0, 2.05, 0, 0.34, 2.05, 0.12, 8)
      oval(blade, ivory, 0, 3.85, 0, 0.24, 0.35, 0.1, 6)
    }
    bake(p).castShadow = true
    const blur = new T.Mesh(
      new T.CircleGeometry(4.15, 28),
      new T.MeshBasicMaterial({
        color: ivory,
        transparent: true,
        opacity: 0.11,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    p.add(blur)
    return p
  })

  // Fluttering crimson postal pennant streaming from upper tail fin tip
  const pennant = Array.from({ length: 7 }, (_, i) => {
    const h = 1.6 - i * 0.18
    return box(root, i % 5 === 4 ? ivory : red, 0, 0, 0, 0.16, h, 1.65)
  })

  return {
    group: root,
    animate(t: number) {
      root.position.y = 188 + 2.6 * sin(t * 0.32)
      root.rotation.set(0.015 * cos(t * 0.27), 0, 0.024 * sin(t * 0.41), 'YXZ')
      props[0].rotation.z = t * 19
      props[1].rotation.z = -t * 19
      pennant.forEach((seg, i) => {
        seg.position.set(
          0.45 * sin(t * 5.2 - i * 0.72) * (i * 0.28),
          19.2 - i * 0.12 + 0.18 * cos(t * 3.8 - i * 0.6),
          45.2 + i * 1.55,
        )
        seg.rotation.y = 0.28 * cos(t * 5.2 - i * 0.72)
      })
    },
  }
}

// ============================================================================
// 4. 珊瑚号帆船 (Coral Sloop)
// Local forward: +X (bow), aft: -X (stern) — matches water.ts wake heading!
// ============================================================================
export function createSloop(scene: T.Scene, arch: T.MeshStandardMaterial, wavers: Waver[] = []) {
  const boat = group(scene, -36, 0, 570)
  boat.rotation.y = -0.52
  const jade = 0x196665,
    coral = 0xb9371e,
    ivory = 0xfff3cf,
    plaster = 0xffe0aa,
    wood = 0x6b3b21,
    deckWood = 0xa96e3f,
    brass = 0xe8ab48,
    iron = 0x26343d,
    glass = 0x234458

  const staticParts = group(boat)

  // Sculpted tapered boat hull (extruded boat planform with beveled lower keel)
  const hullPlan = new T.Shape()
  hullPlan.moveTo(19.5, 0) // sharp bow (+X)
  hullPlan.bezierCurveTo(13.5, 5.2, 4.5, 6.2, -5.5, 5.9)
  hullPlan.bezierCurveTo(-13.2, 5.6, -16.8, 4.2, -18.2, 3.2)
  hullPlan.lineTo(-18.2, -3.2)
  hullPlan.bezierCurveTo(-16.8, -4.2, -13.2, -5.6, -5.5, -5.9)
  hullPlan.bezierCurveTo(4.5, -6.2, 13.5, -5.2, 19.5, 0)

  // Lower jade hull & coral waterline stripe & cream sheer strake
  const lowerHull = extrude(staticParts, jade, hullPlan, 3.2, 0.65, 0, 0.9, 0)
  lowerHull.rotation.x = PI / 2
  const bootStripe = extrude(staticParts, coral, hullPlan, 0.62, 0.12, 0, 2.15, 0)
  bootStripe.rotation.x = PI / 2
  bootStripe.scale.set(1.01, 1.01, 1)
  const upperHull = extrude(staticParts, plaster, hullPlan, 1.35, 0.16, 0, 3.15, 0)
  upperHull.rotation.x = PI / 2
  upperHull.scale.set(1.02, 1.02, 1)
  // Recessed planked timber deck & gunwale trim
  const deck = extrude(staticParts, deckWood, hullPlan, 0.45, 0.05, 0, 3.72, 0)
  deck.rotation.x = PI / 2
  deck.scale.set(0.95, 0.93, 1)
  // Gunwale bulwark rails & stanchions along both sides
  for (const s of [-1, 1]) {
    for (let x = -16; x <= 14; x += 3) {
      const z = s * (5.6 * Math.sqrt(Math.max(0.08, 1 - ((x + 1) / 21) ** 2)))
      tube(staticParts, wood, x, 4.45, z, 0.14, 0.16, 1.45, 6)
    }
    rod(staticParts, wood, 0.24, [-17.5, 5.05, s * 3.4], [-5, 5.05, s * 5.75])
    rod(staticParts, wood, 0.24, [-5, 5.05, s * 5.75], [8, 5.12, s * 5.25])
    rod(staticParts, wood, 0.24, [8, 5.12, s * 5.25], [18.6, 5.35, s * 0.45])
    // Brass-rimmed portholes along hull flanks
    for (let i = -3; i <= 2; i++) {
      const px = i * 3.8
      const pz = s * (6.12 * Math.sqrt(Math.max(0.1, 1 - (px / 21.5) ** 2)))
      ring(staticParts, brass, px, 2.75, pz, 0.64, 0.12, 6, 10)
      finish(box(staticParts, glass, px, 2.75, pz - s * 0.08, 0.85, 0.85, 0.14), 'lit')
    }
  }
  // Stern rudder & bowsprit extending cleanly forward (+X)
  box(staticParts, wood, -18.8, 1.4, 0, 2.1, 3.8, 0.45)
  taperRod(staticParts, wood, 0.46, 0.22, [14.5, 4.4, 0], [26.8, 7.6, 0], 8)
  rod(staticParts, iron, 0.1, [19.4, 2.5, 0], [25.6, 7.2, 0]) // bobstay

  // Central wooden deckhouse cabin (x = -11 .. +1) with glowing cabin windows
  finish(box(staticParts, wood, -5.5, 5.25, 0, 11.4, 2.65, 6.2), 'wood')
  finish(box(staticParts, ivory, -5.5, 6.72, 0, 12.1, 0.42, 6.8), 'wood')
  box(staticParts, coral, -5.5, 7.05, 0, 10.6, 0.26, 5.4)
  for (const s of [-1, 1]) {
    finish(box(staticParts, glass, -5.5, 5.45, s * 3.14, 8.6, 1.25, 0.16), 'panes')
    for (let x = -9; x <= -2; x += 2.33) box(staticParts, brass, x, 5.45, s * 3.18, 0.18, 1.38, 0.18)
  }
  // Aft helm cockpit with spoked ship's wheel & brass binnacle
  tube(staticParts, wood, -13.6, 4.9, 0, 0.42, 0.55, 1.9, 8)
  ring(staticParts, wood, -13.15, 5.75, 0, 1.15, 0.14, 6, 14).rotation.y = PI / 2
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 4
    rod(staticParts, wood, 0.08, [-13.15, 5.75 - 1.42 * cos(a), -1.42 * sin(a)], [-13.15, 5.75 + 1.42 * cos(a), 1.42 * sin(a)])
  }
  // Glowing stern & bow navigation lanterns
  tube(staticParts, iron, -17.4, 6.2, 0, 0.14, 0.18, 2.4, 6)
  finish(box(staticParts, brass, -17.4, 7.55, 0, 0.72, 1.05, 0.72), 'lit')
  tube(staticParts, coral, -17.4, 8.2, 0, 0.15, 0.55, 0.42, 6)

  // Foredeck cargo of sea-salt barrels & canvas bundles ("红帆满载南湾的海盐")
  for (const [bx, bz, rot] of [
    [6.5, 2.1, 0],
    [8.4, 1.7, 0.2],
    [7.4, -2.1, 0],
    [9.6, -1.6, PI / 2],
  ]) {
    const barrel = tube(staticParts, deckWood, bx, 4.75, bz, 0.85, 0.85, 1.9, 10)
    barrel.rotation.z = rot
    if (!rot) {
      ring(staticParts, iron, bx, 4.3, bz, 0.88, 0.06, 5, 10).rotation.x = PI / 2
      ring(staticParts, iron, bx, 5.2, bz, 0.88, 0.06, 5, 10).rotation.x = PI / 2
    }
  }
  box(staticParts, ivory, 11.4, 4.5, 0, 2.6, 1.3, 3.2) // salt sack bundle
  // Captain at the aft ship's wheel (reactive waving deckhand mounted on boat below)
  addPerson(staticParts, -14.8, 3.95, 0, {
    coat: 0x24557a,
    hat: 0x22303c,
    scarf: coral,
    scale: 1.45,
    yaw: PI / 2,
  })

  // Mainmast (x = +2.2), boom, gaff spar, crow's nest & spreaders
  const mx = 2.2
  taperRod(staticParts, wood, 0.64, 0.28, [mx, 3.5, 0], [mx, 38.5, 0], 10)
  // Crow's nest collar & cross spreaders
  tube(staticParts, wood, mx, 25.5, 0, 1.35, 1.15, 1.1, 10)
  rod(staticParts, wood, 0.18, [mx, 21.5, -3.6], [mx, 21.5, 3.6])
  // Main boom (extending aft from mast) & gaff spar
  taperRod(staticParts, wood, 0.34, 0.22, [mx, 8.2, 0], [-16.8, 8.8, 0.5], 8)
  taperRod(staticParts, wood, 0.28, 0.18, [mx, 25.2, 0], [-12.2, 31.8, 0.6], 7)
  // Rigging shrouds, forestay & backstay
  for (const s of [-1, 1]) {
    rod(staticParts, iron, 0.08, [mx - 1.2, 4.9, s * 5.6], [mx, 25.4, s * 0.5])
    rod(staticParts, iron, 0.07, [mx + 1.5, 4.9, s * 5.4], [mx, 34.5, s * 0.3])
    rod(staticParts, iron, 0.07, [mx - 2.6, 4.9, s * 5.5], [mx, 21.5, s * 3.4])
  }
  rod(staticParts, iron, 0.09, [26.2, 7.5, 0], [mx, 35.5, 0]) // forestay
  rod(staticParts, iron, 0.09, [19.0, 5.2, 0], [mx, 27.5, 0]) // inner jib stay
  rod(staticParts, iron, 0.08, [-17.6, 5.1, 0], [mx, 36.8, 0]) // backstay

  // Billowing 3D cambered sails!
  // 1. Coral-red gaff mainsail (aft of mast, billowing in +Z)
  camberedSail(
    staticParts,
    coral,
    [
      [mx - 0.5, 8.5, 0],
      [-16.2, 9.0, 0.5],
      [-12.0, 31.4, 0.6],
      [mx - 0.5, 25.0, 0],
    ],
    2.65,
    7,
    7,
  )
  // 2. Cream-ivory topsail perched above the gaff
  camberedSail(
    staticParts,
    ivory,
    [
      [mx - 0.4, 25.8, 0],
      [-11.4, 32.0, 0.6],
      [mx - 0.4, 37.2, 0],
      [mx - 0.4, 37.2, 0],
    ],
    1.15,
    5,
    5,
  )
  // 3. Cream-ivory foresail / jib sweeping down to bowsprit
  camberedSail(
    staticParts,
    ivory,
    [
      [mx + 0.6, 8.0, 0],
      [25.2, 7.8, 0],
      [mx + 0.6, 34.8, 0],
      [mx + 0.6, 34.8, 0],
    ],
    2.25,
    6,
    6,
  )

  const baked = bake(staticParts, arch)
  baked.castShadow = baked.receiveShadow = true
  // Reactive deckhand waving by the sea-salt barrels on the foredeck
  addWaver(
    boat,
    8.8,
    3.95,
    -0.4,
    {
      coat: 0xd9872b,
      hat: 0xf6df9f,
      scale: 1.38,
      yaw: 0.25,
    },
    wavers,
    false,
  )

  // Animated fluttering swallowtail pennant at masthead
  const pennant = Array.from({ length: 5 }, (_, i) =>
    box(boat, i % 3 === 2 ? brass : jade, 0, 0, 0, 1.45, 1.65 - i * 0.24, 0.14),
  )

  return {
    boat,
    animate(t: number) {
      const sailing = t * 0.08
      boat.position.set(-36 + 32 * sin(sailing), 0.23 * sin(t * 1.34), 570 + 19 * cos(sailing))
      boat.rotation.set(
        0.03 * sin(t),
        Math.atan2(19 * sin(sailing), 32 * cos(sailing)),
        0.035 * cos(t * 1.4),
        'YXZ',
      )
      pennant.forEach((seg, i) => {
        seg.position.set(mx - 0.9 - i * 1.38, 37.8 - i * 0.08, 0.35 * sin(t * 4.8 - i * 0.75) * (i * 0.3 + 0.2))
        seg.rotation.y = 0.24 * cos(t * 4.8 - i * 0.75)
      })
    },
  }
}

// ============================================================================
// 5. 金角白尾鹿 (Golden-Antlered White-Tail Deer)
// Local forward: +X, head pivot at (1.15, 2.45, 0) for grazing animation
// ============================================================================
export function createStag(scene: T.Scene, x: number, y: number, z: number, scale: number) {
  const g = group(scene, x, y, z)
  g.scale.setScalar(scale)
  const coat = 0x9e5326,
    coatDark = 0x7c3e1b,
    belly = 0xf4e3c5,
    white = 0xfffaf0,
    gold = 0xffd066,
    goldTip = 0xffeb9e,
    hoof = 0x282220,
    nose = 0x1e1b1c

  const body = group(g)
  // Sculpted torso: chest, sleek waist, rounded haunch, pale underbelly
  oval(body, coat, 0.75, 2.52, 0, 1.25, 0.96, 0.88, 12)
  oval(body, coat, -0.15, 2.42, 0, 1.35, 0.82, 0.78, 12)
  oval(body, coat, -1.18, 2.52, 0, 1.15, 0.92, 0.86, 12)
  oval(body, belly, 0.05, 1.98, 0, 1.75, 0.45, 0.62, 10)
  // Bright white rump patch & uplifted fluffy white tail ("白尾"!)
  oval(body, white, -2.02, 2.55, 0, 0.48, 0.56, 0.58, 9)
  oval(body, white, -2.38, 2.95, 0, 0.42, 0.68, 0.34, 9).rotation.z = 0.42
  oval(body, coatDark, -2.26, 3.06, 0, 0.18, 0.46, 0.18, 7).rotation.z = 0.42

  // 4 anatomically tapered legs (upper muscle -> knee/hock -> slender lower -> dark hooves)
  for (const k of [-1, 1]) {
    // Front legs (+X)
    taperRod(body, coat, 0.32, 0.18, [1.22, 2.25, k * 0.46], [1.38, 1.12, k * 0.52], 7)
    taperRod(body, coatDark, 0.16, 0.11, [1.38, 1.12, k * 0.52], [1.46, 0.18, k * 0.54], 7)
    tube(body, hoof, 1.48, 0.08, k * 0.54, 0.12, 0.16, 0.24, 6)
    // Hind legs (-X, slight natural hock bend)
    taperRod(body, coat, 0.38, 0.19, [-1.25, 2.32, k * 0.48], [-1.62, 1.18, k * 0.53], 7)
    taperRod(body, coatDark, 0.17, 0.11, [-1.62, 1.18, k * 0.53], [-1.42, 0.18, k * 0.55], 7)
    tube(body, hoof, -1.4, 0.08, k * 0.55, 0.12, 0.16, 0.24, 6)
  }
  const bakedStag = bake(body)
  bakedStag.castShadow = bakedStag.receiveShadow = true

  // Head & neck group pivoted at (1.15, 2.45, 0)
  const head = group(g)
  // Arched neck + cream throat ruff
  taperRod(head, coat, 0.64, 0.44, [1.28, 2.55, 0], [2.15, 4.25, 0], 10)
  oval(head, belly, 1.72, 3.12, 0, 0.48, 0.85, 0.42, 9).rotation.z = -0.45
  // Sculpted deer cranium, tapered snout, white chin & dark nose
  oval(head, coat, 2.28, 4.44, 0, 0.68, 0.54, 0.54, 10)
  taperRod(head, coat, 0.38, 0.22, [2.52, 4.38, 0], [3.48, 4.18, 0], 8)
  oval(head, belly, 3.05, 4.06, 0, 0.44, 0.16, 0.24, 7)
  oval(head, nose, 3.55, 4.18, 0, 0.16, 0.15, 0.19, 7)

  const regal = scale > 2.2
  for (const k of [-1, 1]) {
    // Expressive dark eyes with tiny light glint
    oval(head, nose, 2.66, 4.56, k * 0.42, 0.11, 0.12, 0.11, 7)
    oval(head, white, 2.71, 4.61, k * 0.49, 0.035, 0.035, 0.035, 5)
    // Leaf-shaped ears (warm outer + pale cream inner)
    const ear = group(head, 1.98, 4.78, k * 0.42)
    ear.rotation.set(k * 0.55, k * 0.32, 0.35)
    oval(ear, coat, 0, 0.38, 0, 0.16, 0.48, 0.24, 7)
    oval(ear, belly, 0.06, 0.38, 0, 0.08, 0.36, 0.14, 6)

    // Sweeping curved golden antlers!
    if (regal) {
      // Guardian stag: grand sweeping 3-segment main beam + 4 radiant tines
      const p0 = [2.18, 4.82, k * 0.18]
      const p1 = [1.85, 5.65, k * 0.72]
      const p2 = [1.38, 6.62, k * 1.38]
      const p3 = [1.75, 7.65, k * 1.56]
      taperRod(head, gold, 0.14, 0.11, p0, p1, 7)
      taperRod(head, gold, 0.11, 0.085, p1, p2, 7)
      taperRod(head, goldTip, 0.085, 0.045, p2, p3, 6)
      // Brow tine (sweeping forward)
      taperRod(head, gold, 0.085, 0.035, [2.04, 5.2, k * 0.42], [2.82, 5.88, k * 0.56], 6)
      // Bez tine
      taperRod(head, gold, 0.08, 0.035, p1, [2.56, 6.68, k * 0.98], 6)
      // Trez tine
      taperRod(head, goldTip, 0.075, 0.03, p2, [2.22, 7.55, k * 1.48], 6)
      // Crown back fork
      taperRod(head, goldTip, 0.065, 0.03, [1.55, 7.12, k * 1.48], [1.02, 7.82, k * 1.88], 6)
    } else {
      // Young companion deer: graceful forked golden antlers
      const p0 = [2.18, 4.82, k * 0.18]
      const p1 = [1.72, 5.75, k * 0.68]
      taperRod(head, gold, 0.1, 0.06, p0, p1, 6)
      taperRod(head, goldTip, 0.06, 0.025, p1, [2.12, 6.45, k * 0.84], 5)
      taperRod(head, goldTip, 0.055, 0.025, p1, [1.32, 6.38, k * 0.95], 5)
    }
  }
  const bakedHead = bake(head)
  bakedHead.castShadow = bakedHead.receiveShadow = true
  bakedHead.geometry.translate(-1.15, -2.45, 0)
  head.position.set(1.15, 2.45, 0)
  return head
}

// ============================================================================
// 6. 银翼湖鸥 (Silver-Winged Gull) & 山地金雕 (Mountain Golden Eagle)
// Local forward: -Z, wings flap around Z
// ============================================================================
export function createGull(scene: T.Scene) {
  const g = group(scene)
  const white = 0xfff8e8,
    silver = 0xb4c7d6,
    slate = 0x26333f,
    beak = 0xf2a129,
    redTip = 0xc93a24

  const body = group(g)
  oval(body, white, 0, 0, 0.05, 0.3, 0.3, 1.05, 9)
  oval(body, silver, 0, 0.16, 0.18, 0.24, 0.18, 0.72, 8) // silver mantle back
  oval(body, white, 0, 0.16, -0.95, 0.22, 0.22, 0.3, 8) // head
  taperRod(body, beak, 0.095, 0.03, [0, 0.12, -1.16], [0, 0.08, -1.62], 6)
  oval(body, redTip, 0, 0.08, -1.5, 0.04, 0.04, 0.07, 5)
  for (const s of [-1, 1]) oval(body, slate, s * 0.16, 0.2, -1.04, 0.045, 0.045, 0.045, 5)
  // Forked white tail fan
  const tail = new T.Shape()
  tail.moveTo(0, 0)
  tail.lineTo(0.46, 0.98)
  tail.lineTo(0.14, 0.86)
  tail.lineTo(0, 0.72)
  tail.lineTo(-0.14, 0.86)
  tail.lineTo(-0.46, 0.98)
  tail.closePath()
  const tf = extrude(body, white, tail, 0.06, 0.015, 0, 0.02, 0.82)
  tf.rotation.x = PI / 2
  bake(body).castShadow = true

  // Cranked gull wings (silver inner mantle, crisp white trailing trim, dark slate primary tips)
  const wings = [-1, 1].map((k) => {
    const pivot = group(g)
    const inner = new T.Shape()
    inner.moveTo(0, -0.34)
    inner.lineTo(k * 1.48, -0.42)
    inner.lineTo(k * 1.48, 0.26)
    inner.lineTo(0, 0.44)
    inner.closePath()
    const iw = extrude(pivot, silver, inner, 0.09, 0.02, 0, 0.08, 0)
    iw.rotation.x = PI / 2
    iw.rotation.y = -k * 0.08
    // White trailing border
    box(pivot, white, k * 0.74, 0.07, 0.32, 1.38, 0.07, 0.14)
    // Swept dark-tipped outer wing angled slightly back & down
    const outer = new T.Shape()
    outer.moveTo(0, -0.4)
    outer.lineTo(k * 1.55, 0.24)
    outer.lineTo(k * 1.38, 0.56)
    outer.lineTo(0, 0.26)
    outer.closePath()
    const ow = extrude(pivot, slate, outer, 0.07, 0.015, k * 1.44, 0.08, 0.02)
    ow.rotation.x = PI / 2
    ow.rotation.z = -k * 0.14
    bake(pivot).castShadow = true
    return pivot
  })
  g.scale.setScalar(1.2)
  return { g, wings }
}

export function createEagle(scene: T.Scene) {
  const g = group(scene)
  const umber = 0x4b2a19,
    darkWing = 0x2e190f,
    chestnut = 0x6b3e24,
    goldNape = 0xd49c42,
    beakGold = 0xf4b63c,
    tailBand = 0xdcc391,
    ink = 0x1a1513

  const body = group(g)
  // Muscular broad raptor torso
  oval(body, umber, 0, 0, 0.06, 0.44, 0.42, 1.24, 10)
  oval(body, chestnut, 0, -0.14, -0.15, 0.36, 0.32, 0.92, 9)
  // Proud golden-tawny feathered nape & head ("金雕")
  oval(body, goldNape, 0, 0.18, -1.04, 0.29, 0.29, 0.4, 9)
  oval(body, goldNape, 0, 0.18, -0.74, 0.33, 0.3, 0.36, 8)
  // Bold hooked raptor beak
  taperRod(body, beakGold, 0.12, 0.065, [0, 0.16, -1.32], [0, 0.14, -1.66], 6)
  taperRod(body, ink, 0.065, 0.02, [0, 0.14, -1.64], [0, -0.02, -1.78], 5)
  for (const s of [-1, 1]) {
    oval(body, beakGold, s * 0.22, 0.24, -1.16, 0.06, 0.06, 0.06, 6)
    oval(body, ink, s * 0.26, 0.24, -1.19, 0.032, 0.032, 0.032, 5)
    // Tucked feathered legs & curved talons
    oval(body, umber, s * 0.18, -0.34, 0.45, 0.11, 0.16, 0.22, 6)
    taperRod(body, beakGold, 0.045, 0.025, [s * 0.18, -0.42, 0.52], [s * 0.18, -0.46, 0.85], 5)
  }
  // Broad fanned wedge tail with pale band
  const tail = new T.Shape()
  tail.moveTo(-0.18, 0)
  tail.lineTo(-0.72, 1.25)
  tail.quadraticCurveTo(0, 1.58, 0.72, 1.25)
  tail.lineTo(0.18, 0)
  tail.closePath()
  const tf = extrude(body, darkWing, tail, 0.08, 0.02, 0, 0.02, 0.98)
  tf.rotation.x = PI / 2
  box(body, tailBand, 0, 0.05, 1.72, 0.92, 0.085, 0.22)
  bake(body).castShadow = true

  // Broad cambered soaring wings with golden carpal patch & 5 splayed primary feathers!
  const wings = [-1, 1].map((k) => {
    const pivot = group(g)
    const main = new T.Shape()
    main.moveTo(0, -0.52)
    main.quadraticCurveTo(k * 1.4, -0.62, k * 2.75, -0.32)
    main.lineTo(k * 2.85, 0.54)
    main.quadraticCurveTo(k * 1.4, 0.72, 0, 0.64)
    main.closePath()
    const mw = extrude(pivot, umber, main, 0.12, 0.03, 0, 0.08, 0)
    mw.rotation.x = PI / 2
    // Golden-tawny shoulder covert bar & dark flight feather trailing band
    oval(pivot, goldNape, k * 1.18, 0.15, -0.32, 0.92, 0.06, 0.18, 7)
    box(pivot, darkWing, k * 1.45, 0.08, 0.42, 2.55, 0.1, 0.26)
    // 5 individually splayed finger-like primary feathers at each wingtip
    for (let f = 0; f < 5; f++) {
      const angle = -0.22 + f * 0.18
      const len = 0.96 - Math.abs(f - 1.5) * 0.14
      const feather = oval(
        pivot,
        darkWing,
        k * (2.78 + len * 0.55 * cos(angle)),
        0.12 + (4 - f) * 0.035,
        -0.22 + f * 0.19 + len * 0.42 * sin(angle),
        len * 0.58,
        0.035,
        0.085,
        6,
      )
      feather.rotation.y = -k * angle
      feather.rotation.z = k * (0.14 - f * 0.03)
    }
    bake(pivot).castShadow = true
    return pivot
  })
  g.scale.setScalar(2.6)
  return { g, wings }
}
