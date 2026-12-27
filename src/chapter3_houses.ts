import * as T from 'three'
import { box, group, extrude, tube, oval } from './shapes'
import { finish } from './surfaces'

const timber = 0x50362b
const lime = 0xefe3ca
const shade = 0x263638
const paints = [0x45665e, 0x705047, 0x435967, 0x637969, 0x794539]

// Ridge along Z. A continuous attic prism closes both gables, including the
// strip between the top plate and the sloping soffit under the overhang.
export function pitchedRoof(parent: T.Object3D, w: number, d: number, rise: number,
  wall: number, roof: number, overhang: number, end: number, zinc = false) {
  const half = w / 2
  const pitch = Math.atan2(rise, half)
  const span = half + overhang
  const peak = rise + 0.08
  const section = new T.Shape()
  section.moveTo(-half, -0.06)
  section.lineTo(half, -0.06)
  section.lineTo(half, peak - rise)
  section.lineTo(0, peak)
  section.lineTo(-half, peak - rise)
  section.closePath()
  extrude(parent, wall, section, d)
  const length = d + 2 * end
  const run = span / Math.cos(pitch)
  for (const s of [-1, 1]) {
    const plane = group(parent, 0, peak, 0)
    plane.rotation.z = -s * pitch
    const sheet = box(plane, roof, s * run / 2, 0, 0, run + 0.05, 0.22, length)
    if (!zinc) finish(sheet, 'tile')
    if (zinc) {
      const ribs = Math.ceil(length / 0.67)
      for (let j = 1; j < ribs; j++) {
        box(plane, 0x726e65, s * run / 2, 0.115, length * (j / ribs - 0.5), run, 0.075, 0.07)
      }
    }
    for (const z of [-1, 1]) {
      box(plane, timber, s * run / 2, -0.075, z * length / 2, run + 0.08, 0.34, 0.13)
    }
    box(plane, timber, s * run, -0.1, 0, 0.14, 0.32, length)
  }
  box(parent, zinc ? 0x545353 : 0x775143, 0, peak + 0.09, 0, 0.36, 0.23, length + 0.18)
}

// Facade coordinates: X points out of the room, Z runs along the sill.
function timberWindow(p: T.Group, width: number, height: number, paint: number, lit: boolean) {
  box(p, timber, 0.055, 0, 0, 0.14, height + 0.25, width + 0.22)
  finish(box(p, lit ? 0xeebf77 : shade, 0.14, 0, 0, 0.06, height, width), lit ? 'lit' : 'panes')
  box(p, paint, 0.19, 0, 0, 0.08, height, 0.1)
  box(p, paint, 0.19, height * 0.24, 0, 0.08, 0.1, width)
  box(p, lime, 0.15, -height / 2 - 0.11, 0, 0.38, 0.13, width + 0.44)
  for (const s of [-1, 1]) {
    const leaf = group(p, 0.13, 0, s * (width / 2 + 0.09))
    leaf.rotation.y = s * 0.46
    finish(box(leaf, paint, 0, 0, s * width * 0.2, 0.12, height, width * 0.4), 'wood')
  }
}

