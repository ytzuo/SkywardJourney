import { frontage,stairs,treePit,facingZ } from './frontage'
import { lantern,mark } from './grounding'
import * as T from 'three'
import { box, group, tube, rod, oval, ring, extrude, bake, type Parent } from './shapes'
import { finish } from './surfaces'
import { addPalmTree } from './trees'
import { portLevels, portPlain } from './chapter2_terrain'
import { timetable, yardY } from './chapter2_line'

const white = 0xf7e6c4,
  cream = 0xf4dca8,
  tile = 0xc85535,
  tileDark = 0x9e3e24,
  tileWarm = 0xd97448,
  teal = 0x269298,
  cobalt = 0x1b5c88,
  sandWarm = 0xe8c48d,
  olive = 0x4b7450,
  gold = 0xe8ad42,
  iron = 0x243a49,
  wood = 0x6f4226,
  woodLight = 0x9a653e,
  stone = 0xc4b092,
  stoneLight = 0xdfd1b8,
  blue = 0x24628c

type HeightFn = (x: number, z: number) => number

function hash2d(x: number, z: number) {
  let n = Math.imul(Math.round(x * 3.1) ^ 0x9e3779b1, 0x85ebca6b)
  n = Math.imul(n ^ Math.round(z * 5.7), 0xc2b2ae35)
  return ((n ^ (n >>> 16)) >>> 0)
}

function footprintRange(x: number, y: number, z: number, spanX: number, spanZ: number, height?: HeightFn) {
  if (!height) return { floorY: y, minH: y - 1.5, maxH: y }
  let minH = Infinity
  let maxH = -Infinity
  for (const dx of [-spanX * 0.52, 0, spanX * 0.52]) {
    for (const dz of [-spanZ * 0.52, 0, spanZ * 0.52]) {
      const h = height(x + dx, z + dz)
      if (h < minH) minH = h
      if (h > maxH) maxH = h
    }
  }
  const floorY = Math.min(y, maxH + 0.25)
  return { floorY, minH, maxH }
}

function addWindowRow(
  g: T.Group,
  y: number,
  w: number,
  d: number,
  count: number,
  frameCol: number,
  hasLattice: boolean,
  _flowerCol: number,
  skipHarborCenter = false,
) {
  const halfW = w * 0.5
  const halfD = d * 0.5
  const winW = count === 2 ? 2.05 : 1.55
  const winH = 2.45
  const xStep = count === 2 ? w * 0.25 : w * 0.3
  const zStep = count === 2 ? d * 0.25 : d * 0.29

  // +/- X facades (Middle Eastern pointed-arch cobalt/turquoise/cedar framed glowing alcoves!)
  for (const s of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const k = i - (count - 1) / 2
      if (skipHarborCenter && s === 1 && Math.abs(k) < 0.1) continue
      const wz = k * zStep
      box(g, frameCol, s * (halfW + 0.08), y + 0.12, wz, 0.22, winH + 0.55, winW + 0.55)
      oval(g, frameCol, s * (halfW + 0.09), y + winH * 0.5 + 0.28, wz, 0.22, 0.72, winW * 0.55 + 0.24, 8)
      finish(box(g, 0xffd068, s * (halfW + 0.15), y, wz, 0.14, winH, winW), 'lit')
      box(g, stoneLight, s * (halfW + 0.22), y - winH * 0.5 - 0.18, wz, 0.38, 0.24, winW + 0.65)
      if (hasLattice && s === 1) {
        // Carved cedar mashrabiya vertical mullion bars
        box(g, wood, s * (halfW + 0.24), y, wz, 0.12, winH, 0.14)
        box(g, wood, s * (halfW + 0.24), y + 0.2, wz, 0.12, 0.14, winW)
      }
    }
  }
  // +/- Z facades (north / south lane sides)
  const zCount = count === 3 ? 2 : count
  for (const s of [-1, 1]) {
    for (let i = 0; i < zCount; i++) {
      const k = i - (zCount - 1) / 2
      const wx = k * xStep
      box(g, frameCol, wx, y + 0.12, s * (halfD + 0.08), winW + 0.52, winH + 0.52, 0.22)
      oval(g, frameCol, wx, y + winH * 0.5 + 0.26, s * (halfD + 0.09), winW * 0.54 + 0.22, 0.68, 0.22, 8)
      finish(box(g, 0xffd068, wx, y, s * (halfD + 0.15), winW, winH, 0.14), 'lit')
      box(g, stoneLight, wx, y - winH * 0.5 - 0.18, s * (halfD + 0.22), winW + 0.6, 0.24, 0.38)
    }
  }
}

function addParapet(g: T.Group, y: number, w: number, d: number, col: number, merlons = true) {
  finish(box(g, col, 0, y + 0.28, 0, w + 0.65, 0.56, d + 0.65), 'stone')
  // Low continuous parapet rim
  for (const s of [-1, 1]) {
    box(g, col, 0, y + 0.85, s * (d * 0.5 + 0.05), w + 0.5, 0.72, 0.52)
    box(g, col, s * (w * 0.5 + 0.05), y + 0.85, 0, 0.52, 0.72, d + 0.5)
  }
  if (!merlons) return
  const nx = Math.max(3, Math.floor(w / 2.6))
  const nz = Math.max(3, Math.floor(d / 2.6))
  for (let i = 0; i <= nx; i++) {
    const mx = -w * 0.46 + (i * w * 0.92) / nx
    for (const s of [-1, 1]) box(g, col, mx, y + 1.48, s * (d * 0.5 + 0.05), 1.05, 0.72, 0.56)
  }
  for (let i = 1; i < nz; i++) {
    const mz = -d * 0.46 + (i * d * 0.92) / nz
    for (const s of [-1, 1]) box(g, col, s * (w * 0.5 + 0.05), y + 1.48, mz, 0.56, 0.72, 1.05)
  }
}

function addWindcatcher(g: T.Group, x: number, y: number, z: number, wall: number, accent: number) {
  // Authentic Persian badgir windcatcher tower with dark ventilation slots & protruding cedar beams
  finish(box(g, wall, x, y + 2.8, z, 3.2, 5.6, 2.6), 'plaster')
  finish(box(g, sandWarm, x, y + 5.75, z, 3.6, 0.45, 3.0), 'stone')
  box(g, accent, x, y + 5.25, z, 3.32, 0.35, 2.72)
  for (const s of [-1, 1]) {
    for (const vx of [-0.85, 0, 0.85]) {
      box(g, iron, x + vx, y + 3.6, z + s * 1.32, 0.38, 2.35, 0.14)
    }
    box(g, iron, x + s * 1.62, y + 3.6, z, 0.14, 2.35, 0.95)
  }
  // Protruding cedar scaffolding poles (signature mudbrick/sandstone desert detail)
  for (const py of [2.1, 4.3]) {
    box(g, wood, x, y + py, z, 4.2, 0.18, 0.18)
    box(g, wood, x, y + py, z, 0.18, 0.18, 3.5)
  }
}

function addMashrabiyaBay(g: T.Group, x: number, y: number, z: number, lenZ: number) {
  // Projecting carved cedar mashrabiya lattice bay window overhanging the street
  const depth = 1.65
  for (const s of [-lenZ * 0.34, lenZ * 0.34]) {
    box(g, wood, x + depth * 0.35, y - 1.45, z + s, depth * 0.75, 0.55, 0.36)
  }
  finish(box(g, wood, x + depth * 0.5, y, z, depth, 2.65, lenZ), 'wood')
  finish(box(g, 0xffd268, x + depth + 0.04, y, z, 0.12, 1.75, lenZ * 0.8), 'lit')
  for (let k = -2; k <= 2; k++) {
    box(g, wood, x + depth + 0.1, y, z + (k * lenZ * 0.35) / 2, 0.12, 1.85, 0.14)
  }
  finish(box(g, woodLight, x + depth * 0.55, y + 1.48, z, depth + 0.45, 0.28, lenZ + 0.45), 'wood')
}

function addBalcony(g: T.Group, x: number, y: number, z: number, lenZ: number, ironRails: boolean, flowerCol: number) {
  const depth = 1.9
  finish(box(g, stoneLight, x + depth * 0.5, y, z, depth, 0.36, lenZ), 'stone')
  // Decorative support corbels beneath balcony deck
  for (const s of [-lenZ * 0.36, lenZ * 0.36]) {
    box(g, stone, x + depth * 0.35, y - 0.45, z + s, depth * 0.72, 0.55, 0.42)
  }
  const railCol = ironRails ? iron : wood
  box(g, railCol, x + depth - 0.12, y + 1.15, z, 0.14, 0.14, lenZ)
  for (const s of [-1, 1]) {
    box(g, railCol, x + depth * 0.5, y + 1.15, z + s * (lenZ * 0.5 - 0.08), depth, 0.14, 0.14)
  }
  const posts = Math.max(3, Math.round(lenZ / 1.15))
  for (let i = 0; i <= posts; i++) {
    const pz = z - lenZ * 0.5 + 0.12 + (i * (lenZ - 0.24)) / posts
    box(g, railCol, x + depth - 0.12, y + 0.62, pz, 0.1, 1.05, 0.1)
  }
  // Potted flower planter boxes hanging on the balcony rail
  box(g, tileDark, x + depth + 0.08, y + 0.85, z, 0.38, 0.34, lenZ * 0.46)
  oval(g, flowerCol, x + depth + 0.14, y + 1.16, z, 0.34, 0.3, lenZ * 0.25, 6)
}

function addAwning(g: T.Group, x: number, y: number, z: number, lenZ: number, stripeCol: number) {
  const stripes = 5
  const sw = lenZ / stripes
  for (let i = 0; i < stripes; i++) {
    const sz = z - lenZ * 0.5 + (i + 0.5) * sw
    box(g, i % 2 === 0 ? stripeCol : white, x + 1.15, y, sz, 2.45, 0.16, sw * 0.98).rotation.z = -0.34
  }
  for (const s of [-1, 1]) {
    rod(g, iron, 0.07, [x, y - 1.15, z + s * (lenZ * 0.46)], [x + 2.15, y - 0.38, z + s * (lenZ * 0.46)])
  }
}

