import { islandZ, junction, railDistance, yardY } from './chapter2_line'
import { Color, MathUtils } from 'three'

const { abs, sin, cos, exp, max, min, hypot } = Math
const { smoothstep, lerp, clamp } = MathUtils

export const ch2Radius = 1810
export const ch2Extent = ch2Radius + 130

export const ch2Departures = [
  { name: '镜海盐原', x: 0, z: 455, y: 76, yaw: 0 },
  { name: '鎏金沙海', x: 0, z: -765, y: 128, yaw: 0 },
  { name: '绯樱火口湖', x: 0, z: 765, y: 136, yaw: Math.PI },
  { name: '绯崖海港', x: 1510, z: 60, y: 102, yaw: 1.24 },
  { name: '玄武风原', x: -906, z: 0, y: 154, yaw: Math.PI / 2 },
]

export function ch2District(x: number, z: number) {
  if (max(abs(x), abs(z)) < 740) return 0
  return abs(z) > abs(x) ? (z < 0 ? 1 : 2) : x > 0 ? 3 : 4
}

export function ch2Region(x: number, z: number) {
  if (x > -850 && x < -545 && z > -170 && z < 135) return '西岸盐场'
  const outer = ch2District(x, z)
  if (outer) return ch2Departures[outer].name
  if (abs(z) > 490 && abs(z) > abs(x)) return z < 0 ? '北盐堤' : '南镜湾'
  if (abs(x) > 490) return x > 0 ? '东霞岸' : '西风坪'
  return '镜海盐原'
}

const bump = (x: number, z: number, r: number) => exp(-(x * x + z * z) / (r * r))