export function villageHome(parent: T.Object3D, w: number, d: number, h: number, rise: number,
  wall: number, roof: number, idx: number, type: 'jetty' | 'kampung' | 'town') {
  const town = type === 'town'
  const paint = paints[idx % paints.length]
  const trim = town ? lime : timber
  finish(box(parent, wall, 0, h / 2, 0, w, h, d), town ? 'plaster' : 'wood')
  pitchedRoof(group(parent, 0, h, 0), w, d, rise, wall, roof, 0.84, 0.42, !town && idx % 3 !== 0)
  for (const s of [-1, 1]) {
    const end = group(parent, 0, 0, s * d / 2)
    end.rotation.y = -s * Math.PI / 2
    // Framed gable vent and a pair of casements on both flank walls.
    box(end, trim, 0.06, h - 0.12, 0, 0.2, 0.25, w)
    if (!town) {
      box(end, paint, 0.06, 0.44, 0, 0.18, 0.21, w)
      box(end, trim, 0.05, h * 0.49, 0, 0.17, h, 0.14)
      for (const a of [-1, 1]) {
        const run = w * 0.47
        box(end, paint, 0.095, h + rise * 0.47, a * run / 2, 0.17, 0.16, Math.hypot(run, rise * 0.94))
          .rotation.x = a * Math.atan2(rise * 0.94, run)
      }
    }
    box(end, shade, 0.065, h + rise * 0.35, 0, 0.15, rise * 0.43, w * 0.31)
    for (let i = -1; i <= 1; i++) box(end, paint, 0.16, h + rise * (0.35 + i * 0.12), 0,
      0.12, 0.1, w * 0.32).rotation.z = -0.4
    for (const a of [-1, 1]) {
      box(end, trim, 0, h / 2, a * (w / 2 - 0.08), 0.19, h, 0.22)
      timberWindow(group(end, 0, h * 0.51, a * w * 0.23), 1.32, Math.min(1.85, h * 0.42), paint, a === s && idx % 3 === 1)
    }
    const face = group(parent, s * w / 2, 0, 0)
    face.rotation.y = s < 0 ? Math.PI : 0
    const door = Math.min(2.7, h * 0.7)
    finish(box(face, timber, 0.06, door / 2, 0, 0.15, door, 1.58), 'wood')
    for (const a of [-1, 1]) {
      box(face, paint, 0.15, door * 0.48, a * 0.36, 0.08, door * 0.88, 0.64)
      timberWindow(group(face, 0, door * 0.6, a * d * 0.31), Math.min(1.4, d * 0.18), 1.42, paint, a < 0)
    }
    if (town && h > 6) {
      box(face, lime, 0.1, 3.35, 0, 0.34, 0.25, d)
      for (const a of [-1, 0, 1]) timberWindow(group(face, 0, (h + 3.2) / 2, a * d * 0.31), d * 0.165, 1.74, paint, false)
    }
    if (s < 0 && type !== 'jetty') continue
    const depth = town ? 1.2 : 1.56
    const top = Math.min(h - 0.32, 3.62)
    const edge = top - 0.38
    finish(box(face, roof, depth / 2, top - 0.19, 0, Math.hypot(depth, 0.38) + 0.12, 0.17, d * 0.88), 'tile')
      .rotation.z = -Math.atan2(0.38, depth)
    box(face, paint, depth, edge - 0.12, 0, 0.15, 0.26, d * 0.88)
    finish(box(face, timber, depth / 2, -0.09, 0, depth, 0.2, d * 0.81), 'wood')
    for (const a of [-1, 1]) {
      box(face, paint, depth - 0.15, edge / 2, a * d * 0.38, 0.18, edge, 0.18)
      box(face, timber, depth - 0.48, edge - 0.39, a * d * 0.38, 1.04, 0.13, 0.14).rotation.z = -0.85
    }
  }
}