function warehouse(parent: Parent, x: number, y: number, z: number, w: number, h: number, wall: number, domeCol: number, height?: HeightFn) {
  const depth = w * 0.7
  const { floorY, minH } = footprintRange(x, y, z, w, depth, height)
  const g = group(parent, x, floorY, z)
  const plinthBottom = Math.min(-2.8, minH - floorY - 2.4)
  const plinthH = 0.7 - plinthBottom
  finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, 0, w + 1.1, plinthH, depth + 1.1), 'stone')
  finish(box(g, stoneLight, 0, 0.75, 0, w + 1.35, 0.32, depth + 1.35), 'stone')
  frontage(facingZ(g),depth/2,.3,w/2)
  // Middle Eastern caravanserai vaulted freight warehouse with crenellated parapet & 3 domes!
  finish(box(g, wall, 0, h * 0.5 + 0.4, 0, w, h, depth), 'plaster')
  addParapet(g, h + 0.4, w, depth, sandWarm, true)
  for (const dx of [-w * 0.3, 0, w * 0.3]) {
    const r = Math.min(w * 0.16, depth * 0.38)
    oval(g, dx === 0 ? domeCol : wall, dx, h + 1.1, 0, r, r * 0.75, r, 12)
    oval(g, gold, dx, h + 1.1 + r * 0.8, 0, 0.28, 0.62, 0.28, 6)
  }
  // Wide pointed-arch cedar freight portals + cobalt-framed loft windows
  for (const s of [-1, 1]) {
    box(g, cobalt, 0, 3.3, s * (depth * 0.5 + 0.08), 6.8, 5.4, 0.24)
    box(g, wood, 0, 2.9, s * (depth * 0.5 + 0.14), 5.6, 4.6, 0.26)
    oval(g, iron, 0, 5.2, s * (depth * 0.5 + 0.16), 2.8, 1.35, 0.24, 10)
    for (const wx of [-w * 0.32, w * 0.32]) {
      box(g, cobalt, wx, h * 0.62, s * (depth * 0.5 + 0.08), 2.5, 2.3, 0.18)
      finish(box(g, 0xffca67, wx, h * 0.62, s * (depth * 0.5 + 0.15), 1.9, 1.75, 0.14), 'lit')
    }
  }
  return g
}

function townHouse(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  wall: number,
  domeCol: number,
  height?: HeightFn,
  yaw=0,
  compact=false,
) {
  const seed = hash2d(x, z)
  // The L-wing needs a wider side yard than the narrow bazaar lots provide.
  const archetype = compact && seed%5===2 ? (seed%2?0:3) : seed%5
  const depthRatio = 0.7 + ((seed >>> 3) % 5) * 0.045
  const depth = w * depthRatio
  const frameCol = [cobalt, teal, wood, cobalt][(seed >>> 6) % 4]
  const flowerCol = [0xe85662, 0xf4c244, 0xdd6b42, 0x269298][(seed >>> 8) % 4]
  const awningCol = [teal, cobalt, gold, tile][(seed >>> 10) % 4]
  const winCount = (seed >>> 12) % 2 === 0 ? 2 : 3
  const hasQuoins = (seed >>> 13) % 3 === 0
  const hasMosaicBand = (seed >>> 14) % 2 === 0
  const hasLattice = (seed >>> 15) % 2 === 0

  // Account for any side wing in grounding footprint so nothing ever hovers!
  const hasAnnex = archetype === 2
  const annexSide = (seed >>> 18) % 2 === 0 ? 1 : -1
  const groundSpanZ = hasAnnex ? depth + 10.4 : depth + 1.4
  const { floorY, minH } = footprintRange(x,y,z,yaw?groundSpanZ:w+1.4,yaw?w+1.4:groundSpanZ,height)

  const g = group(parent, x, floorY, z)

  // Deep hillside sandstone retaining foundation extending cleanly into the slope on all corners
  const plinthBottom = Math.min(-3.0, minH - floorY - 2.6)
  const plinthTop = 0.65
  const plinthH = plinthTop - plinthBottom
  finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, 0, w + 1.0, plinthH, depth + 1.0), 'stone')
  finish(box(g, stoneLight, 0, plinthTop + 0.16, 0, w + 1.35, 0.34, depth + 1.35), 'stone')

  // Downhill sandstone cellar archway on steep hillside lots
  if (floorY - minH >= 2.8) {
    const cellarY = Math.max(plinthBottom + 2.4, -2.6)
    box(g, iron, 0, cellarY, -(depth * 0.5 + 0.52), 2.8, 3.2, 0.24)
    oval(g, iron, 0, cellarY + 1.6, -(depth * 0.5 + 0.52), 1.4, 0.9, 0.24, 8)
    box(g, wood, w * 0.5 + 0.52, cellarY, 0, 0.24, 3.0, 2.4)
  }

  // Main warm desert-stucco house mass
  finish(box(g, wall, 0, h * 0.5 + plinthTop, 0, w, h, depth), 'plaster')

  if (hasQuoins) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        finish(box(g, stoneLight, sx * (w * 0.5 - 0.15), h * 0.5 + plinthTop, sz * (depth * 0.5 - 0.15), 0.72, h + 0.1, 0.72), 'stone')
      }
    }
  }
  const twoStory = h >= 12.2
  if (hasMosaicBand) {
    box(g, archetype % 2 === 0 ? cobalt : teal, 0, plinthTop + h - 0.65, 0, w + 0.3, 0.65, depth + 0.3)
  }
  if (twoStory) {
    finish(box(g, sandWarm, 0, plinthTop + h * 0.48, 0, w + 0.45, 0.34, depth + 0.45), 'stone')
  }

  // Pointed-arch harbor-facing carved doorway portal + glowing brass wall lantern
  g.rotation.y=yaw
  const doorY = plinthTop + 2.13
  frontage(g,w/2+.56,.36,depth/2+.55)
  stairs(g,height ?? (()=>y),w/2+.65,.98,3.85,2.27,false,.24)
  stairs(facingZ(g),height ?? (()=>y),depth/2+.65,.98,2.82,1.83)
  lantern(g,w/2+.28,doorY+1.25,1.95,.32)
  box(g, frameCol, w * 0.5 + 0.08, doorY + 0.35, 0, 0.26, 4.2, 3.4)
  oval(g, iron, w * 0.5 + 0.12, doorY + 1.9, 0, 0.26, 1.05, 1.35, 10)
  box(g, wood, w * 0.5 + 0.14, doorY, 0, 0.24, 3.6, 2.5)
  finish(box(g, 0xffd26a, w * 0.5 + 0.28, doorY + 1.25, 1.95, 0.36, 0.48, 0.36), 'lit')
  // Side lane arched door
  box(g, wood, 0, doorY, depth * 0.5 + 0.08, 2.4, 3.5, 0.28)
  oval(g, iron, 0, doorY + 1.75, depth * 0.5 + 0.09, 1.2, 0.85, 0.26, 8)

  // Pointed-arch fenestration
  if (twoStory) {
    addWindowRow(g, plinthTop + h * 0.28, w, depth, winCount, frameCol, false, flowerCol, true)
    addWindowRow(g, plinthTop + h * 0.74, w, depth, winCount, frameCol, hasLattice, flowerCol, false)
  } else {
    addWindowRow(g, plinthTop + h * 0.62, w, depth, winCount, frameCol, hasLattice, flowerCol, false)
  }

  // 5 Authentic Middle Eastern Rooflines & Coastal Silhouettes!
  const roofBase = plinthTop + h
  if (archetype === 0) {
    // Persian Windcatcher (Badgir) Courtyard House + cantilevered cedar balcony + bazaar awning
    addParapet(g, roofBase, w, depth, sandWarm, true)
    addWindcatcher(g, -w * 0.18, roofBase + 0.4, -depth * 0.12, wall, cobalt)
    addBalcony(g, w * 0.5, plinthTop + h * (twoStory ? 0.54 : 0.42), 0, Math.min(depth * 0.62, 6.0), false, flowerCol)
    addAwning(g, w * 0.5, plinthTop + 3.9, 0, Math.min(depth * 0.74, 7.2), awningCol)
  } else if (archetype === 1) {
    // Glazed-Dome Merchant House (octagonal drum + turquoise/cobalt/ivory cupola + golden finial!)
    addParapet(g, roofBase, w, depth, sandWarm, true)
    const dr = Math.min(w, depth) * 0.34
    finish(tube(g, domeCol === wall ? sandWarm : cobalt, 0, roofBase + 1.2, 0, dr * 0.94, dr * 0.98, 1.7, 10), 'stone')
    oval(g, domeCol, 0, roofBase + 2.0 + dr * 0.45, 0, dr, dr * 0.86, dr, 14)
    oval(g, gold, 0, roofBase + 2.2 + dr * 1.32, 0, 0.32, 0.85, 0.32, 6)
    addAwning(g, w * 0.5, plinthTop + 3.85, 0, Math.min(depth * 0.7, 6.6), awningCol)
  } else if (archetype === 2) {
    // Stepped L-Wing Mashrabiya House + shaded rooftop silk majlis canopy!
    addParapet(g, roofBase, w, depth, sandWarm, false)
    addMashrabiyaBay(g, w * 0.5, plinthTop + h * (twoStory ? 0.68 : 0.58), 0, Math.min(depth * 0.56, 5.2))
    const wingW = w * 0.68
    const wingD = 4.6
    const wingH = Math.max(4.6, h * 0.48)
    const wz = annexSide * (depth * 0.5 + wingD * 0.46)
    finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, wz, wingW + 0.8, plinthH, wingD + 0.8), 'stone')
    finish(box(g, cream, 0, plinthTop + wingH * 0.5, wz, wingW, wingH, wingD), 'plaster')
    finish(box(g, 0xffd068, wingW * 0.5 + 0.08, plinthTop + wingH * 0.55, wz, 0.18, 1.9, 1.8), 'lit')
    const terrY = plinthTop + wingH
    addParapet(g, terrY, wingW, wingD, sandWarm, false)
    for (const sx of [-wingW * 0.4, wingW * 0.4]) {
      for (const sz of [-wingD * 0.36, wingD * 0.36]) {
        rod(g, wood, 0.14, [sx, terrY + 0.4, wz + sz], [sx, terrY + 3.1, wz + sz])
      }
    }
    // Colorful woven silk desert rooftop tent canopy
    box(g, awningCol, 0, terrY + 3.2, wz, wingW * 0.94, 0.24, wingD * 0.9)
    box(g, white, 0, terrY + 3.34, wz, wingW * 0.94, 0.12, wingD * 0.32)
    // Smaller dome on main roof
    const mr = Math.min(w, depth) * 0.25
    oval(g, wall, -w * 0.15, roofBase + 0.8 + mr * 0.35, -annexSide * depth * 0.15, mr, mr * 0.78, mr, 10)
    oval(g, gold, -w * 0.15, roofBase + 1.0 + mr * 1.15, -annexSide * depth * 0.15, 0.25, 0.6, 0.25, 6)
  } else if (archetype === 3) {
    // Crenellated Archway Fortified Villa with twin corner domelet pinnacles & spice awning
    addParapet(g, roofBase, w, depth, sandWarm, true)
    for (const sz of [-depth * 0.42, depth * 0.42]) {
      tube(g, sandWarm, w * 0.42, roofBase + 1.4, sz, 0.95, 1.05, 2.4, 8)
      oval(g, cobalt, w * 0.42, roofBase + 2.8, sz, 1.0, 1.15, 1.0, 8)
      oval(g, gold, w * 0.42, roofBase + 4.1, sz, 0.24, 0.55, 0.24, 6)
    }
    // Recessed rooftop courtyard stair penthouse
    finish(box(g, wall, -w * 0.2, roofBase + 1.5, 0, w * 0.36, 2.6, depth * 0.4), 'plaster')
    box(g, cobalt, -w * 0.2, roofBase + 2.85, 0, w * 0.38, 0.3, depth * 0.42)
    addAwning(g, w * 0.5, plinthTop + 3.8, 0, Math.min(depth * 0.72, 6.8), awningCol)
  } else {
    // Coastal Minaret-Belvedere House: flat crenellated mass + arched domed lookout pavilion!
    addParapet(g, roofBase, w, depth, sandWarm, true)
    const tw = Math.min(w, depth) * 0.52
    const th = 4.4
    const tx = -w * 0.16
    const tz = ((seed >>> 20) % 2 ? 1 : -1) * depth * 0.14
    finish(box(g, wall, tx, roofBase + th * 0.5 + 0.3, tz, tw, th, tw), 'plaster')
    finish(box(g, sandWarm, tx, roofBase + th + 0.45, tz, tw + 0.5, 0.45, tw + 0.5), 'stone')
    const tTop = roofBase + th + 0.65
    oval(g, domeCol, tx, tTop + tw * 0.36, tz, tw * 0.48, tw * 0.52, tw * 0.48, 12)
    oval(g, gold, tx, tTop + tw * 0.95, tz, 0.28, 0.72, 0.28, 6)
    for (const s of [-1, 1]) {
      box(g, cobalt, tx + s * (tw * 0.5 + 0.06), tTop - 1.9, tz, 0.16, 1.85, 1.65)
      finish(box(g, 0xffd068, tx + s * (tw * 0.5 + 0.11), tTop - 1.9, tz, 0.12, 1.45, 1.25), 'lit')
      box(g, cobalt, tx, tTop - 1.9, tz + s * (tw * 0.5 + 0.06), 1.65, 1.85, 0.16)
      finish(box(g, 0xffd068, tx, tTop - 1.9, tz + s * (tw * 0.5 + 0.11), 1.25, 1.45, 0.12), 'lit')
    }
    addMashrabiyaBay(g, w * 0.5, plinthTop + h * (twoStory ? 0.62 : 0.5), 0, Math.min(depth * 0.5, 4.6))
  }

  return g
}

