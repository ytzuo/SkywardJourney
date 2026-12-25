import * as T from 'three'
import { box, group, tube, rod, oval, extrude, bake, type Parent } from './shapes'
import { finish } from './surfaces'
import { timetable, yardY } from './chapter2_line'

const white = 0xfff0d3,
  cream = 0xf8e7be,
  tile = 0xc44430,
  tileDark = 0xa43826,
  tileWarm = 0xd4603e,
  teal = 0x248480,
  olive = 0x4b7450,
  gold = 0xe7aa44,
  iron = 0x243a49,
  wood = 0x875435,
  woodLight = 0xa9724a,
  stone = 0xb8aa96,
  stoneLight = 0xd6cab6,
  blue = 0x366788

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
  shutterCol: number,
  flowerSills: boolean,
  flowerCol: number,
  skipHarborCenter = false,
) {
  const halfW = w * 0.5
  const halfD = d * 0.5
  const winW = count === 2 ? 2.1 : 1.55
  const winH = 2.35
  const xStep = count === 2 ? w * 0.25 : w * 0.3
  const zStep = count === 2 ? d * 0.25 : d * 0.29

  // +/- X facades (east = harbor-facing, west = uphill)
  for (const s of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const k = i - (count - 1) / 2
      if (skipHarborCenter && s === 1 && Math.abs(k) < 0.1) continue
      const wz = k * zStep
      finish(box(g, 0xffca67, s * (halfW + 0.08), y, wz, 0.18, winH, winW), 'lit')
      // Side shutters & stone sill
      box(g, shutterCol, s * (halfW + 0.12), y, wz - winW * 0.5 - 0.28, 0.14, winH + 0.12, 0.52)
      box(g, shutterCol, s * (halfW + 0.12), y, wz + winW * 0.5 + 0.28, 0.14, winH + 0.12, 0.52)
      box(g, stoneLight, s * (halfW + 0.2), y - winH * 0.5 - 0.14, wz, 0.38, 0.24, winW + 0.5)
      if (flowerSills && s === 1) {
        box(g, tileDark, s * (halfW + 0.36), y - winH * 0.5 + 0.12, wz, 0.36, 0.32, winW * 0.85)
        oval(g, flowerCol, s * (halfW + 0.42), y - winH * 0.5 + 0.42, wz, 0.28, 0.26, winW * 0.46, 5)
      }
    }
  }
  // +/- Z facades (north / south lane sides)
  const zCount = count === 3 ? 2 : count
  for (const s of [-1, 1]) {
    for (let i = 0; i < zCount; i++) {
      const k = i - (zCount - 1) / 2
      const wx = k * xStep
      finish(box(g, 0xffca67, wx, y, s * (halfD + 0.08), winW, winH, 0.18), 'lit')
      box(g, shutterCol, wx - winW * 0.5 - 0.26, y, s * (halfD + 0.12), 0.48, winH + 0.12, 0.14)
      box(g, shutterCol, wx + winW * 0.5 + 0.26, y, s * (halfD + 0.12), 0.48, winH + 0.12, 0.14)
      box(g, stoneLight, wx, y - winH * 0.5 - 0.14, s * (halfD + 0.2), winW + 0.46, 0.24, 0.38)
    }
  }
}

function addGableRoof(g: T.Group, w: number, h: number, d: number, wall: number, roof: number, alongZ: boolean) {
  const rg = group(g, 0, h, 0)
  if (alongZ) rg.rotation.y = Math.PI / 2
  const rw = alongZ ? d : w
  const rd = alongZ ? w : d
  const rise = rd * 0.26
  const slopeAngle = Math.atan2(rise, rd * 0.5)
  const slopeLen = Math.hypot(rd * 0.5 + 0.85, rise)
  const gable = new T.Shape()
  gable.moveTo(-rd / 2, 0).lineTo(0, rise).lineTo(rd / 2, 0)
  extrude(rg, wall, gable, rw, 0, 0, 0, 0).rotation.y = Math.PI / 2
  for (const s of [-1, 1]) {
    finish(box(rg, roof, 0, rise * 0.52, s * (rd * 0.26), rw + 1.7, 0.65, slopeLen), 'tile').rotation.x =
      s * slopeAngle
  }
  box(rg, tileDark, 0, rise + 0.18, 0, rw + 2.0, 0.62, 0.78)
  return rise
}