// Three-bay Straits facade. All mouldings use local +X so the same relief
// works on either side of a street without mirroring the lettering.
export function straitsWindows(g: T.Group, d: number, bottom: number, h: number, paint: number,
  idx: number, eclectic: boolean) {
  const count = h > 6.35 ? 2 : 1
  const storey = h / count
  const bay = d * 0.272
  for (const s of [-1, 1]) {
    const z = s * d * 0.451
    box(g, lime, 0.1, bottom + h / 2, z, 0.35, h, 0.56)
    box(g, 0xbeb09a, 0.29, bottom + h / 2, z, 0.07, h - 0.56, 0.19)
    for (const y of [bottom + 0.19, bottom + h - 0.23]) box(g, lime, 0.19, y, z, 0.5, 0.38, 0.84)
  }
  for (let f = 0; f < count; f++) {
    const base = bottom + f * storey
    const height = Math.min(2.85, storey * 0.64)
    const sill = base + (storey - height) * 0.51
    box(g, lime, 0.17, base + 0.04, 0, 0.54, 0.22, d)
    box(g, paint, 0.13, base + 0.22, 0, 0.32, 0.1, d)
    for (const lane of [-1, 0, 1]) {
      const win = group(g, 0, sill, lane * bay)
      const width = bay * 0.82
      const open = (idx + lane + f) % 3 === 0
      box(win, lime, 0.075, height / 2, 0, 0.22, height + 0.28, width + 0.27)
      box(win, shade, 0.19, height / 2, 0, 0.09, height, width)
      const light = lane === 0 && idx % 4 === 1
      finish(box(win, light ? 0xd6ad75 : 0x41504c, 0.25, height * 0.39, 0, 0.055, height * 0.72, width * 0.92), light ? 'lit' : 'panes')
      const frame = eclectic && idx % 2 ? lime : paint
      for (const s of [-1, 1]) {
        const leaf = group(win, 0.28, 0, s * width * 0.485)
        leaf.rotation.y = -s * (open ? 1.08 : 0)
        const z = -s * width * 0.236
        box(leaf, paint, 0, height * 0.39, z, 0.09, height * 0.76, width * 0.46)
        for (const j of [-1, 1]) box(leaf, frame, 0.06, height * 0.39, z + j * width * 0.2, 0.09, height * 0.76, 0.092)
        for (let i = 1; i < 9; i++) {
          box(leaf, frame, 0.08, height * i * 0.083, z, 0.115, 0.105, width * 0.37).rotation.z = -0.53
        }
      }
      box(win, lime, 0.27, height * 0.79, 0, 0.17, 0.12, width)
      for (let j = -2; j <= 2; j++) {
        box(win, frame, 0.28, height * 0.9, j * width * 0.18, 0.12, height * 0.22, 0.074).rotation.x = j * 0.19
      }
      box(win, lime, 0.235, -0.08, 0, 0.58, 0.15, width + 0.37)
      box(win, lime, 0.23, height + 0.16, 0, 0.52, 0.15, width + 0.41)
      if (sill - base > 0.86) {
        box(win, lime, 0.09, -0.54, 0, 0.22, 0.54, width)
        box(win, paint, 0.22, -0.54, 0, 0.09, 0.38, width - 0.19)
        box(win, 0xd6b876, 0.28, -0.54, 0, 0.08, 0.28, 0.28).rotation.x = Math.PI / 4
      }
    }
  }
}

function tradeSign(g: T.Group, idx: number, width: number) {
  const gold = 0xd8b270
  box(g, [0x63342b, 0x294444, 0x313d4c][idx % 3], 0, 0, 0, 0.24, 1.03, width)
  for (const s of [-1, 1]) {
    box(g, gold, 0.13, s * 0.445, 0, 0.06, 0.048, width - 0.14)
    box(g, gold, 0.13, 0, s * (width / 2 - 0.085), 0.06, 0.9, 0.048)
  }
  // 永安行 / 大同行 in raised brass. Local +Z is screen-left.
  const strokes: Record<string, number[][]> = {
    永: [[3,0,4,1],[2,2,4,2],[4,2,4,8],[4,8,3,7],[0,4,2,4],[2,4,0,7],[7,2,4,5],[4,4,8,7]],
    安: [[4,0,4,1],[0,3,0,1],[0,1,8,1],[8,1,8,3],[0,4,8,4],[4,2,2,5],[2,5,8,8],[6,4,4,7],[4,7,0,8]],
    大: [[0,3,8,3],[4,0,4,3],[4,3,3,6],[3,6,0,8],[4,3,6,6],[6,6,8,8]],
    同: [[0,8,0,0],[0,0,8,0],[8,0,8,8],[8,8,7,8],[1.5,2,6.5,2],[2,4,6,4],[2,4,2,6],[6,4,6,6],[2,6,6,6]],
    行: [[3,0,0,2],[3,2,0,5],[2,4,2,8],[4,1,8,1],[3.5,3,8,3],[6.5,3,6.5,8],[6.5,8,5,8]],
  }
  Array.from(idx % 2 ? '永安行' : '大同行').forEach((c, i) => {
    for (const [x, y, u, v] of strokes[c]) {
      box(g, gold, 0.16, (8 - y - v) * 0.04, (1 - i) * width * 0.253 + (8 - x - u) * 0.04,
        0.065, 0.068, Math.hypot(u - x, v - y) * 0.08 + 0.05).rotation.x = -Math.atan2(v - y, u - x)
    }
  })
}