function silo(p: Parent, x: number, z: number) {
  finish(tube(p, white, x, yardY + 9, z, 6, 6, 18, 12), 'plaster')
  for (const h of [6, 17.5]) tube(p, h > 10 ? cobalt : gold, x, yardY + h, z, 6.15, 6.15, 1.15, 12)
  oval(p, teal, x, yardY + 19.6, z, 6.1, 4.2, 6.1, 14)
  oval(p, gold, x, yardY + 24.2, z, 0.45, 1.05, 0.45, 6)
}

export function saltworks(p: T.Group) {
  // Shallow evaporation cells, separated by white dikes and a central haul road.
  const brines = [0x76ccc7, 0x9dded2, 0xc6e9d7, 0xffdcbe, 0xf6b49f, 0xf6d6d1]
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const x = -804 + 53 * i, z = -7 + 47 * j
    box(p, 0xfff9eb, x, 5.05, z, 52.8, 0.45, 46.8)
    box(p, brines[(i + j) % brines.length], x, 5.3, z, 48.5, 0.18, 42.5)
    for (const s of [-1, 1]) box(p, white, x + 25 * s, 5.57, z, 1, 0.8, 44)
    box(p, wood, x + 16, 5.7, z - 21, 4, 0.7, 1.2)
  }
  box(p, stone, -694, 5, -37, 278, 0.3, 10)
  box(p, stone, -816, 5, -91, 9, 0.3, 117)
  warehouse(p, -754, yardY, -133, 27, 8, white, tile)
  warehouse(p, -683, yardY, -133, 22, 8, white, teal)
  for (const x of [-792, -755, -718]) {
    warehouse(p, x, yardY, -62, 31, 11, white, teal)
    box(p, wood, x, yardY + 3, -73.3, 9, 6, 0.6)
  }
  for (const x of [-684, -670, -656]) silo(p, x, -62)
  box(p, iron, -670, 26, -62, 31, 1.2, 2)
  // Covered conveyors feed four spouts aligned with the stopped hoppers.
  box(p, gold, -722, 18.2, -81, 99, 1.6, 3)
  box(p, gold, -673, 19.4, -71, 3.2, 1.5, 22).rotation.x = -0.14
  for (let k = 0; k < 4; k++) {
    const x = -774.5 + k * 13
    for (const z of [-92, -83]) box(p, iron, x, 11, z, 1.3, 13, 1.3)
    box(p, iron, x, 17.5, -86, 4, 1.4, 13)
    tube(p, gold, x, 15.4, -88, 2, 0.9, 3.4, 7)
  }
  for (let i = 0; i < 4; i++) {
    const x = -631 + 18 * i
    tube(p, 0xfffbef, x, 10, -58, 1.4, 10, 10.5, 8)
    tube(p, white, x - 5, 8.4, -69, 1, 7, 7.6, 7)
  }
}

function breakwater(p: Parent, points: number[][], color: number, tall: boolean) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, v] = points[i]
    const length = Math.hypot(u - x, v - z)
    const wall = group(p, x, 0, z)
    wall.rotation.y = -Math.atan2(v - z, u - x)
    box(wall, 0x817769, length / 2, -3.4, 0, length + 4, 13, 10)
    box(wall, white, length / 2, 3.3, 0, length + 4, 0.65, 9.5)
    for (let j = 0; j < length; j += 6)
      box(wall, j % 12 ? 0x8d8074 : stone, j, -0.2, tall ? -6 : 6, 5.6, 5.8, 6.6).rotation.set(j, 0.4 * j, 0.6)
  }
  const [x, z] = points[points.length - 1]
  const beacon = group(p, x, 3, z)
  if (!tall) beacon.scale.setScalar(0.62)
  tube(beacon, stone, 0, -4, 0, 8, 10, 10, 10)
  tube(beacon, white, 0, 13, 0, 3.3, 6, 26, 12)
  for (const y of [7, 18]) tube(beacon, color, 0, y, 0, 6.4 - y / 10, 6.9 - y / 10, 5, 12)
  tube(beacon, iron, 0, 26, 0, 5, 5, 1.2, 12)
  finish(tube(beacon, 0xffdf80, 0, 29, 0, 3, 3, 5, 10), 'lit')
  tube(beacon, color, 0, 33, 0, 0.65, 4.5, 3.2, 10)
  for (let i = 0; i < 8; i++)
    tube(beacon, iron, 3 * Math.cos(i * Math.PI / 4), 29, 3 * Math.sin(i * Math.PI / 4), 0.15, 0.15, 6, 5)
}

function ship(root: Parent, arch:T.MeshStandardMaterial, x: number, z: number, color: number, size: number) {
  const boat = group(root, x, 0, z)
  const hull = new T.Shape()
  boat.name=size<.5?'salt-cutter':'salt-freighter'
  hull.moveTo(-39,0).quadraticCurveTo(-39,-9,-30,-9).lineTo(21,-9)
    .quadraticCurveTo(34,-9,45,0).quadraticCurveTo(34,9,21,9)
    .lineTo(-30,9).quadraticCurveTo(-39,9,-39,0).closePath()
  // Contiguous waterline, flared topsides, gunwale and inset teak deck.
  for (const [bottom,top,tint,scale,tag] of [
    [-2.8,.61,tileDark,.97,14],[.61,1.02,iron,.99,14],[1.02,4.59,color,1,14],
    [4.59,4.98,white,1.006,14],[4.98,5.41,wood,.975,4],
  ]) {
    const layer=extrude(boat,tint,hull,top-bottom,0,0,(bottom+top)/2,0)
    const pos=layer.geometry.attributes.position
    const tex=new Float32Array(pos.count*3)
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getY(i),h=pos.getZ(i)+(top+bottom)/2
      pos.setY(i,v*(1-.055*Math.max(0,1-h)))
      tex.set([u,tag===4?v:h,tag],3*i)
    }
    layer.geometry.computeVertexNormals()
    layer.geometry.setAttribute('finish',new T.BufferAttribute(tex,3))
    layer.rotation.x=-Math.PI/2
    layer.scale.set(scale,scale,1)
  }
  const cutter=size<.5
  for(const s of [-1,1]){
    // Follow the narrowing foredeck. Leave a boarding gap aft.
    const line=[[ -32,8],[-25,8.35],[-18,8.35],[-11,8.35],[-4,8.35],[3,8.35],
      [10,8.35],[17,8.35],[23,8.25],[29,7.35],[35,5.42],[40,2.52],[43,0]]
    for(const [i,[u,v]] of line.entries()){
      tube(boat,iron,u,6.16,s*v,.115,.14,1.62,5)
      if(!i || i===3)continue
      const [last,w]=line[i-1]
      for(const h of [6.18,6.94]) rod(boat,white,.095,[last,h,s*w],[u,h,s*v])
    }
    for(const u of [-27,-14,1,16]){
      ring(boat,iron,u,3.45,s*9.14,1.05,.32,5,12)
      rod(boat,wood,.095,[u,4.4,s*9.2],[u,5.45,s*8.4])
    }
    for(let i=0;i<5;i++){
      const u=-26+i*3.35
      ring(boat,gold,u,3.35,s*9.03,.43,.095,4,10)
      tube(boat,0x16262b,u,3.35,s*9.04,.38,.38,.09,10).rotation.x=Math.PI/2
    }
    const cx=cutter?-8:-24
    ring(boat,0xe5572d,cx,8.04,s*(cutter?7.15:7.65),.88,.24,6,16)
    for(const dx of [-.86,.86]) box(boat,white,cx+dx,8.04,s*(cutter?7.15:7.65),.47,.26,.51)
    finish(tube(boat,s>0?0x31b691:0xff5141,cx+8,cutter?19.4:12.66,s*6.6,.31,.38,.92,8),'lit')
  }
  // Foredeck anchor windlass and mooring bits.
  tube(boat,iron,36,6.08,0,.8,.8,4,12).rotation.x=Math.PI/2
  for(const v of [-2,2]) tube(boat,gold,36,6.08,v,.98,.98,.26,12).rotation.x=Math.PI/2
  if (size < 0.5) {
    // Small fishing cutters with a high wheelhouse and twin net booms.
    box(boat, white, -8, 11, 0, 21, 12, 14)
    box(boat, blue, -8, 14, 0, 21.3, 4, 14.3)
    box(boat, color, -8, 18, 0, 24, 2, 16)
    tube(boat, wood, 9, 19, 0, 0.45, 0.8, 29, 6)
    for (const s of [-1, 1]) {
      rod(boat, wood, 0.6, [9, 10, 0], [20, 22, s * 11])
      rod(boat, iron, 0.3, [9, 33, 0], [20, 22, s * 11])
    }
    for(const side of [-1,1]){
      for(let i=-2;i<=2;i++) box(boat,cream,-8+i*4,14,side*7.21,.42,4.2,.32)
      for(const v of [-4,0,4]) box(boat,cream,-8+side*10.69,14,v,.42,4.2,.42)
      rod(boat,iron,.19,[20,22,side*11],[24,7,side*5])
      for(let j=0;j<3;j++) finish(box(boat,j%2?teal:gold,-30+j*4,6.67,side*3,3.8,2.6,5),'wood')
    }
    tube(boat,white,-11,21,0,.19,.27,5,7)
    box(boat,iron,-11,23,0,.55,.45,6.2)
    const bakedBoat = bake(boat,arch)
    bakedBoat.castShadow = bakedBoat.receiveShadow = true
    boat.scale.setScalar(size)
    return boat
  }
  box(boat, white, -24, 8.2, 0, 17, 6, 15)
  box(boat, blue, -24, 10.1, 0, 17.2, 2.1, 15.2)
  box(boat, white, -24, 11.8, 0, 19, 1, 17)
  tube(boat, tile, -29, 15, 0, 2.3, 2.6, 6, 9)
  tube(boat, iron, -29, 18, 0, 2.4, 2.4, 2, 9)
  for (const s of [-1, 1]) {
    for (let k = -3; k <= 3; k++) {
      box(boat, white, -24 + k * 2.4, 10.1, s * 7.6, 0.32, 2.2, 0.4)
    }
    for(const v of [-5,-2.5,0,2.5,5]) box(boat,cream,-24+s*8.65,10.1,v,.34,2.23,.29)
    for(let i=0;i<5;i++) box(boat,iron,-29,13.2+i*.91,s*2.53,1.1,.11,.25)
    rod(boat,iron,.084,[32,17,0],[25,5.5,s*7.7])
    for(const u of [-22,-19]) tube(boat,iron,u,13.2,4*s,.49,.61,2.1,10)
  }
  ring(boat,cream,-29,16,0,2.34,.19).rotation.x=Math.PI/2
  tube(boat,0x181b1b,-29,19,0,1.93,1.93,.1,16)
  tube(boat,white,-20,16,0,.12,.21,8,8)
  box(boat,iron,-20,19,0,.52,.3,4.7)
  finish(tube(boat,0xffdb85,-20,20.2,0,.24,.3,.58,7),'lit')
  rod(boat,iron,.07,[-20,19.8,0],[32,20.8,0])
  for (const a of [-4, 17]) {
    box(boat, iron, a, 5.75, 0, 18, 1.1, 13)
    for (let k = -2; k <= 2; k++) {
      const u=a+k*3.35
      finish(box(boat,size<.9?0x527c85:teal,u,6.5,0,3.26,.65,12.4),'steel')
      box(boat,0x344849,u+1.4,6.88,0,.22,.16,12.61)
      for(const v of [-5.87,5.87]) box(boat,gold,u+1.4,6.96,v,.52,.18,.37)
    }
  }
  tube(boat, gold, 32, 13, 0, 0.26, 0.52, 16, 7)
  rod(boat, iron, 0.12, [32, 20, 0], [6, 7.5, 0])
  box(boat, tile, 29, 20, 0, 6, 2.8, 0.25)
  const bakedShip = bake(boat,arch)
  bakedShip.castShadow = bakedShip.receiveShadow = true
  boat.scale.setScalar(size)
  return boat
}