function addChimney(g: T.Group, style: number, cx: number, cy: number, cz: number, wall: number) {
  if (style === 0) {
    // Classic stucco stack with terracotta cornice & twin clay pots
    finish(box(g, wall, cx, cy + 1.1, cz, 1.55, 5.6, 1.55), 'plaster')
    box(g, stoneLight, cx, cy + 3.95, cz, 1.9, 0.36, 1.9)
    for (const s of [-0.36, 0.36]) tube(g, tile, cx + s, cy + 4.45, cz, 0.2, 0.25, 0.75, 6)
  } else if (style === 1) {
    // Tall stone hearth chimney with tiled smoke hood
    finish(box(g, stone, cx, cy + 1.3, cz, 1.75, 6.2, 1.55), 'stone')
    for (const s of [-0.62, 0.62]) box(g, stoneLight, cx + s, cy + 4.75, cz, 0.24, 0.75, 0.24)
    box(g, tile, cx, cy + 5.2, cz, 2.05, 0.32, 1.85)
  } else if (style === 2) {
    // Round terracotta flue pot on brick base
    finish(box(g, tileDark, cx, cy + 0.6, cz, 1.35, 4.4, 1.35), 'stone')
    tube(g, tileWarm, cx, cy + 3.3, cz, 0.32, 0.42, 1.35, 8)
  }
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

function warehouse(parent: Parent, x: number, y: number, z: number, w: number, h: number, wall: number, roof: number, height?: HeightFn) {
  const depth = w * 0.7
  const { floorY, minH } = footprintRange(x, y, z, w, depth, height)
  const g = group(parent, x, floorY, z)
  const plinthBottom = Math.min(-2.8, minH - floorY - 2.4)
  const plinthH = 0.7 - plinthBottom
  finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, 0, w + 1.1, plinthH, depth + 1.1), 'stone')
  finish(box(g, stoneLight, 0, 0.75, 0, w + 1.35, 0.32, depth + 1.35), 'stone')
  finish(box(g, wall, 0, h * 0.5 + 0.4, 0, w, h, depth), 'plaster')
  const rise = addGableRoof(g, w, h + 0.4, depth, wall, roof, false)
  // Clerestory roof ridge monitor for ventilation/daylight
  finish(box(g, wall, 0, h + rise + 0.7, 0, w * 0.58, 1.6, 2.8), 'plaster')
  finish(box(g, 0xffd068, 0, h + rise + 0.75, 1.44, w * 0.52, 0.85, 0.12), 'lit')
  finish(box(g, 0xffd068, 0, h + rise + 0.75, -1.44, w * 0.52, 0.85, 0.12), 'lit')
  finish(box(g, roof, 0, h + rise + 1.7, 0, w * 0.64, 0.42, 3.6), 'tile')
  // Wide timber freight doors + upper loft windows
  for (const s of [-1, 1]) {
    box(g, wood, 0, 2.9, s * (depth * 0.5 + 0.1), 5.6, 4.6, 0.3)
    box(g, iron, 0, 5.25, s * (depth * 0.5 + 0.2), 6.2, 0.26, 0.34)
    for (const wx of [-w * 0.32, w * 0.32]) {
      finish(box(g, 0xffca67, wx, h * 0.62, s * (depth * 0.5 + 0.08), 2.2, 2.0, 0.18), 'lit')
      box(g, iron, wx, h * 0.62, s * (depth * 0.5 + 0.16), 2.4, 0.14, 0.14)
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
  roof: number,
  height?: HeightFn,
) {
  const seed = hash2d(x, z)
  const archetype = seed % 5
  const depthRatio = 0.68 + ((seed >>> 3) % 5) * 0.05 // varied proportions: 0.68..0.88
  const depth = w * depthRatio
  const shutterCol = [teal, blue, olive, wood][(seed >>> 6) % 4]
  const flowerCol = [0xe85662, 0xf28db2, 0xf4c244, 0xdd6b42][(seed >>> 8) % 4]
  const awningCol = [tile, teal, gold, blue][(seed >>> 10) % 4]
  const winCount = (seed >>> 12) % 2 === 0 ? 2 : 3
  const hasQuoins = (seed >>> 13) % 3 === 0
  const hasMoldings = (seed >>> 14) % 2 === 0
  const flowerSills = (seed >>> 15) % 2 === 0
  const chimneyStyle = (seed >>> 16) % 4

  // Account for any side wing in grounding footprint so nothing ever hovers!
  const hasAnnex = archetype === 2
  const annexSide = (seed >>> 18) % 2 === 0 ? 1 : -1
  const groundSpanZ = hasAnnex ? depth + 10.4 : depth + 1.4
  const { floorY, minH } = footprintRange(x, y, z, w + 1.4, groundSpanZ, height)

  const g = group(parent, x, floorY, z)

  // Deep hillside stone retaining foundation extending cleanly into the slope on all corners
  const plinthBottom = Math.min(-3.0, minH - floorY - 2.6)
  const plinthTop = 0.65
  const plinthH = plinthTop - plinthBottom
  finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, 0, w + 1.0, plinthH, depth + 1.0), 'stone')
  finish(box(g, stoneLight, 0, plinthTop + 0.16, 0, w + 1.35, 0.34, depth + 1.35), 'stone')

  // If the downhill foundation wall is tall (steep hillside lot), add a stone cellar archway!
  if (floorY - minH >= 2.8) {
    const cellarY = Math.max(plinthBottom + 2.4, -2.6)
    box(g, iron, 0, cellarY, -(depth * 0.5 + 0.52), 2.8, 3.2, 0.24)
    box(g, stoneLight, 0, cellarY + 1.68, -(depth * 0.5 + 0.56), 3.3, 0.38, 0.32)
    box(g, wood, w * 0.5 + 0.52, cellarY, 0, 0.24, 3.0, 2.4)
  }

  // Main plastered house mass
  finish(box(g, wall, 0, h * 0.5 + plinthTop, 0, w, h, depth), 'plaster')

  // Optional decorative stone corner quoins & inter-story belt course
  if (hasQuoins) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        finish(box(g, stoneLight, sx * (w * 0.5 - 0.15), h * 0.5 + plinthTop, sz * (depth * 0.5 - 0.15), 0.72, h + 0.1, 0.72), 'stone')
      }
    }
  }
  const twoStory = h >= 12.2
  if (hasMoldings && twoStory) {
    finish(box(g, stoneLight, 0, plinthTop + h * 0.48, 0, w + 0.5, 0.34, depth + 0.5), 'stone')
  }

  // Harbor-facing entrance door + hood or awning
  const doorY = plinthTop + 1.85
  box(g, wood, w * 0.5 + 0.08, doorY, 0, 0.28, 3.5, 2.4)
  box(g, stoneLight, w * 0.5 + 0.12, doorY + 1.88, 0, 0.36, 0.32, 2.95)
  finish(box(g, 0xffd26a, w * 0.5 + 0.26, doorY + 1.2, 1.55, 0.36, 0.48, 0.36), 'lit')
  // Side street entrance door
  box(g, wood, 0, doorY, depth * 0.5 + 0.08, 2.4, 3.4, 0.28)
  box(g, tileDark, 0, doorY + 1.95, depth * 0.5 + 0.58, 3.2, 0.3, 1.25).rotation.x = 0.28

  // Fenestration: single-story or rich two-story window rows
  if (twoStory) {
    addWindowRow(g, plinthTop + h * 0.28, w, depth, winCount, shutterCol, false, flowerCol, true)
    addWindowRow(g, plinthTop + h * 0.74, w, depth, winCount, shutterCol, flowerSills, flowerCol, false)
  } else {
    addWindowRow(g, plinthTop + h * 0.62, w, depth, winCount, shutterCol, flowerSills, flowerCol, false)
  }

  // Distinct Roof & Architectural Silhouette per Archetype!
  const roofBase = plinthTop + h
  if (archetype === 0) {
    // Classic coastal gable facing harbor + upper cantilevered balcony + striped shop awning
    const rise = addGableRoof(g, w, roofBase, depth, wall, roof, false)
    addBalcony(g, w * 0.5, plinthTop + h * (twoStory ? 0.54 : 0.42), 0, Math.min(depth * 0.62, 6.2), true, flowerCol)
    addAwning(g, w * 0.5, plinthTop + 3.85, 0, Math.min(depth * 0.76, 7.6), awningCol)
    addChimney(g, chimneyStyle, -w * 0.28, roofBase + rise * 0.45, -depth * 0.2, wall)
  } else if (archetype === 1) {
    // Rotated ridge (gable faces north-south) + projecting rooftop dormer window + timber balcony
    const rise = addGableRoof(g, w, roofBase, depth, wall, roof, true)
    // Dormer window jutting out of the east harbor-facing roof slope
    const dormX = w * 0.24
    finish(box(g, wall, dormX, roofBase + rise * 0.52, 0, 2.8, 2.6, 2.8), 'plaster')
    finish(box(g, 0xffd068, dormX + 1.44, roofBase + rise * 0.52, 0, 0.16, 1.5, 1.45), 'lit')
    for (const s of [-1, 1]) {
      finish(box(g, roof, dormX + 0.15, roofBase + rise * 0.52 + 1.55, s * 0.85, 3.4, 0.34, 1.95), 'tile').rotation.x =
        s * 0.46
    }
    if (twoStory) {
      addBalcony(g, w * 0.5, plinthTop + h * 0.52, (seed % 2 ? 1 : -1) * depth * 0.18, 4.2, false, flowerCol)
    }
    addChimney(g, chimneyStyle, -w * 0.22, roofBase + rise * 0.55, depth * 0.26, wall)
  } else if (archetype === 2) {
    // Stepped L-wing + rooftop sun terrace with wooden grapevine pergola!
    const rise = addGableRoof(g, w, roofBase, depth, wall, roof, false)
    const wingW = w * 0.68
    const wingD = 4.6
    const wingH = Math.max(4.6, h * 0.48)
    const wz = annexSide * (depth * 0.5 + wingD * 0.46)
    finish(box(g, stone, 0, plinthBottom + plinthH * 0.5, wz, wingW + 0.8, plinthH, wingD + 0.8), 'stone')
    finish(box(g, cream, 0, plinthTop + wingH * 0.5, wz, wingW, wingH, wingD), 'plaster')
    finish(box(g, 0xffca67, wingW * 0.5 + 0.08, plinthTop + wingH * 0.55, wz, 0.18, 1.9, 1.8), 'lit')
    // Rooftop terrace railing + timber vine pergola
    const terrY = plinthTop + wingH
    finish(box(g, stoneLight, 0, terrY + 0.18, wz, wingW + 0.4, 0.36, wingD + 0.4), 'stone')
    for (const sx of [-wingW * 0.42, wingW * 0.42]) {
      for (const sz of [-wingD * 0.38, wingD * 0.38]) {
        rod(g, woodLight, 0.14, [sx, terrY + 0.3, wz + sz], [sx, terrY + 2.9, wz + sz])
      }
    }
    finish(box(g, wood, 0, terrY + 2.95, wz, wingW * 0.94, 0.24, wingD * 0.88), 'wood')
    oval(g, 0x4f8e4d, 0, terrY + 3.35, wz, wingW * 0.42, 0.55, wingD * 0.4, 6)
    addChimney(g, chimneyStyle, w * 0.26, roofBase + rise * 0.45, -annexSide * depth * 0.22, wall)
  } else if (archetype === 3) {
    // 4-sided Mediterranean hipped terracotta villa roof + wide front awning + eaves cornice
    finish(box(g, stoneLight, 0, roofBase + 0.25, 0, w + 0.9, 0.5, depth + 0.9), 'stone')
    const hipH = Math.min(w, depth) * 0.42
    const hipWrap = group(g, 0, roofBase + 0.45 + hipH * 0.5, 0)
    hipWrap.scale.set((w + 1.6) / Math.SQRT2, 1, (depth + 1.6) / Math.SQRT2)
    finish(tube(hipWrap, roof, 0, 0, 0, 0.08, 1.0, hipH, 4), 'tile').rotation.y = Math.PI / 4
    oval(g, gold, 0, roofBase + 0.65 + hipH, 0, 0.38, 0.62, 0.38, 6)
    addAwning(g, w * 0.5, plinthTop + 3.8, 0, Math.min(depth * 0.72, 6.8), awningCol)
    addChimney(g, chimneyStyle, -w * 0.22, roofBase + hipH * 0.32, depth * 0.16, wall)
  } else {
    // Belvedere / Tower-House: main gable + slender upper lookout belvedere turret!
    const rise = addGableRoof(g, w, roofBase, depth, wall, roof, (seed >>> 19) % 2 === 1)
    const tw = Math.min(w, depth) * 0.52
    const th = 4.6
    const tx = -w * 0.18
    const tz = ((seed >>> 20) % 2 ? 1 : -1) * depth * 0.16
    finish(box(g, wall, tx, roofBase + rise * 0.3 + th * 0.5, tz, tw, th + rise * 0.4, tw), 'plaster')
    const tTop = roofBase + rise * 0.5 + th
    const tCap = finish(tube(g, roof, tx, tTop + 1.45, tz, 0.35, tw * 0.86, 2.9, 4), 'tile')
    tCap.rotation.y = Math.PI / 4
    oval(g, gold, tx, tTop + 3.05, tz, 0.32, 0.52, 0.32, 6)
    for (const s of [-1, 1]) {
      finish(box(g, 0xffd068, tx + s * (tw * 0.5 + 0.08), tTop - 1.5, tz, 0.16, 1.5, 1.35), 'lit')
      finish(box(g, 0xffd068, tx, tTop - 1.5, tz + s * (tw * 0.5 + 0.08), 1.35, 1.5, 0.16), 'lit')
    }
    addBalcony(g, w * 0.5, plinthTop + h * (twoStory ? 0.54 : 0.44), 0, Math.min(depth * 0.52, 5.0), true, flowerCol)
  }

  return g
}