export function straitsHouse(parent: T.Object3D, w: number, d: number, h: number, idx: number,
  wall: number, paint: number, roof: number, eclectic: boolean) {
  const front = group(parent, w / 2, 0, 0)
  const floor = 4.65
  const setback = eclectic ? 1.95 : 2.8
  const recess = group(front, -setback, 0, 0)
  finish(box(parent, wall, -setback / 2, floor / 2, 0, w - setback, floor, d - 0.08), 'plaster')
  // Weathered dark-stone/brick dado base plinth (勒脚) anchoring all four walls to the street
  finish(box(parent, 0x6b6156, -setback / 2, 0.48, 0, w - setback + 0.14, 0.96, d + 0.06), 'stone')
  finish(box(parent, lime, -setback / 2, 0.99, 0, w - setback + 0.18, 0.14, d + 0.1), 'stone')
  finish(box(front, 0x8a7e6e, -setback / 2, 0, 0, setback + 0.3, 0.18, d), 'stone')
  for (const s of [-1, 1]) {
    const z = s * d * 0.447
    finish(box(front, lime, -0.37, 2.1, z, 0.7, 4.2, 0.67), 'plaster')
    box(front, paint, -0.37, 0.75, z, 0.76, 1.45, 0.73)
    for (const y of [0.23, 1.47, 3.05]) box(front, lime, -0.37, y, z, 0.96, 0.23, 0.92)
    finish(box(recess, timber, 0.09, 1.78, s * 0.62, 0.2, 3.55, 1.21), 'wood')
    box(recess, paint, 0.2, 1.02, s * 0.62, 0.1, 1.41, 0.97)
    box(recess, 0xb38c5f, 0.27, 1.55, s * 0.17, 0.11, 0.35, 0.08)
    timberWindow(group(recess, 0, 2.03, s * d * 0.29), d * 0.164, 2.24, paint, !eclectic)
  }
  box(recess, shade, 0.18, 2.87, 0, 0.14, 1.66, 2.27)
  for (let j = -3; j <= 3; j++) box(recess, paint, 0.26, 2.87, j * 0.32, 0.13, 1.66, 0.094)
  const radius = d * 0.447
  const arch = new T.Shape()
  arch.moveTo(-radius, 0)
  arch.quadraticCurveTo(0, 2.36, radius, 0)
  arch.lineTo(radius, 1.7)
  arch.lineTo(-radius, 1.7)
  arch.closePath()
  extrude(front, wall, arch, 0.7, 0, -0.37, 3, 0).rotation.y = Math.PI / 2
  const border = new T.Shape()
  border.moveTo(-radius, 0)
  border.quadraticCurveTo(0, 2.36, radius, 0)
  border.lineTo(radius, 0.2)
  border.quadraticCurveTo(0, 2.56, -radius, 0.2)
  border.closePath()
  extrude(front, lime, border, 0.19, 0, 0, 3, 0).rotation.y = Math.PI / 2
  if (!eclectic) {
    box(front, timber, 0.21, 4.45, 0, 0.48, 0.51, d * 0.43)
    tradeSign(group(front, 0.51, 4.41, 0), idx, d * 0.48)
    if (idx % 3 !== 0) {
      for (const side of [-1, 1]) {
        const z = side * d * 0.34
        box(front, timber, 0.4, 4.28, z, 0.98, 0.1, 0.1)
        box(front, timber, 0.8, 4.08, z, 0.05, 0.44, 0.05)
        finish(tube(front,0xd5411e,.8,3.46,z,.335,.335,.81,10),'lit')
        for (const y of [3, 3.92]) tube(front, 0xc89953, 0.8, y, z, 0.18, 0.18, 0.12, 6)
        box(front, 0xb37631, 0.8, 2.81, z, 0.075, 0.36, 0.075)
      }
    }
  } else {
    box(front, lime, 0.1, 4.22, 0, 0.32, 0.5, 0.38)
    finish(box(front, 0xb2a590, 1.06, 0, 0, 2.5, 0.2, d - 0.1), 'stone')
    for (const s of [-1, 1]) {
      const z = s * d * 0.313
      box(front, wall, 2.12, 0.73, z, 0.42, 1.45, d * 0.31)
      box(front, lime, 2.12, 1.54, z, 0.56, 0.18, d * 0.31)
      box(front, paint, 2.34, 0.92, z, 0.09, 0.65, d * 0.215)
      for (const j of [-1, 0, 1]) {
        box(front, lime, 2.4, 0.92, z + j * 0.56, 0.06, 0.37, 0.37).rotation.x = Math.PI / 4
        box(front, 0x8c613a, 2.45, 0.92, z + j * 0.56, 0.06, 0.18, 0.18).rotation.x = Math.PI / 4
      }
      if (s > 0 || idx % 2) {
        const pot = group(front, 1.36, 0.1, z)
        tube(pot, 0x865443, 0, 0.39, 0, 0.44, 0.27, 0.78, 8)
        for (let j = 0; j < 7; j++) {
          const leaf = group(pot, 0, 0.71, 0)
          leaf.rotation.y = j * 2.4
          oval(leaf, j % 2 ? 0x446a45 : 0x708345, 0.32, 0.67, 0, 0.16, 0.87, 0.27, 5)
            .rotation.z = -0.37 - (j % 3) * 0.18
        }
      }
      for (const pos of [0.16, 0.46]) {
        const post = s * d * pos
        box(front, lime, 2.12, 1.07, post, 0.62, 2.14, 0.62)
        box(front, lime, 2.12, 2.16, post, 0.78, 0.19, 0.78)
        if (pos < 0.2) {
          tube(front, 0x913a2f, 2.12, 2.45, post, 0.35, 0.21, 0.46, 8)
          tube(front, 0xb7894c, 2.12, 2.69, post, 0.38, 0.38, 0.08, 8)
        }
      }
    }
  }
  finish(box(parent, wall, 0, (floor + h) / 2, 0, w, h - floor, d - 0.08), 'plaster')
  straitsWindows(front, d, floor, h - floor, paint, idx, eclectic)
  // Articulate side gable walls (+Z / -Z) so end-of-block, staggered & taller units never read as flat cardboard
  for (const s of [-1, 1]) {
    const gz = s * (d / 2 - 0.04)
    const sideWall = group(parent, 0, 0, gz)
    sideWall.rotation.y = -s * Math.PI / 2
    // Horizontal lime floor stringcourses & corner pilasters (proud enough to cast crisp shadows)
    box(sideWall, lime, 0.09, floor, 0, 0.2, 0.28, w + 0.06)
    box(sideWall, lime, 0.08, floor + (h - floor) * 0.52, 0, 0.16, 0.2, w + 0.04)
    for (const px of [-w * 0.485, w * 0.485]) {
      box(sideWall, lime, 0.08, h * 0.5, px, 0.18, h, 0.38)
    }
    // Recessed shuttered side casement windows on upper storey(s)
    const upperMid = floor + (h - floor) * 0.56
    for (const wx of [-w * 0.26, w * 0.2]) {
      if (h > floor + 2.2) {
        box(sideWall, lime, 0.09, upperMid, wx, 0.14, 2.08, 1.56)
        box(sideWall, shade, 0.13, upperMid, wx, 0.09, 1.72, 1.2)
        box(sideWall, paint, 0.16, upperMid, wx, 0.07, 1.72, 0.1)
        box(sideWall, lime, 0.14, upperMid - 1.02, wx, 0.28, 0.14, 1.72)
        box(sideWall, lime, 0.14, upperMid + 1.04, wx, 0.24, 0.13, 1.76)
        for (const ws of [-1, 1]) {
          box(sideWall, paint, 0.15, upperMid, wx + ws * 0.82, 0.07, 1.72, 0.48)
        }
      }
    }
    // Ground-floor dark-timber service door + pitched eave hood
    const sideDoorX = -w * 0.18
    finish(box(sideWall, timber, 0.08, 1.25, sideDoorX, 0.16, 2.5, 1.22), 'wood')
    box(sideWall, roof, 0.3, 2.66, sideDoorX, 0.68, 0.14, 1.6).rotation.z = -0.35
    // Cast-iron vertical rainwater downpipe with wall collar brackets
    const pipeX = w * 0.38
    tube(sideWall, 0x3b4042, 0.13, h * 0.5, pipeX, 0.085, 0.085, h, 6)
    for (const py of [1.4, floor, h - 0.6]) {
      box(sideWall, 0x2c3032, 0.1, py, pipeX, 0.2, 0.12, 0.26)
    }
    // Gable parapet coping trim rising cleanly beneath the roof slopes
    if (w > 15) {
      const gap = 2.6
      const main = w * 0.55
      const back = w - main - gap
      for (const [cx, span, rise] of [[(w - main) / 2, main, 2.22], [(back - w) / 2, back, 1.49]]) {
        const slopeLen = Math.hypot(span * 0.5 + 0.12, rise)
        const ang = Math.atan2(rise, span * 0.5)
        for (const rs of [-1, 1]) {
          box(sideWall, 0x5c4236, 0.06, h + rise * 0.52, cx + rs * span * 0.25, 0.16, 0.26, slopeLen)
            .rotation.x = rs * ang
        }
      }
    } else {
      const slopeLen = Math.hypot(w * 0.5 + 0.12, 2.73)
      const ang = Math.atan2(2.73, w * 0.5)
      for (const rs of [-1, 1]) {
        box(sideWall, 0x5c4236, 0.06, h + 1.38, rs * w * 0.25, 0.16, 0.26, slopeLen).rotation.x = rs * ang
      }
    }
  }
  // Articulate rear wall (-X) with stringcourse, louvered kitchen windows & back timber service door
  const rear = group(parent, -w / 2, 0, 0)
  rear.rotation.y = Math.PI
  box(rear, lime, 0.05, floor, 0, 0.16, 0.24, d)
  finish(box(rear, timber, 0.06, 1.3, -d * 0.22, 0.14, 2.6, 1.25), 'wood')
  box(rear, roof, 0.26, 2.72, -d * 0.22, 0.65, 0.12, 1.75).rotation.z = -0.35
  for (const wz of [-d * 0.24, d * 0.24]) {
    box(rear, shade, 0.07, floor + (h - floor) * 0.52, wz, 0.1, 1.65, 1.35)
    box(rear, paint, 0.11, floor + (h - floor) * 0.52, wz, 0.06, 1.65, 0.1)
    box(rear, lime, 0.09, floor + (h - floor) * 0.52 - 0.88, wz, 0.2, 0.12, 1.5)
  }
  // Occasional small masonry vent/kitchen chimney stack along the rear roof edge
  if (idx % 3 === 1) {
    finish(box(parent, 0x7d6558, -w * 0.36, h + 2.35, -d * 0.26, 0.85, 2.1, 0.85), 'stone')
    box(parent, 0x524640, -w * 0.36, h + 3.45, -d * 0.26, 1.05, 0.22, 1.05)
  }
  box(front, lime, 0.09, h, 0, 0.88, 0.24, d)
  box(front, paint, 0.02, h + 0.22, 0, 0.68, 0.17, d)
  if (eclectic) {
    finish(box(front, roof, 0.4, h + 0.33, 0, 1.48, 0.15, d - 0.05), 'tile').rotation.z = -0.28
    for (let j = -4; j <= 4; j++) box(front, timber, 0.52, h - 0.02, j * d * 0.103, 1, 0.09, 0.1).rotation.z = 0.29
  } else {
    box(front, lime, 0, h + 1.18, 0, 0.64, 0.19, d)
    for (let j = -9; j <= 9; j++) {
      const z = j * d * 0.052
      if (j % 9 === 0) {
        box(front, lime, 0, h + 0.84, z, 0.55, 1.28, 0.51)
        box(front, lime, 0, h + 1.5, z, 0.71, 0.15, 0.69)
        tube(front, 0xcab89e, 0, h + 1.79, z, 0.13, 0.29, 0.48, 6)
      } else {
        tube(front, lime, 0, h + 0.53, z, 0.17, 0.09, 0.48, 5)
        tube(front, lime, 0, h + 0.91, z, 0.08, 0.17, 0.39, 5)
      }
    }
  }
  // Two roof volumes with an open strip of sky over the light court.
  if (w > 15) {
    const gap = 2.6
    const main = w * 0.55
    const back = w - main - gap
    const center = w / 2 - main - gap / 2
    pitchedRoof(group(parent, (w - main) / 2, h, 0), main, d - 0.09, 2.22, wall, roof, 0.22, 0.03)
    pitchedRoof(group(parent, (back - w) / 2, h, 0), back, d - 0.09, 1.49, wall, roof, 0.22, 0.03)
    box(parent, 0x302d29, center, h + 0.03, 0, gap, 0.09, d * 0.52)
    for (const s of [-1, 1]) box(parent, roof, center, h + 0.1, s * d * 0.38, gap, 0.23, d * 0.235)
  } else pitchedRoof(group(parent, 0, h, 0), w, d - 0.09, 2.73, wall, roof, 0.25, 0.03)
}