function crane(root: Parent, x: number) {
  const g = group(root, x, yardY, -71)
  g.scale.z = 17 / 22
  tube(g, iron, 0, 4, 0, 1.9, 3, 8, 8)
  box(g, gold, 0, 10, 0, 5, 5, 6)
  box(g, blue, 0, 11, 0, 5.1, 2, 6.1)
  box(g, iron, 0, 11, -5, 6, 4, 5)
  for (const s of [-1.2, 1.2]) {
    rod(g, gold, 0.4, [s, 9, 2], [s, 26, 22])
    rod(g, gold, 0.32, [s, 13, 0], [s, 26, 22])
    rod(g, iron, 0.18, [s, 11, -5], [s, 19, 0])
    rod(g, iron, 0.12, [s, 19, 0], [s, 26, 22])
  }
  for (let k = 0; k < 7; k++) box(g, gold, 0, 10 + k * 2.55, 3 + k * 3, 2.8, 0.36, 0.42)
  box(g, gold, 0, 26, 22, 2.8, 0.6, 0.6)
  const bakedCrane = bake(g)
  bakedCrane.castShadow = bakedCrane.receiveShadow = true
  const cable = tube(g, iron, 0, 0, 22, 0.13, 0.13, 1, 5)
  const grab = box(g, wood, 0, 0, 22, 3.1, 2.4, 3.1)
  grab.castShadow = grab.receiveShadow = true
  return (turn: number, lift: number) => {
    g.rotation.y = turn
    const y = 4.1 + lift * 13 + 2.7 * Math.max(0, -Math.cos(turn))
    cable.position.y = (26 + y) / 2
    cable.scale.y = 26 - y
    grab.position.y = y
  }
}

export const portTower = { x: 915, y: portLevels.civic, z: 6 }

const asphalt = 0x525a62
const roadLine = 0xf4ead0
const lawn = 0x6c9a52

function addStreetLamp(p: Parent, x: number, y: number, z: number) {
  lantern(p,x,y+5.72,z,y)
  tube(p, iron, x, y + 2.7, z, 0.12, 0.2, 5.4, 6)
  box(p, iron, x, y + 5.35, z, 0.85, 0.14, 0.14)
  finish(box(p, 0xffd878, x, y + 5.72, z, 0.56, 0.68, 0.56), 'lit')
}

function addRoadStrip(
  p: Parent,
  x: number,
  y: number,
  z: number,
  len: number,
  width: number,
  alongZ: boolean,
  lamps = true,
) {
  const w = alongZ ? width : len
  const d = alongZ ? len : width
  // Deep curbed foundation so roads sit solidly on terraces without any gap
  finish(box(p, stone, x, y - 0.85, z, w + 1.5, 1.9, d + 1.5), 'stone')
  box(p, stoneLight, x, y + 0.08, z, w + 1.7, 0.22, d + 1.7)
  box(p, asphalt, x, y + 0.16, z, w, 0.16, d)
  // Keep the connecting streets and roundabout mouths clear.
  if(alongZ && len>200) for(let dz=-len/2+10;dz<len/2-8;dz+=4){
    if([-12,61,134,196].some(cross=>Math.abs(z+dz-cross)<6)) continue
    const edge=x-width/2
    finish(box(p,stoneLight,edge-1.7,y-.16,z+dz,2.57,.96,3.99),'stone')
    box(p,stone,edge-.49,y+.23,z+dz,.29,.29,3.99)
    box(p,iron,edge-.18,y+.21,z+dz,.3,.022,3.99)
    mark(p,edge-.18,y+.22,z+dz,.68,3,.33,0,.93)
  }
  // Dashed cream road centerlines
  const dashStep = 10
  const count = Math.max(1, Math.floor((len - 6) / dashStep))
  for (let i = 0; i < count; i++) {
    const off = -len * 0.5 + 5 + i * dashStep
    if (alongZ) box(p, roadLine, x, y + 0.25, z + off, 0.24, 0.06, 4.4)
    else box(p, roadLine, x + off, y + 0.25, z, 4.4, 0.06, 0.24)
  }
  if (lamps) {
    const lampStep = 34
    const lCount = Math.max(1, Math.floor((len - 12) / lampStep))
    for (let i = 0; i <= lCount; i++) {
      const off = -len * 0.5 + 8 + i * lampStep
      if (alongZ) addStreetLamp(p, x + (i % 2 ? 1 : -1) * (width * 0.5 + 0.9), y + 0.15, z + off)
      else addStreetLamp(p, x + off, y + 0.15, z + (i % 2 ? 1 : -1) * (width * 0.5 + 0.9))
    }
  }
}

function addCrosswalk(p: Parent, x: number, y: number, z: number, width: number, alongZ: boolean) {
  const stripes = 5
  const span = width - 1.2
  for (let i = 0; i < stripes; i++) {
    const off = -span * 0.5 + (i / (stripes - 1)) * span
    if (alongZ) box(p, roadLine, x + off, y + 0.26, z, 0.65, 0.06, 3.2)
    else box(p, roadLine, x, y + 0.26, z + off, 3.2, 0.06, 0.65)
  }
}

function addRoundabout(p: Parent, cx: number, y: number, cz: number, outerR: number, innerR: number, withTrees: boolean) {
  finish(tube(p, stone, cx, y - 0.85, cz, outerR + 0.9, outerR + 1.2, 1.9, 20), 'stone')
  tube(p, stoneLight, cx, y + 0.08, cz, outerR + 0.85, outerR + 0.85, 0.22, 20)
  tube(p, asphalt, cx, y + 0.16, cz, outerR, outerR, 0.16, 20)
  if (innerR > 1.2) {
    tube(p, stoneLight, cx, y + 0.34, cz, innerR + 0.45, innerR + 0.55, 0.48, 16)
    tube(p, lawn, cx, y + 0.58, cz, innerR, innerR, 0.22, 16)
    if (withTrees) {
      // Decorative central monument & citrus trees
      finish(tube(p, stoneLight, cx, y + 1.5, cz, 1.4, 1.8, 1.8, 8), 'stone')
      tube(p, 0x35b4c2, cx, y + 2.45, cz, 1.15, 1.15, 0.2, 8)
      oval(p, gold, cx, y + 3.2, cz, 0.65, 0.95, 0.65, 8)
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + 0.4
        const tx = cx + Math.cos(a) * (innerR * 0.62)
        const tz = cz + Math.sin(a) * (innerR * 0.62)
        tube(p, wood, tx, y + 1.6, tz, 0.22, 0.34, 2.4, 6)
        oval(p, k % 2 ? 0x488a56 : 0x72a452, tx, y + 3.6, tz, 1.8, 1.8, 1.8, 6)
      }
    }
  }
}

function addPlazaCafe(p: Parent, x: number, y: number, z: number, col: number) {
  tube(p, wood, x, y + 0.55, z, 0.12, 0.16, 1.1, 6)
  tube(p, white, x, y + 1.12, z, 1.05, 1.05, 0.14, 8)
  tube(p, woodLight, x, y + 1.9, z, 0.08, 0.08, 2.2, 5)
  tube(p, col, x, y + 3.05, z, 0.25, 2.05, 0.68, 8)
  for (const [dx, dz] of [[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1.3]]) {
    box(p, wood, x + dx, y + 0.45, z + dz, 0.55, 0.55, 0.55)
  }
}