function silo(p: Parent, x: number, z: number) {
  tube(p, white, x, yardY + 9, z, 6, 6, 18, 12)
  tube(p, teal, x, yardY + 19.5, z, 0.85, 6.6, 3, 12)
  for (const h of [6, 18]) tube(p, tile, x, yardY + h, z, 6.1, 6.1, 1.2, 12)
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

function ship(root: Parent, x: number, z: number, color: number, size: number) {
  const boat = group(root, x, 0, z)
  const hull = new T.Shape()
  hull.moveTo(-39, -7).lineTo(-31, -9).lineTo(25, -9).lineTo(37, -5)
    .lineTo(45, 0).lineTo(37, 5).lineTo(25, 9).lineTo(-31, 9).lineTo(-39, 7).closePath()
  for (const [y, h, tint, scale] of [[-1, 3.6, tile, 0.97], [2.65, 4.1, color, 1], [4.9, 0.55, white, 1.01], [5.2, 0.32, wood, 0.95]]) {
    const layer = extrude(boat, tint, hull, h, 0, 0, y, 0)
    layer.rotation.x = -Math.PI / 2
    layer.scale.set(scale, scale, 1)
  }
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
    bake(boat).castShadow = true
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
      tube(boat, iron, k * 8, 6.1, s * 8, 0.16, 0.18, 1.7, 5)
    }
    box(boat, white, 0, 6.9, s * 8, 49, 0.22, 0.22)
  }
  for (const a of [-4, 17]) {
    box(boat, iron, a, 5.75, 0, 18, 1.1, 13)
    for (let k = -2; k <= 2; k++) box(boat, teal, a + k * 3.35, 6.5, 0, 3.1, 0.65, 12.4)
  }
  tube(boat, gold, 32, 13, 0, 0.26, 0.52, 16, 7)
  rod(boat, iron, 0.12, [32, 20, 0], [6, 7.5, 0])
  box(boat, tile, 29, 20, 0, 6, 2.8, 0.25)
  bake(boat).castShadow = true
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
  bake(g).castShadow = true
  const cable = tube(g, iron, 0, 0, 22, 0.13, 0.13, 1, 5)
  const grab = box(g, wood, 0, 0, 22, 3.1, 2.4, 3.1)
  return (turn: number, lift: number) => {
    g.rotation.y = turn
    const y = 4.1 + lift * 13 + 2.7 * Math.max(0, -Math.cos(turn))
    cable.position.y = (26 + y) / 2
    cable.scale.y = 26 - y
    grab.position.y = y
  }
}