export function ch2Ground(x: number, z: number) {
  // A scalloped evaporite shoreline, separate from the tidal basin to the east.
  const r = hypot(x, z) + 32 * sin(z * 0.015 + x * 0.009) + 18 * cos(x * 0.026 - z * 0.013)
  let base = -2.8

  // 1. Central Salt Crystal Spire Island at (0, 0) — crisp terraced white salt islet (r ≈ 72m)
  const centerB = bump(x, z, 72)
  base = max(base, 11.5 * centerB + 2.2 * smoothstep(centerB, 0.55, 0.82) - 2.4)

  // 2. Outer salt-crust shoals beside the causeway
  const outerShoals =
    7.6 * bump(x + 485, z - 255, 60) +
    7.4 * bump(x + 485, z + 265, 58) +
    7.8 * bump(x - 165, z + 425, 62) +
    7.5 * bump(x - 185, z - 430, 62)
  base = max(base, outerShoals - 2.4)

  const rimRing = smoothstep(r, 575, 735)
  const rimHills =
    18 +
    9 * sin(x * 0.018 + z * 0.015) +
    7 * cos(z * 0.025) +
    4 * sin(x * 0.042 - z * 0.036)
  base = max(base, -2.8 + rimRing * rimHills)

  const sector = ch2District(x, z)
  let h = base
  if (sector) {
    const along = max(abs(x), abs(z))
    const side = min(abs(x), abs(z))
    const weight = smoothstep(along, 740, 845) * (1 - smoothstep(side, 560, 750))
    if (weight > 0) {
      let outerH = base
      if (sector === 1) {
        // North: Golden Dune Sea
        const warp = 1.65 * sin(x * 0.0055 + z * 0.0042)
        const barchan1 = 1 - abs(sin(x * 0.0105 + z * 0.0155 + warp))
        const barchan2 = 1 - abs(sin(z * 0.021 - x * 0.009 + 0.8 * cos(x * 0.007)))
        const microRipple = 1.6 * sin(x * 0.075 + z * 0.055)
        const ridge =
          26 +
          34 * barchan1 * barchan1 +
          16 * barchan2 +
          microRipple +
          20 * smoothstep(-z, 960, 1600)
        const mesas =
          58 * bump(x + 135, z + 1040, 76) +
          60 * bump(x - 135, z + 1040, 76) +
          68 * bump(x + 360, z + 1380, 92) +
          64 * bump(x - 340, z + 1480, 88)
        const oasisD = hypot((x - 40) / 98, (z + 1340) / 86)
        const oasisDip = 1 - smoothstep(oasisD, 0.52, 1.14)
        outerH = lerp(ridge + mesas, -5.8, oasisDip)
        // Dry wadi below the arch and a level shelf for the caravanserai.
        outerH = lerp(outerH, 33, 1 - smoothstep(hypot(x, (z + 1040) * 0.6), 62, 115))
        outerH = lerp(outerH, 5, 1 - smoothstep(hypot(x - 110, z + 1360), 34, 64))
      } else if (sector === 2) {
        // South: Sakura Caldera
        const dx = x * 0.94
        const dz = z - 1265
        const dLake = hypot(dx, dz)
        const ang = Math.atan2(dz, dx)
        const rimRadius = 318 + 26 * sin(ang * 4 + 0.5) + 14 * cos(ang * 7)
        const ridgePeaks = 118 + 26 * sin(ang * 5 + 0.8) + 15 * cos(ang * 9)
        const gully = 1 - 0.14 * abs(sin(ang * 14 + dLake * 0.012))
        const calderaWall = ridgePeaks * gully * exp(-((dLake - rimRadius) ** 2) / (128 * 128))
        const outerSlope = 26 + 14 * sin(x * 0.021 + z * 0.023) + 11 * cos(x * 0.016 - z * 0.019)
        const northPass = 1 - 0.64 * bump(x, z - 940, 118)
        outerH = outerSlope + calderaWall * northPass
        const lakeMask = 1 - smoothstep(dLake, 168, 255)
        outerH = lerp(outerH, -6.5, lakeMask)
        outerH = max(outerH, 11.5 * bump(x, z - 1265, 34) - 2.2)
        outerH += 20 * bump(x - 195, z - 1245, 78)
        outerH = lerp(outerH, 18, 1 - smoothstep(hypot(x + 195, z - 1250), 32, 62))
        const pools = hypot(x - 218, (z - 1245) * 1.25)
        outerH = lerp(outerH, 13 + (x - 195) * 0.26, 1 - smoothstep(pools, 45, 83))
      } else if (sector === 3) {
        // Red headlands shelter the north and south sides of the port.
        const ridge = 24 + 13 * sin(x * 0.019 + z * 0.013) + 9 * cos(z * 0.042)
        const bluff = smoothstep(Math.abs(z), 125, 340)
        outerH = ridge + bluff * (58 + 26 * sin(x * 0.026) + 19 * cos(z * 0.032))
        outerH += 45 * bump(x - 1300, z - 247, 78)
        // A terraced wine estate above the station.
        const estate = max(abs(x - 1185) - 80, abs(z + 255) - 74)
        const bench = (-z - 180) / 20
        const terrace = 29 + 6 * (Math.floor(bench) + smoothstep(bench - Math.floor(bench), 0.68, 1))
        outerH = lerp(outerH, terrace, 1 - smoothstep(estate, 0, 60))
        outerH = lerp(outerH, 52, 1 - smoothstep(hypot(x - 1185, z + 255), 21, 36))
      } else {
        // West: Basalt Wind Plateau
        const wave =
          62 +
          42 * sin(x * 0.0085 + 0.4) * cos(z * 0.009) +
          28 * smoothstep(-x, 940, 1610) +
          10 * sin(x * 0.024 - z * 0.02)
        const tier = Math.floor(wave / 26) * 26 + smoothstep((wave % 26) / 26, 0.0, 0.24) * 26
        const dockMesa = 114 * (1 - smoothstep(hypot((x + 1265) / 145, (z + 45) / 130), 0.74, 1.08))
        const towerMesa = 78 * (1 - smoothstep(hypot((x + 1095) / 128, (z - 225) / 108), 0.72, 1.1))
        const trench = 1 - smoothstep(abs(z - 108 - 34 * sin(x * 0.012)), 28, 86)
        outerH = max(tier, dockMesa, towerMesa) * (1 - trench * 0.52)
        outerH = lerp(outerH, 114, 1 - smoothstep(hypot(x + 1265, z + 45), 43, 86))
        for (let i = -1; i <= 1; i++) {
          const footing = hypot(x + 1095 - i * 58, z - (i ? 225 : 259))
          outerH = lerp(outerH, 78, 1 - smoothstep(footing, 18, 38))
        }
      }
      h = lerp(base, min(194, outerH), weight)
    }
  }

  if (x > 740) {
    // The estuary cuts through the coast to open sea, with a navigable side
    // channel under the red arch. Leave the turning basin clear of the railway.
    const coast = 1500 + 49 * sin(z * 0.016) + 26 * cos(z * 0.033) - 0.00032 * z * z
    const sea = smoothstep(x, max(1030, coast - 85), max(1160, coast + 25))
    const southShore = 131 + 14 * cos(x * 0.021) + 9 * sin(x * 0.045)
    const northShore = -64 - 42 * smoothstep(x, 1230, 1280)
    const basin = smoothstep(x, 960, 980) * smoothstep(z, northShore - 35, northShore)
      * (1 - smoothstep(z, southShore, southShore + 56))
    const inlet = 1 - smoothstep(hypot((x - 1385) / 66, (z - 205) / 108), 0.74, 1.1)
    h = lerp(h, -10 - 4 * smoothstep(x, 1250, 1600), max(sea, basin, inlet))
    // Reclaimed land is confined behind the straight quay walls.
    const apron = max(930 - x, x - 1250, -155 - z, z + 80)
    h = lerp(h, yardY, 1 - smoothstep(apron, 0, 10))
    const town = max(840 - x, x - 965, -74 - z, z - 130)
    const street = yardY + 10 * smoothstep(950 - x, 0, 20) + 12 * smoothstep(910 - x, 0, 20)
    h = lerp(h, street, 1 - smoothstep(town, 0, 16))
  }

  // Low saltworks peninsula, island station and two short shore approaches.
  if (x < -480) {
    const pans = max(-845 - x, x + 555, -165 - z, z - 129)
    h = lerp(h, yardY, 1 - smoothstep(pans, 0, 58))
  }
  const island = hypot((x - junction) / 102, (z - islandZ) / 54)
    + 0.07 * sin(x * 0.065) * smoothstep(abs(z - islandZ), 28, 52)
  if (island < 1.4) h = lerp(h, yardY, 1 - smoothstep(island, 0.81, 1.4))
  if (x >= -835 && x <= 1240 && (x < 930 || z <= -80)) {
    const d = railDistance(x, z)
    if (d < 54) {
      const embankment = smoothstep(-x, 496, 552) + smoothstep(x, 564, 628)
      const bed = lerp(min(h, yardY), yardY, embankment)
      h = lerp(h, bed, 1 - smoothstep(d, 13, 54))
    }
  }

  return h
}