function addTownHall(p: Parent, x: number, y: number, z: number, height?: HeightFn) {
  // Grand Middle Eastern Coastal Diwan / Governor's Palace anchoring the Civic Piazza!
  const w = 16.0, d = 23.0, h = 14.0
  const { floorY, minH } = footprintRange(x, y, z, w + 2, d + 2, height)
  const g = group(p, x, floorY, z)
  const plinthBottom = Math.min(-3.2, minH - floorY - 2.6)
  const plinthH = 0.85 - plinthBottom
  finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, 0, w + 1.8, plinthH, d + 1.8), 'stone')
  finish(box(g, stoneLight, 0, 1.0, 0, w + 2.2, 0.36, d + 2.2), 'stone')
  // Warm golden-sandstone Diwan palace mass + limestone quoins + lapis mosaic frieze
  finish(box(g, 0xf3d7a8, 0, 1.1 + h * 0.5, 0, w, h, d), 'plaster')
  finish(box(g, sandWarm, 0, 1.1 + h * 0.48, 0, w + 0.55, 0.42, d + 0.55), 'stone')
  box(g, cobalt, 0, 1.1 + h - 0.65, 0, w + 0.35, 0.72, d + 0.35)
  for (const sx of [-w * 0.5, w * 0.5]) {
    for (const sz of [-d * 0.5, d * 0.5]) {
      finish(box(g, stoneLight, sx, 1.1 + h * 0.5, sz, 0.95, h + 0.1, 0.95), 'stone')
    }
  }
  // Monumental East Lapis-Cobalt Pishtaq Grand Portal + Pointed-Arch Colonnade facing the Piazza!
  finish(box(g, stoneLight, w * 0.5 + 1.7, 1.0, 0, 3.6, 0.5, 16.5), 'stone')
  for (let k = -2; k <= 2; k++) {
    finish(tube(g, white, w * 0.5 + 3.0, 4.4, k * 3.4, 0.44, 0.52, 6.4, 8), 'plaster')
  }
  finish(box(g, sandWarm, w * 0.5 + 1.9, 7.85, 0, 3.8, 0.85, 16.8), 'stone')
  finish(box(g, cobalt, w * 0.5 + 0.2, 8.8, 0, 0.6, 15.2, 8.2), 'stone')
  box(g, iron, w * 0.5 + 0.52, 4.6, 0, 0.35, 6.2, 4.6)
  oval(g, iron, w * 0.5 + 0.52, 7.6, 0, 0.35, 2.0, 2.3, 12)
  finish(box(g, 0xffd268, w * 0.5 + 0.62, 4.2, 0, 0.18, 4.8, 3.2), 'lit')
  // Crenellated roof parapet crowned by a Grand Ribbed Turquoise Dome + Twin Flanking Cobalt Cupolas!
  const rTop = 1.1 + h
  addParapet(g, rTop, w, d, sandWarm, true)
  finish(tube(g, cobalt, 0, rTop + 1.8, 0, 5.2, 5.5, 2.6, 12), 'stone')
  ring(g, gold, 0, rTop + 3.15, 0, 5.3, 0.24, 6, 18).rotation.x = Math.PI / 2
  oval(g, teal, 0, rTop + 5.6, 0, 5.8, 5.0, 5.8, 16)
  oval(g, cobalt, 0, rTop + 6.4, 0, 4.8, 4.3, 4.8, 14)
  for (let r = 0; r < 6; r++) {
    const rib = group(g, 0, rTop + 5.6, 0)
    rib.rotation.y = (r * Math.PI * 2) / 6
    ring(rib, gold, 0, 0, 0, 5.6, 0.14, 6, 18).scale.set(1.03, 0.89, 1.03)
  }
  oval(g, gold, 0, rTop + 11.4, 0, 0.48, 1.25, 0.48, 8)
  for (const dz of [-7.6, 7.6]) {
    finish(tube(g, sandWarm, 0, rTop + 1.4, dz, 2.8, 3.0, 1.6, 10), 'stone')
    oval(g, cobalt, 0, rTop + 3.4, dz, 3.1, 2.7, 3.1, 12)
    oval(g, gold, 0, rTop + 6.4, dz, 0.3, 0.72, 0.3, 6)
  }
  // Two rows of cobalt-framed pointed-arch glowing windows + fluttering Silk-Road banners
  for (const wz of [-8.2, -5.0, 5.0, 8.2]) {
    for (const wy of [4.2, 10.6]) {
      box(g, cobalt, w * 0.5 + 0.08, wy + 0.1, wz, 0.22, 3.4, 2.2)
      oval(g, cobalt, w * 0.5 + 0.09, wy + 1.75, wz, 0.2, 0.75, 1.1, 8)
      finish(box(g, 0xffd26c, w * 0.5 + 0.16, wy, wz, 0.14, 2.8, 1.65), 'lit')
      finish(box(g, 0xffd26c, -w * 0.5 - 0.08, wy, wz, 0.2, 2.8, 1.8), 'lit')
    }
  }
  for (const s of [-6.4, 6.4]) {
    rod(g, iron, 0.1, [w * 0.5 + 3.0, 8.1, s], [w * 0.5 + 3.0, 14.8, s])
    box(g, s > 0 ? teal : gold, w * 0.5 + 4.1, 13.7, s, 2.2, 1.25, 0.12)
  }
}

function addCommunitySchool(p: Parent, x: number, y: number, z: number, height?: HeightFn) {
  // Middle Eastern Madrasa Courtyard Schoolhouse with cobalt iwan portal & glazed turquoise dome!
  const w = 16.4, d = 14.8, h = 9.6
  const { floorY, minH } = footprintRange(x, y, z, w + 4, d + 4, height)
  const g = group(p, x, floorY, z)
  const plinthBottom = Math.min(-3.2, minH - floorY - 2.6)
  const plinthH = 0.7 - plinthBottom
  finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, 0, w + 1.4, plinthH, d + 1.4), 'stone')
  finish(box(g, white, 0, 0.7 + h * 0.5, 0, w, h, d), 'plaster')
  addParapet(g, 0.7 + h, w, d, sandWarm, true)
  // Glazed turquoise Madrasa hall dome + golden spire
  finish(tube(g, cobalt, 0, 0.7 + h + 1.6, 0, 4.4, 4.6, 2.0, 12), 'stone')
  oval(g, teal, 0, 0.7 + h + 4.6, 0, 4.7, 4.0, 4.7, 14)
  oval(g, gold, 0, 0.7 + h + 9.1, 0, 0.36, 0.95, 0.36, 6)
  // Cobalt-tiled Pishtaq gateway on front (+X) facade
  finish(box(g, cobalt, w * 0.5 + 0.15, 6.4, 0, 0.5, 11.2, 6.2), 'stone')
  box(g, iron, w * 0.5 + 0.35, 3.6, 0, 0.32, 5.2, 3.4)
  oval(g, iron, w * 0.5 + 0.35, 6.1, 0, 0.32, 1.5, 1.7, 10)
  box(g, wood, w * 0.5 + 0.42, 3.1, 0, 0.24, 4.2, 2.8)
  // Sunny cobalt-framed arched classroom windows
  for (const wz of [-4.8, 4.8]) {
    box(g, cobalt, w * 0.5 + 0.08, 5.4, wz, 0.22, 3.6, 2.15)
    finish(box(g, 0xffd068, w * 0.5 + 0.16, 5.3, wz, 0.14, 3.0, 1.6), 'lit')
  }
  for (let i = -2; i <= 2; i++) {
    finish(box(g, 0xffd068, -w * 0.5 - 0.08, 5.4, i * 2.55, 0.18, 3.2, 1.65), 'lit')
  }
  addAwning(g, w * 0.5, 4.8, 0, 6.0, teal)
}

function addPocketPark(
  p: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  kind: 'fountain' | 'pergola' | 'bocce',
) {
  finish(box(p, stone, x, y - 0.85, z, w + 1.2, 1.9, d + 1.2), 'stone')
  box(p, stoneLight, x, y + 0.12, z, w + 1.4, 0.24, d + 1.4)
  box(p, lawn, x, y + 0.24, z, w - 1.2, 0.18, d - 1.2)
  // Corner shade citrus trees & wooden community benches
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = x + sx * (w * 0.38)
      const tz = z + sz * (d * 0.36)
      tube(p, wood, tx, y + 1.8, tz, 0.24, 0.38, 3.4, 6)
      oval(p, sx * sz > 0 ? 0x458656 : 0x76a852, tx, y + 4.4, tz, 2.4, 2.3, 2.4, 6)
    }
  }
  for (const sz of [-d * 0.34, d * 0.34]) {
    box(p, woodLight, x, y + 0.72, z + sz, 3.2, 0.34, 0.85)
    box(p, iron, x - 1.2, y + 0.45, z + sz, 0.22, 0.55, 0.82)
    box(p, iron, x + 1.2, y + 0.45, z + sz, 0.22, 0.55, 0.82)
  }
  if (kind === 'fountain') {
    finish(tube(p, stoneLight, x, y + 0.85, z, 3.8, 4.2, 1.15, 8), 'stone')
    tube(p, 0x38bcc9, x, y + 1.38, z, 3.2, 3.2, 0.22, 8)
    tube(p, stoneLight, x, y + 2.2, z, 0.75, 1.15, 1.9, 8)
    oval(p, 0xc9f9ff, x, y + 3.4, z, 1.25, 0.7, 1.25, 7)
  } else if (kind === 'pergola') {
    box(p, stoneLight, x, y + 0.32, z, 9.6, 0.2, 7.6)
    for (const sx of [-4.2, 0, 4.2]) {
      for (const sz of [-3.2, 3.2]) rod(p, wood, 0.16, [x + sx, y + 0.3, z + sz], [x + sx, y + 3.5, z + sz])
    }
    finish(box(p, woodLight, x, y + 3.55, z, 9.2, 0.26, 7.0), 'wood')
    oval(p, 0x4d8e4a, x, y + 4.0, z, 4.2, 0.65, 3.2, 7)
  } else {
    // Sunny Mediterranean community clay bocce/recreation court
    box(p, 0xd8a874, x, y + 0.32, z, w * 0.62, 0.16, d * 0.48)
    box(p, white, x, y + 0.41, z, w * 0.56, 0.05, 0.22)
    box(p, white, x, y + 0.41, z, 0.22, 0.05, d * 0.42)
  }
}

type VehicleKind = 'coupe' | 'truck' | 'bus' | 'postvan'