export const portTower = { x: 915, y: 14.9, z: 6 }

export function buildPort(root: T.Group, arch: T.MeshStandardMaterial, height?: HeightFn) {
  const p = group(root)
  // North bulk quay and west fish market meet at a right angle.
  box(p, stone, 1108, -3, -73, 284, 15.84, 16)
  box(p, stone, 974, -3, 36, 16, 15.86, 206)
  for (let i = 0; i < 28; i++) {
    const x = 980 + 9.8 * i
    box(p, iron, x, 2, -64.8, 1.3, 5, 0.8)
    tube(p, iron, x, 5.45, -67, 0.54, 0.72, 1.4, 7)
    box(p, white, x, 4.96, -65.6, 9.7, 0.22, 1)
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

  // Stepped Mediterranean hillside lanes with grounded stone retaining walls & varied town houses.
  const wallPalette = [white, 0xf6c98e, cream, 0xeb9e82, 0xf2d2a0, 0xe8ecd8]
  const roofPalette = [tile, tileDark, tileWarm, tile, 0xb6422c]
  for (let row = 0; row < 3; row++) {
    const x = [959, 919, 876][row], y = [yardY, yardY + 10, yardY + 22][row]
    // Grounded stone street terrace (shortened slightly at north slope edge on row 2 so it never overhangs)
    const laneZ0 = row === 2 ? -52 : -62
    const laneZ1 = 117
    const laneLen = laneZ1 - laneZ0
    const laneMidZ = (laneZ0 + laneZ1) * 0.5
    const skirt = row === 0 ? 3.2 : 7.5
    finish(box(p, stone, x + 9, y - skirt * 0.5, laneMidZ, 4.4, skirt, laneLen), 'stone')
    box(p, stoneLight, x + 9, y + 0.12, laneMidZ, 4.6, 0.24, laneLen + 0.4)
    for (let i = 0; i < 8; i++) {
      if (i === 3 || i === 5) continue
      const z = -59 + i * 24
      const wall = wallPalette[(row * 5 + i * 3) % wallPalette.length]
      const roof = roofPalette[(row * 2 + i) % roofPalette.length]
      const houseW = 12.6 + ((row * 3 + i * 2) % 4) * 1.15
      const houseH = 8.6 + ((row * 4 + i * 7) % 10)
      townHouse(p, x - 2, y, z, houseW, houseH, wall, roof, height)
    }
    if (row) {
      for (let k = 0; k <= 24; k++) {
        const top = y - k * (row === 1 ? 10 : 12) / 24
        box(p, white, x + 10 + k, top - 1.4, 61, 1.1, 3.4, 6)
      }
    }
  }
  // Seafront stalls, alleys, citrus trees and hillside gardens (all grounded to terrain!).
  for (const z of [-43, -20, 18, 38, 76, 116]) {
    const stall = group(p, 974, yardY, z)
    box(stall, wood, 0, 1, 0, 3.4, 2, 7)
    for (const s of [-1, 1]) for (const a of [-1, 1])
      box(stall, wood, 2 * s, 2.2, a * 3.6, 0.24, 4.4, 0.24)
    for (let i = -3; i <= 3; i++)
      box(stall, i % 2 ? white : z > 0 ? teal : tile, 0, 4.5, i * 1.2, 6, 0.45, 1.2).rotation.z = -0.18
  }
  for (let i = 0; i < 8; i++) {
    const z = -48 + i * 24
    for (const [x, y] of [[958, yardY], [919, yardY + 10], [875, yardY + 22]]) {
      if (i === 4 || (i === 2 && x === 919)) continue
      const ty = height ? Math.min(y, height(x, z)) : y
      tube(p, wood, x, ty + 2, z, 0.33, 0.55, 4.5, 6)
      oval(p, i % 2 ? 0x448358 : 0x76a354, x, ty + 5.6, z, 4.1, 4, 3.8, 6)
    }
    if (i !== 4) {
      const wall = wallPalette[(i * 5 + 2) % wallPalette.length]
      const roof = roofPalette[(i * 3 + 1) % roofPalette.length]
      townHouse(p, 854, yardY + 22, z - 5, 14.5 + (i % 3) * 1.2, 11 + (i % 4) * 2.8, wall, roof, height)
    }
    for (const x of [884, 926]) {
      if (i === 4) continue
      const y = x === 884 ? yardY + 22 : yardY + 10
      const cy = height ? Math.min(y, height(x, z + 2)) : y
      tube(p, 0x306746, x, cy + 6, z + 2, 0.3, 2.4, 14 + i % 3 * 2, 7)
    }
  }
  const belfry = group(p, portTower.x, portTower.y, portTower.z)
  finish(box(belfry, white, 0, 15, 0, 11, 31, 11), 'plaster')
  for (let i = 0; i < 4; i++) {
    const face = group(belfry)
    face.rotation.y = i * Math.PI / 2
    tube(face, teal, 0, 23, 5.6, 3.9, 3.9, 0.5, 16).rotation.x = Math.PI / 2
    tube(face, white, 0, 23, 5.9, 3.3, 3.3, 0.3, 16).rotation.x = Math.PI / 2
    for (const angle of [-0.9, 1.2]) {
      const hand = group(face, 0, 23, 6.1)
      hand.rotation.z = angle
      box(hand, iron, 0, 1.1, 0, 0.36, 2.5, 0.22)
    }
  }
  finish(box(belfry, tile, 0, 31, 0, 13, 1.4, 13), 'tile')
  for (const s of [-4, 4]) for (const a of [-4, 4]) finish(box(belfry, white, s, 35, a, 2, 8, 2), 'stone')
  tube(belfry, gold, 0, 35, 0, 1, 3, 4, 9)
  finish(tube(belfry, teal, 0, 44, 0, 0.45, 9.4, 12, 4), 'tile').rotation.y = Math.PI / 4
  oval(belfry, gold, 0, 51, 0, 0.85, 1.45, 0.85, 8)
  breakwater(p, [[1235, -90], [1330, -90], [1390, -26]], tile, true)
  breakwater(p, [[1190, 176], [1280, 120], [1320, 89]], teal, false)
  const boats = [ship(root, 1140, -52, iron, 1), ship(root, 1048, -54, blue, 0.74)]
  for (const z of [0, 48, 96]) {
    box(p, wood, 1004, 2.15, z, 48, 1, 4.8)
    box(p, wood, 986, 3.65, z, 10, 0.52, 4.6).rotation.z = -0.22
    for (let i = 0; i < 6; i++) tube(p, wood, 984 + i * 8, -2, z, 0.52, 0.65, 10, 6)
    for (const s of [-1, 1]) boats.push(ship(root, 1003, z + 6.5 * s, s > 0 ? teal : tile, 0.24))
  }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = 1420 + i * 80, z = 32 + s * 37
    tube(p, s > 0 ? teal : tile, x, 0.8, z, 0.6, 1.85, 2.5, 7)
    finish(tube(p, 0xffd472, x, 2.4, z, 0.5, 0.6, 1, 6), 'lit')
  }
  bake(p, arch).castShadow = true
  const cranes = [1045, 1136, 1158.5].map(x => crane(root, x))
  return (t: number) => {
    boats.forEach((boat, i) => {
      boat.position.y = 0.11 * Math.sin(t * 1.6 + i)
      boat.rotation.x = 0.018 * Math.sin(t + i)
    })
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