export function ch2SurfaceHeight(x: number, z: number) {
  const a = Math.floor(x / 10) * 10
  const b = Math.floor(z / 10) * 10
  const u = (x - a) / 10
  const v = (z - b) / 10
  const east = ch2Ground(a + 10, b)
  const south = ch2Ground(a, b + 10)
  return u + v <= 1
    ? ch2Ground(a, b) * (1 - u - v) + east * u + south * v
    : ch2Ground(a + 10, b + 10) * (u + v - 1) + east * (1 - v) + south * (1 - u)
}

export function ch2Clearance(x: number, z: number) {
  return max(ch2Ground(x, z), ch2SurfaceHeight(x, z))
}

const sA = new Color()
const sB = new Color()
const sC = new Color()
const saltWhite = new Color(0xf7f5ee)
const saltRim = new Color(0xebe4d4)
const warmGrass = new Color(0x95b868)
const rockCol = new Color(0x767f88)

export function ch2VertexColor(x: number, h: number, z: number, out: Color) {
  out
    .copy(saltWhite)
    .lerp(saltRim, smoothstep(h, 0.5, 4.2))
    .lerp(warmGrass, smoothstep(h, 6.2, 16.5))
    .lerp(rockCol, smoothstep(h, 74, 118))

  const along = max(abs(x), abs(z))
  const side = min(abs(x), abs(z))
  const weight = smoothstep(along, 745, 865) * (1 - smoothstep(side, 540, 720))

  if (weight > 0) {
    switch (ch2District(x, z)) {
      case 1: {
        const oasisGreen = 1 - smoothstep(hypot((x - 40) / 145, (z + 1340) / 132), 0.62, 1.15)
        const strata = 0.5 + 0.5 * sin(h * 0.38)
        sA
          .setHex(0xe2b166)
          .lerp(sB.setHex(0xf7d68c), smoothstep(h, 26, 62))
          .lerp(sC.setHex(strata > 0.5 ? 0xcf7b46 : 0xb55d34), smoothstep(h, 72, 114))
          .lerp(sB.setHex(0x649f54), oasisGreen * smoothstep(h, -0.5, 4.5))
        break
      }
      case 2: {
        const sakuraBand = smoothstep(h, 14, 38) * (1 - smoothstep(h, 88, 128))
        const hotBench = bump(x - 195, z - 1245, 88)
        sA
          .setHex(0xdcd5c2)
          .lerp(sB.setHex(0x75b162), smoothstep(h, 1.5, 13))
          .lerp(sC.setHex(0xeea6bb), sakuraBand * 0.56)
          .lerp(sB.setHex(0xefe6cf), hotBench * 0.68)
          .lerp(sB.setHex(0x616777), smoothstep(h, 108, 142))
        break
      }
      case 3: {
        const estateDist = max(abs(x - 1185) - 82, abs(z + 255) - 76)
        const estateMask = 1 - smoothstep(estateDist, 0, 38)
        const bench = (-z - 180) / 20
        const tier = Math.floor(bench)
        const frac = bench - tier
        const riser = smoothstep(frac, 0.64, 0.96)
        const isSunTier =
          tier === 0 || tier === 6 || (tier === 3 && x < 1185)
        const isRoseTier = tier === 4 && x >= 1185
        const varTone = 0.5 + 0.5 * sin(x * 0.08 + z * 0.06)
        if (isSunTier) {
          sB.setHex(0x6d9946).lerp(sC.setHex(0xdcb036), 0.38 + 0.24 * varTone)
        } else if (isRoseTier) {
          sB.setHex(0x7c9c50).lerp(sC.setHex(0xd67494), 0.42 + 0.22 * varTone)
        } else {
          sB.setHex(0x6b8f4e).lerp(sC.setHex(0x8860c4), 0.48 + 0.24 * varTone)
        }
        // Warm mossy limestone tint on the stepped risers between flower benches
        sB.lerp(sC.setHex(0x8ca45c), riser * 0.58)
        // Warm gravel & lush garden lawn directly beneath the winery courtyard
        const yardMask = 1 - smoothstep(hypot(x - 1185, z + 255), 14, 28)
        sB.lerp(sC.setHex(0xcab98c), yardMask * 0.65)
        const cliffStrata = 0.5 + 0.5 * sin(h * 0.45)
        sA
          .setHex(0xf2d9ab)
          .lerp(sC.setHex(cliffStrata > 0.5 ? 0xcb734a : 0xb15b39), smoothstep(h, 2.5, 28))
          .lerp(sC.setHex(0x7ea856), smoothstep(h, 24, 64) * 0.54)
          .lerp(sB, estateMask * 0.88)
        break
      }
      case 4: {
        const flatTop = clamp((h % 26) / 26, 0, 1)
        const cliffFace = 1 - smoothstep(flatTop, 0.25, 0.72)
        sA
          .setHex(0x4f5968)
          .lerp(sB.setHex(0x75808b), smoothstep(h, 30, 96))
          .lerp(sC.setHex(0x9ea568), smoothstep(flatTop, 0.65, 0.9) * 0.76)
          .lerp(sB.setHex(0x3f4754), cliffFace * 0.35)
        break
      }
      default:
        break
    }
    out.lerp(sA, weight)
  }

  out.multiplyScalar(0.88 + 0.12 * cos(x * 0.036 + sin(z * 0.044)))
  return out
}