function buildVehicleGeometry(g: T.Group, kind: VehicleKind, bodyCol: number) {
  const wheelY = 0.48
  const addWheels = (zPositions: number[], halfTrack: number, r: number) => {
    for (const wz of zPositions) {
      for (const sx of [-halfTrack, halfTrack]) {
        tube(g, 0x22262c, sx, wheelY, wz, r, r, 0.34, 10).rotation.z = Math.PI / 2
        tube(g, cream, sx + (sx > 0 ? 0.14 : -0.14), wheelY, wz, r * 0.48, r * 0.48, 0.14, 8).rotation.z = Math.PI / 2
      }
    }
  }
  const addLights = (halfW: number, frontZ: number, rearZ: number, lightY: number) => {
    for (const sx of [-halfW, halfW]) {
      oval(g, 0xffe888, sx, lightY, frontZ, 0.2, 0.2, 0.16, 6)
      box(g, 0xd83b2d, sx, lightY, rearZ, 0.26, 0.22, 0.12)
    }
  }

  if (kind === 'coupe') {
    // 1930s Mediterranean coastal coupe (faces +Z)
    box(g, 0x2b323a, 0, 0.55, 0, 1.85, 0.32, 4.35)
    box(g, bodyCol, 0, 0.96, 0.1, 1.96, 0.68, 4.25)
    box(g, bodyCol, 0, 1.48, -0.35, 1.64, 0.68, 2.05)
    box(g, 0x314a5c, 0, 1.48, -0.35, 1.68, 0.46, 1.68)
    box(g, cream, 0, 1.84, -0.35, 1.68, 0.14, 2.1)
    // Chrome front grille & rear spare tire
    box(g, stoneLight, 0, 0.94, 2.24, 0.95, 0.56, 0.1)
    tube(g, 0x22262c, 0, 1.05, -2.14, 0.44, 0.44, 0.24, 8).rotation.x = Math.PI / 2
    addWheels([-1.32, 1.38], 0.98, 0.44)
    addLights(0.68, 2.24, -2.06, 0.98)
  } else if (kind === 'truck') {
    // Vintage port cargo flatbed truck loaded with timber crates & spice sacks
    box(g, 0x2a3038, 0, 0.62, 0, 2.1, 0.36, 6.2)
    box(g, bodyCol, 0, 1.35, 1.85, 2.18, 1.35, 2.1)
    box(g, 0x314a5c, 0, 1.72, 2.02, 2.22, 0.62, 1.45)
    box(g, cream, 0, 2.12, 1.72, 2.22, 0.18, 1.85)
    box(g, bodyCol, 0, 1.02, 2.88, 1.72, 0.72, 0.85)
    // Timber stake bed + colorful cargo load
    box(g, wood, 0, 1.02, -1.15, 2.28, 0.36, 3.85)
    for (const sx of [-1.06, 1.06]) box(g, woodLight, sx, 1.48, -1.15, 0.14, 0.76, 3.8)
    box(g, woodLight, 0, 1.48, -3.02, 2.22, 0.76, 0.14)
    box(g, gold, -0.38, 1.62, -0.5, 1.05, 0.95, 1.35)
    box(g, tile, 0.42, 1.56, -1.85, 1.02, 0.85, 1.4)
    oval(g, cream, -0.38, 1.55, -2.1, 0.56, 0.52, 0.85, 6)
    addWheels([-2.05, 2.15], 1.1, 0.5)
    addLights(0.76, 3.32, -3.1, 1.0)
  } else if (kind === 'bus') {
    // Two-tone coastal seaside omnibus with glowing windows & roof luggage rack
    box(g, 0x2a3038, 0, 0.64, 0, 2.35, 0.38, 8.2)
    box(g, bodyCol, 0, 1.38, 0, 2.48, 1.18, 8.1)
    box(g, cream, 0, 2.36, -0.1, 2.44, 0.95, 7.8)
    box(g, 0xffe084, 0, 2.32, -0.1, 2.5, 0.62, 6.8)
    box(g, 0x314a5c, 0, 2.32, 3.82, 2.15, 0.64, 0.16)
    box(g, bodyCol, 0, 2.92, -0.1, 2.52, 0.24, 7.9)
    // Roof baggage rail & suitcases
    box(g, gold, 0, 3.18, -0.8, 1.9, 0.22, 4.6)
    box(g, wood, -0.35, 3.34, -1.2, 0.85, 0.5, 1.3)
    box(g, tile, 0.42, 3.28, -0.2, 0.75, 0.42, 1.1)
    addWheels([-2.6, 2.55], 1.22, 0.52)
    addLights(0.86, 4.1, -4.1, 1.12)
  } else {
    // Vintage Skyward blue-and-cream postal delivery van
    box(g, 0x2b323a, 0, 0.58, 0, 1.96, 0.34, 4.8)
    box(g, blue, 0, 1.32, -0.2, 2.08, 1.32, 4.4)
    box(g, cream, 0, 1.92, -0.25, 2.12, 0.52, 4.32)
    box(g, gold, 0, 1.32, -0.2, 2.14, 0.2, 4.42)
    box(g, 0x314a5c, 0, 1.72, 1.88, 1.78, 0.52, 0.16)
    box(g, blue, 0, 0.98, 2.18, 1.65, 0.64, 0.68)
    addWheels([-1.45, 1.55], 1.04, 0.46)
    addLights(0.72, 2.54, -2.42, 0.96)
  }
}

function makeMovingVehicle(root: Parent, kind: VehicleKind, bodyCol: number) {
  const g = group(root)
  buildVehicleGeometry(g, kind, bodyCol)
  const bakedCar = bake(g)
  bakedCar.castShadow = bakedCar.receiveShadow = true
  return g
}

function addParkedCar(p: Parent, x: number, y: number, z: number, yaw: number, bodyCol: number, kind: VehicleKind = 'coupe') {
  const g = group(p, x, y, z)
  g.rotation.y = yaw
  buildVehicleGeometry(g, kind, bodyCol)
}

interface RoadTrack {
  length: number
  sample: (dist: number) => { x: number; y: number; z: number; yaw: number }
}

function createRoadTrack(waypoints: [number, number][], y: number): RoadTrack {
  // Smooth closed loop polyline by subdividing corners into graceful quadratic arcs
  const smooth: [number, number][] = []
  const n = waypoints.length
  for (let i = 0; i < n; i++) {
    const prev = waypoints[(i + n - 1) % n]
    const curr = waypoints[i]
    const next = waypoints[(i + 1) % n]
    const dPrev = Math.hypot(curr[0] - prev[0], curr[1] - prev[1])
    const dNext = Math.hypot(next[0] - curr[0], next[1] - curr[1])
    const cut = Math.min(4.8, dPrev * 0.34, dNext * 0.34)
    const ax = curr[0] + ((prev[0] - curr[0]) / dPrev) * cut
    const az = curr[1] + ((prev[1] - curr[1]) / dPrev) * cut
    const bx = curr[0] + ((next[0] - curr[0]) / dNext) * cut
    const bz = curr[1] + ((next[1] - curr[1]) / dNext) * cut
    for (let s = 0; s <= 4; s++) {
      const u = s / 4
      const inv = 1 - u
      smooth.push([
        inv * inv * ax + 2 * inv * u * curr[0] + u * u * bx,
        inv * inv * az + 2 * inv * u * curr[1] + u * u * bz,
      ])
    }
  }
  const segLens: number[] = [0]
  let total = 0
  for (let i = 0; i < smooth.length; i++) {
    const a = smooth[i]
    const b = smooth[(i + 1) % smooth.length]
    total += Math.hypot(b[0] - a[0], b[1] - a[1])
    segLens.push(total)
  }
  return {
    length: total,
    sample(dist: number) {
      const s = ((dist % total) + total) % total
      let lo = 0,
        hi = smooth.length
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (segLens[mid] <= s) lo = mid
        else hi = mid
      }
      const a = smooth[lo]
      const b = smooth[(lo + 1) % smooth.length]
      const span = Math.max(1e-4, segLens[lo + 1] - segLens[lo])
      const u = (s - segLens[lo]) / span
      return {
        x: a[0] + (b[0] - a[0]) * u,
        y,
        z: a[1] + (b[1] - a[1]) * u,
        yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
      }
    },
  }
}

export function portParcels(){
  const parcels:{x:number;z:number;w:number;h:number;yaw:number;design:number}[]=[]
  const blocks=[[-56,-17],[-7,56],[66,129],[139,191],[201,228]]
  function row(axis:number,reverse:boolean,spans:number[][],base:number){
    for(const [lo,hi] of spans){
      const count=Math.floor((hi-lo)/13.25)
      const span=(hi-lo)/count
      for(let i=0;i<count;i++){
        const design=hash2d(axis,lo+i*27)
        const x=axis+1.04*Math.sin(lo+i*2.53)
        const z=lo+(i+.5)*span+.38*Math.sin(design)
        const w=Math.min(10.4+(design%21)*.13,(span-3.15)/.88)
        const h=base+((design>>>8)%9)*.92
        const yaw=(reverse?Math.PI:0)+.068*Math.cos(design*.77)
        parcels.push({x,z,w,h,yaw,design})
      }
    }
  }
  row(950,false,[...blocks.slice(0,3),[139,165]],9)
  row(912,false,[blocks[0],blocks[2],blocks[4]],10)
  row(895,true,[blocks[0],blocks[2],blocks[4]],8)
  row(866,false,[blocks[0],blocks[1],[66,84],blocks[3],blocks[4]],8)
  row(847,true,[blocks[0],blocks[1],[66,84],blocks[3],blocks[4]],9)
  row(812,false,[[-9,45],[76,129],blocks[3],blocks[4]],9)
  row(791,false,blocks.slice(1),7)
  return parcels
}

export function buildPort(root: T.Group, arch: T.MeshStandardMaterial, height?: HeightFn) {
  const p = group(root)
  // North bulk quay, extended West fish-market quay, and new South Bayview Esplanade quay wall
  box(p, stone, 1108, -3, -73, 284, 15.84, 16)
  box(p, stone, 974, -3, 50, 16, 15.86, 236)
  box(p, stone, 1058, -3, 158, 178, 15.86, 16)
  for (let i = 0; i < 28; i++) {
    const x = 980 + 9.8 * i
    box(p, iron, x, 2, -64.8, 1.3, 5, 0.8)
    tube(p, iron, x, 5.45, -67, 0.54, 0.72, 1.4, 7)
    box(p, white, x, 4.96, -65.6, 9.7, 0.22, 1)
  }
  // South harbor esplanade stone coping & mooring bollards
  for (let i = 0; i < 16; i++) {
    const x = 986 + 9.8 * i
    tube(p, iron, x, 5.45, 152.2, 0.45, 0.6, 1.25, 7)
    box(p, white, x, 4.96, 151.2, 9.7, 0.22, 1.0)
  }
  for (const x of [1060, 1104, 1148, 1192]) {
    warehouse(p, x, yardY, -133, 25, 8, white, x < 1120 ? teal : tile, height)
    for (let k = 0; k < 4; k++) {
      const a = x - 10 + k * 5
      const h = k % 2 ? 5 : 2.6
      box(p, [tile, wood, blue, teal][k], a, yardY + h / 2, -78, 4.5, h, 5.5)
      box(p, gold, a, yardY + h / 2, -78, 0.35, h + 0.15, 5.6)
    }
  }
  for (const x of [1080, 1094, 1108]) silo(p, x, -150)

  // ============================================================================
  // PAVED ROAD NETWORK, ROUNDABOUTS & CIVIC PIAZZAS (coastal plain)
  // ============================================================================
  // 1. Coastal Harbor Waterfront Boulevard (x = 968.8, z = -54..171) + South Bayview Promenade (z = 171, x = 968.8..1122)
  addRoadStrip(p, 968.8, yardY, 58.5, 226, 9.0, true, true)
  addRoadStrip(p, 1045.4, yardY, 171.0, 154, 9.0, false, true)
  addRoundabout(p, 968.8, yardY, -54, 7.6, 2.2, false)
  addRoundabout(p, 1122, yardY, 171, 11.8, 5.4, true)
  addCrosswalk(p, 968.8, yardY, 6, 8.8, true)
  addCrosswalk(p, 968.8, yardY, 64, 8.8, true)
  addCrosswalk(p, 968.8, yardY, 132, 8.8, true)
  addCrosswalk(p, 1036, yardY, 171, 8.8, false)
  addCrosswalk(p, 1084, yardY, 171, 8.8, false)

  // 2. Mid-Town Clocktower Civic Avenue (x = 931.5, y = portLevels.civic, z = -50..216)
  addRoadStrip(p, 931.5, portLevels.civic, 83, 266, 7.8, true, true)
  addRoundabout(p, 931.5, portLevels.civic, -50, 6.4, 1.8, false)
  addRoundabout(p, 931.5, portLevels.civic, 216, 7.2, 2.8, true)
  addCrosswalk(p, 931.5, portLevels.civic, 20, 7.6, true)
  addCrosswalk(p, 931.5, portLevels.civic, 96, 7.6, true)
  addCrosswalk(p, 931.5, portLevels.civic, 162, 7.6, true)

  // 3. South Bayview Garden Avenue (z = 211, y = portLevels.garden, x = 974..1122)
  addRoadStrip(p, 1048, portLevels.garden, 211, 148, 7.4, false, true)
  addRoundabout(p, 974, portLevels.garden, 211, 6.0, 1.8, false)
  addRoundabout(p, 1122, portLevels.garden, 211, 6.4, 2.2, false)
  addCrosswalk(p, 1044, portLevels.garden, 211, 7.2, false)

  // School and west lanes
  addRoadStrip(p, 881.5, portLevels.school, 88, 260, 6.2, true, true)
  addRoundabout(p, 881.5, portLevels.school, -42, 5.2, 1.2, false)
  addRoundabout(p, 881.5, portLevels.school, 218, 5.4, 1.4, false)
  addRoadStrip(p, 830.5, portLevels.west, 104, 224, 4.6, true, true)
  // Stone lanes between the avenues, following the triangulated ground.
  for(const z of [-12,61,134,196]){
    for(const [start,end] of [[833,878],[885,927],[936,z===196?971:964]]){
      if(z===-12 && start===833)continue
      for(let x=start;x<end;){
        const next=Math.min(end,x+5)
        const a=height?.(x,z)??portPlain(x), b=height?.(next,z)??portPlain(next)
        const slab=finish(box(p,stoneLight,(x+next)/2,(a+b)/2-.11,z,Math.hypot(next-x,b-a)+.015,.57,4.2),'stone')
        slab.rotation.z=Math.atan2(b-a,next-x)
        x=next
      }
    }
  }
  const link=group(p,968.8,yardY,176)
  addRoadStrip(link,0,0,5,10,6.4,true,false)
  const ramp=group(p,968.8,(yardY+portLevels.garden)/2,196)
  ramp.rotation.x=-Math.atan2(portLevels.garden-yardY,20)
  addRoadStrip(ramp,0,0,0,20,6.4,true,false)

  // ============================================================================
  // 5 DISTINCT MIDDLE EASTERN PORT NEIGHBORHOODS (VARIED SANDSTONE & DOMED BUILDINGS!)
  // ============================================================================
  const wallPalette = [white, 0xedd09c, cream, 0xe4b882, 0xdca276, 0xf2d9b0, 0xe8cfb0]
  const roofPalette = [teal, cobalt, white, teal, gold]

  // --- DISTRICT A: Clocktower Civic Piazza (x = 900..927, z = -10..+46, y = portLevels.civic) ---
  finish(box(p, stone, 913.5, portLevels.civic - .8, 18, 28, 2.0, 58), 'stone')
  box(p, stoneLight, 913.5, portLevels.civic + .16, 18, 27.6, 0.22, 57.6)
  // Central octagonal marble piazza fountain + benches + café parasols!
  finish(tube(p, stoneLight, 918.5, portLevels.civic + .9, 25, 3.4, 3.9, 1.2, 8), 'stone')
  tube(p, 0x35b8c8, 918.5, portLevels.civic + 1.45, 25, 2.85, 2.85, 0.2, 8)
  tube(p, stoneLight, 918.5, portLevels.civic + 2.4, 25, 0.68, 1.05, 1.9, 8)
  oval(p, 0xd4fcff, 918.5, portLevels.civic + 3.6, 25, 1.15, 0.65, 1.15, 7)
  for (const [cx, cz, col] of [
    [923.5, 15, tile],
    [923.5, 23, teal],
    [923.5, 31, gold],
    [913.5, 39, tile],
  ]) {
    addPlazaCafe(p, cx, portLevels.civic + .22, cz, col)
  }
  // Municipal Town Hall & Harbor Post Office anchoring the south side of the Civic Piazza
  addTownHall(p, 905, portLevels.civic, 32, height)

  // Divide the usable lengths between crossings, leaving the larger civic plots open.
  for(const parcel of portParcels()){
    const {x,z,w,h,yaw,design}=parcel
    townHouse(p,x,portPlain(x),z,w,h,wallPalette[design%wallPalette.length],
      roofPalette[(design>>>5)%roofPalette.length],height,yaw,true)
  }
  // Colorful harborside fish-market & craft stalls right along the quay promenade (x = 978.5)
  for (const z of [-44, -22, 16, 36, 74, 96, 118, 142]) {
    const stall = group(p, 978.5, yardY, z)
    box(stall, wood, 0, 1, 0, 3.2, 2, 6.8)
    for (const s of [-1, 1]) for (const a of [-1, 1])
      box(stall, wood, 1.8 * s, 2.2, a * 3.5, 0.22, 4.4, 0.22)
    for (let i = -3; i <= 3; i++)
      box(stall, i % 2 ? white : z > 20 ? teal : tile, 0, 4.5, i * 1.15, 5.4, 0.42, 1.15).rotation.z = -0.18
  }

  addPocketPark(p,909.5,portLevels.civic,162,22,24,'pergola')
  addCommunitySchool(p,864,portLevels.school,104,height)
  addPocketPark(p,811.5,portLevels.west,61,18,18,'fountain')
  // Small west-side service lane joining the homes to Cypress Street.
  for(const [a,b] of [[-8,61],[61,134],[134,196],[196,218]]){
    finish(box(p,stoneLight,801,portLevels.west-.21,(a+b)/2,4.6,.72,b-a),'stone')
    if(b!==218 && b!==61)finish(box(p,stoneLight,814,portLevels.west-.23,b,27,.72,3.7),'stone')
  }
  // --- DISTRICT E: South Bayview Harbor Peninsula Community (x = 978..1122, z = 166..240) ---
  // North Bayfront Row (facing north across Coastal Promenade z = 171 toward the harbor!)
  for (let i = 0; i < 6; i++) {
    const x = 988 + i * 23
    const wall = wallPalette[(i * 2 + 1) % wallPalette.length]
    const roof = roofPalette[(i + 1) % roofPalette.length]
    townHouse(p, x, yardY, 189, 13.6 + (i % 3) * 1.1, 9.6 + ((i * 5) % 7), wall, roof, height, Math.PI/2)
  }
  // South Garden Residential Row + Community Recreation Bocce Park (z = 229, y = portLevels.garden)
  addPocketPark(p, 1044, portLevels.garden, 230, 26, 20, 'bocce')
  for (const x of [984, 1006, 1024, 1068, 1090, 1112]) {
    const idx = Math.round(x / 17)
    townHouse(
      p,
      x,
      portLevels.garden,
      230,
      13.2 + (idx % 3) * 1.1,
      9.4 + ((idx * 5) % 8),
      wallPalette[idx % wallPalette.length],
      roofPalette[(idx + 2) % roofPalette.length],
      height, Math.PI/2,
    )
  }
  // Charming waterfront cafés lining the South Bayview Esplanade (z = 162)
  for (const [cx, col] of [
    [1004, tile],
    [1022, teal],
    [1092, gold],
    [1106, tile],
  ] as [number, number][]) {
    addPlazaCafe(p, cx, yardY + 0.15, 161.5, col)
  }

  // Community Greenery: Grounded Date Palms & Shade Citrus Trees framing Middle Eastern boulevards & courtyards!
  for (let i = 0; i < 12; i++) {
    const z = -44 + i * 24
    for (const [x, y] of [
      [961.5, yardY],
      [924.5, portLevels.civic],
      [877.5, portLevels.school],
      [825.5, portLevels.west],
    ]) {
      if ([-12,61,134,196].some(lane=>Math.abs(z-lane)<3)) continue
      if (x === 924.5 && z > -10 && z < 46) continue
      if (x === 825.5 && z < -12) continue
      const ty = height ? height(x,z) : y
      treePit(p,x,Math.max(ty,y+.29),z)
      if (i % 2 === 0) {
        addPalmTree(p, x, ty - 0.4, z, 0.78 + ((i + Math.round(x)) % 3) * 0.14, i * 0.9 + x * 0.1)
      } else {
        tube(p, wood, x, ty + 1.9, z, 0.28, 0.48, 4.2, 6)
        oval(p, (i + Math.round(x)) % 2 ? 0x448358 : 0x76a354, x, ty + 5.1, z, 3.2, 3.0, 3.0, 6)
      }
    }
  }
  for (const x of [988, 1018, 1052, 1084, 1110]) {
    const ty = portLevels.garden
    addPalmTree(p, x, ty - 0.3, 219.5, 0.72 + (x % 3) * 0.12, x * 0.2)
  }

  // Parked neighborhood cars neatly tucked along Piazza curb & side avenues
  addParkedCar(p, 926.0, portLevels.civic + .22, -2, 0, tile, 'coupe')
  addParkedCar(p, 926.0, portLevels.civic + .22, 12, Math.PI, cream, 'coupe')
  addParkedCar(p, 926.0, portLevels.civic + .22, 42, 0, teal, 'coupe')
  addParkedCar(p, 962.4, yardY + 0.22, -28, Math.PI, gold, 'coupe')
  addParkedCar(p, 962.4, yardY + 0.22, 84, 0, blue, 'postvan')
  addParkedCar(p, 1012, yardY + 0.22, 177.2, Math.PI / 2, tile, 'coupe')
  addParkedCar(p, 1076, yardY + 0.22, 177.2, -Math.PI / 2, olive, 'coupe')
  addParkedCar(p, 1002, portLevels.garden + .22, 216.2, Math.PI / 2, cream, 'coupe')
  addParkedCar(p, 1082, portLevels.garden + .22, 216.2, -Math.PI / 2, tile, 'truck')

  // Iconic Middle Eastern Minaret Clocktower overlooking the Civic Piazza!
  const belfry = group(p, portTower.x, portTower.y, portTower.z)
  finish(box(belfry, sandWarm, 0, 2.5, 0, 12.6, 7.6, 12.6), 'stone')
  finish(box(belfry, white, 0, 16.5, 0, 11.2, 28, 11.2), 'plaster')
  for (const sx of [-5.5, 5.5]) {
    for (const sz of [-5.5, 5.5]) {
      finish(box(belfry, stoneLight, sx, 16.5, sz, 1.0, 28.4, 1.0), 'stone')
    }
  }
  finish(box(belfry, cobalt, 0, 16.8, 0, 11.6, 1.45, 11.6), 'stone')
  for (let i = 0; i < 4; i++) {
    const face = group(belfry)
    face.rotation.y = (i * Math.PI) / 2
    box(face, cobalt, 0, 23.2, 5.48, 8.2, 8.4, 0.28)
    tube(face, gold, 0, 23.2, 5.66, 3.9, 3.9, 0.48, 20).rotation.x = Math.PI / 2
    tube(face, white, 0, 23.2, 5.9, 3.35, 3.35, 0.28, 20).rotation.x = Math.PI / 2
    for (let h = 0; h < 12; h++) {
      const ha = (h * Math.PI * 2) / 12
      box(face, iron, Math.sin(ha) * 2.75, 23.2 + Math.cos(ha) * 2.75, 6.08, 0.22, 0.36, 0.1).rotation.z = -ha
    }
    for (const angle of [-0.9, 1.2]) {
      const hand = group(face, 0, 23.2, 6.14)
      hand.rotation.z = angle
      box(hand, iron, 0, 1.1, 0, 0.36, 2.5, 0.22)
    }
  }
  // Carved projecting muezzin sherefe balcony + horizontal gilded balustrade + arched glowing lantern pavilion!
  finish(box(belfry, sandWarm, 0, 31.0, 0, 13.8, 1.6, 13.8), 'stone')
  ring(belfry, gold, 0, 32.1, 0, 6.8, 0.3, 6, 18).rotation.x = Math.PI / 2
  for (const s of [-4.0, 4.0]) for (const a of [-4.0, 4.0]) finish(box(belfry, white, s, 35.2, a, 1.8, 7.2, 1.8), 'stone')
  finish(tube(belfry, 0xffd268, 0, 35.2, 0, 2.8, 2.8, 5.4, 8), 'lit')
  // Soaring Ribbed Glazed Turquoise & Cobalt Onion Dome + Golden Crescent Finial!
  finish(tube(belfry, cobalt, 0, 39.6, 0, 5.2, 5.5, 2.2, 12), 'stone')
  ring(belfry, gold, 0, 40.75, 0, 5.35, 0.26, 6, 18).rotation.x = Math.PI / 2
  oval(belfry, teal, 0, 44.4, 0, 6.4, 6.0, 6.4, 18)
  oval(belfry, cobalt, 0, 45.8, 0, 5.2, 5.1, 5.2, 16)
  for (let r = 0; r < 8; r++) {
    const rib = group(belfry, 0, 44.4, 0)
    rib.rotation.y = (r * Math.PI * 2) / 8
    ring(rib, gold, 0, 0, 0, 6.2, 0.18, 6, 20).scale.set(1.03, 0.94, 1.03)
  }
  tube(belfry, gold, 0, 51.2, 0, 0.28, 0.65, 3.4, 8)
  oval(belfry, gold, 0, 52.8, 0, 0.75, 1.35, 0.75, 8)

  // Harbor Breakwaters, Cargo Ships, Fishing Piers & South Bayview Marina Pier
  breakwater(p, [[1235, -90], [1330, -90], [1390, -26]], tile, true)
  breakwater(p, [[1190, 176], [1280, 120], [1320, 89]], teal, false)
  const boats = [ship(root, arch, 1140, -52, iron, 1), ship(root, arch, 1048, -54, blue, 0.74)]
  for (const z of [0, 48, 96]) {
    box(p, wood, 1004, 2.15, z, 48, 1, 4.8)
    box(p, wood, 986, 3.65, z, 10, 0.52, 4.6).rotation.z = -0.22
    for (let i = 0; i < 6; i++) tube(p, wood, 984 + i * 8, -2, z, 0.52, 0.65, 10, 6)
    for (const s of [-1, 1]) boats.push(ship(root, arch, 1003, z + 6.5 * s, s > 0 ? teal : tile, 0.24))
  }
  // South Bayview wooden boat pier extending north from the South Esplanade Quay
  box(p, wood, 1068, 2.15, 134, 5.0, 1.0, 38)
  box(p, wood, 1068, 3.65, 148, 4.8, 0.52, 10).rotation.x = 0.22
  for (let i = 0; i < 5; i++) tube(p, wood, 1068, -2, 118 + i * 7.5, 0.5, 0.62, 10, 6)
  for (const s of [-1, 1]) {
    const b = ship(root, arch, 1068 + s * 7.2, 132, s > 0 ? gold : teal, 0.24)
    b.rotation.y = Math.PI / 2
    boats.push(b)
  }

  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = 1420 + i * 80, z = 32 + s * 37
    tube(p, s > 0 ? teal : tile, x, 0.8, z, 0.6, 1.85, 2.5, 7)
    finish(tube(p, 0xffd472, x, 2.4, z, 0.5, 0.6, 1, 6), 'lit')
  }
  const bakedPort = bake(p, arch)
  bakedPort.castShadow = bakedPort.receiveShadow = true

  // ============================================================================
  // LIVELY ANIMATED TOWN TRAFFIC (16 vintage cars, cargo trucks, omnibuses & postal vans!)
  // ============================================================================
  // Track 1: Coastal Harbor Waterfront & South Bayview Boulevard (two-way loop around both roundabouts!)
  const waterfrontTrack = createRoadTrack(
    [
      [966.6, -50],
      [966.6, 173.2],
      [1116, 173.2],
      [1122, 179.4],
      [1130.4, 171.0],
      [1122, 162.6],
      [1116, 168.8],
      [971.0, 168.8],
      [971.0, -50],
      [973.8, -54],
      [968.8, -59.2],
      [963.8, -54],
    ],
    yardY + 0.22,
  )
  // Track 2: Mid-Town Clocktower Civic Avenue (two-way loop past Clocktower Piazza & South Park!)
  const civicTrack = createRoadTrack(
    [
      [929.7, -46],
      [929.7, 212],
      [926.6, 216],
      [931.5, 220.8],
      [936.4, 216],
      [933.3, 212],
      [933.3, -46],
      [935.8, -50],
      [931.5, -54.4],
      [927.2, -50],
    ],
    portLevels.civic + .22,
  )
  // Track 3: South Bayview Garden Avenue (neighborhood residential loop!)
  const gardenTrack = createRoadTrack(
    [
      [978, 212.7],
      [1118, 212.7],
      [1126.2, 211.0],
      [1118, 209.3],
      [978, 209.3],
      [970.0, 211.0],
    ],
    portLevels.garden + .22,
  )
  // Track 4: School Neighborhood Avenue (Tier 2 two-way loop past Community School!)
  const hillsideTrack = createRoadTrack(
    [
      [880.1, -38],
      [880.1, 214],
      [877.6, 218],
      [881.5, 221.8],
      [885.4, 218],
      [882.9, 214],
      [882.9, -38],
      [885.2, -42],
      [881.5, -45.6],
      [877.8, -42],
    ],
    portLevels.school + .22,
  )

  const traffic: { mesh: T.Group; track: RoadTrack; speed: number; offset: number }[] = [
    // Waterfront Boulevard (8 vehicles)
    { mesh: makeMovingVehicle(root, 'bus', teal), track: waterfrontTrack, speed: 9.2, offset: 0.0 },
    { mesh: makeMovingVehicle(root, 'coupe', tile), track: waterfrontTrack, speed: 12.6, offset: 0.13 },
    { mesh: makeMovingVehicle(root, 'truck', blue), track: waterfrontTrack, speed: 8.6, offset: 0.25 },
    { mesh: makeMovingVehicle(root, 'coupe', gold), track: waterfrontTrack, speed: 12.2, offset: 0.39 },
    { mesh: makeMovingVehicle(root, 'bus', tile), track: waterfrontTrack, speed: 9.2, offset: 0.5 },
    { mesh: makeMovingVehicle(root, 'postvan', blue), track: waterfrontTrack, speed: 11.4, offset: 0.63 },
    { mesh: makeMovingVehicle(root, 'truck', tileDark), track: waterfrontTrack, speed: 8.8, offset: 0.76 },
    { mesh: makeMovingVehicle(root, 'coupe', cream), track: waterfrontTrack, speed: 12.4, offset: 0.88 },
    // Clocktower Civic Avenue (5 vehicles)
    { mesh: makeMovingVehicle(root, 'coupe', teal), track: civicTrack, speed: 10.8, offset: 0.05 },
    { mesh: makeMovingVehicle(root, 'postvan', blue), track: civicTrack, speed: 10.2, offset: 0.24 },
    { mesh: makeMovingVehicle(root, 'coupe', tile), track: civicTrack, speed: 11.2, offset: 0.45 },
    { mesh: makeMovingVehicle(root, 'coupe', gold), track: civicTrack, speed: 10.6, offset: 0.66 },
    { mesh: makeMovingVehicle(root, 'coupe', olive), track: civicTrack, speed: 10.9, offset: 0.85 },
    // South Bayview Garden Avenue (3 vehicles)
    { mesh: makeMovingVehicle(root, 'coupe', tileWarm), track: gardenTrack, speed: 9.6, offset: 0.1 },
    { mesh: makeMovingVehicle(root, 'truck', teal), track: gardenTrack, speed: 8.4, offset: 0.48 },
    { mesh: makeMovingVehicle(root, 'coupe', cream), track: gardenTrack, speed: 9.8, offset: 0.78 },
    // Upper Hillside Avenue (3 vehicles)
    { mesh: makeMovingVehicle(root, 'coupe', tile), track: hillsideTrack, speed: 9.8, offset: 0.08 },
    { mesh: makeMovingVehicle(root, 'postvan', blue), track: hillsideTrack, speed: 9.4, offset: 0.42 },
    { mesh: makeMovingVehicle(root, 'coupe', gold), track: hillsideTrack, speed: 10.2, offset: 0.76 },
  ]

  const cranes = [1045, 1136, 1158.5].map(x => crane(root, x))
  return (t: number) => {
    boats.forEach((boat, i) => {
      boat.position.y = 0.11 * Math.sin(t * 1.6 + i)
      boat.rotation.x = 0.018 * Math.sin(t + i)
    })
    // Advance street traffic smoothly along each two-way boulevard & neighborhood avenue
    for (let i = 0; i < traffic.length; i++) {
      const v = traffic[i]
      const pose = v.track.sample(v.offset * v.track.length + t * v.speed)
      v.mesh.position.set(pose.x, pose.y, pose.z)
      v.mesh.rotation.y = pose.yaw
    }
    // Swing over the freight lead only during the port call. Hoist before
    // slewing so that the grab clears the wagons, cargo stacks and bulwark.
    const u = (t + 56) % timetable
    const ease = T.MathUtils.smoothstep
    const overTrack = ease(u, 3, 7) - ease(u, 16, 20)
    cranes[0](0.22 * Math.sin(t * 0.25), 0.36 + 0.25 * Math.sin(t * 0.53))
    cranes[1](-0.15 * Math.sin(t * 0.29), 0.42 + 0.28 * Math.cos(t * 0.32))
    const lift = ease(u, 1, 3) - ease(u, 7, 10) + ease(u, 14, 16) - ease(u, 20, 23)
    cranes[2](Math.PI * overTrack, 0.04 + lift * 0.96)
  }
}
