import { Color, MathUtils } from 'three'

const { abs, sin, cos, exp, max, min, hypot, atan2, floor } = Math
const { smoothstep, lerp, clamp } = MathUtils

export const ch3Radius = 2400
export const ch3Extent = ch3Radius + 100

export const ch3Departures = [
  { name: '南洋侨港', x: 210, z: 390, y: 74, yaw: 0.48 },
  { name: '翡翠喀斯特', x: -290, z: -980, y: 82, yaw: 0 },
  { name: '三色火山岛', x: 0, z: 1080, y: 122, yaw: Math.PI },
  { name: '梯田牛角岛', x: 1020, z: 0, y: 92, yaw: -Math.PI / 2 },
  { name: '圣庙佛塔岛', x: -1020, z: 20, y: 82, yaw: Math.PI / 2 },
] as const

export function ch3District(x: number, z: number) {
  if (max(abs(x), abs(z)) < 780) return 0
  return abs(z) > abs(x) ? (z < 0 ? 1 : 2) : x > 0 ? 3 : 4
}

export function ch3Region(x: number, z: number) {
  const outer = ch3District(x, z)
  if (outer === 1) {
    if (hypot(x + 290, z + 1390) < 190) return '破碎海滩海拱'
    if (hypot(x - 340, z + 1940) < 220) return '外海奎笼渔场'
    return '翡翠喀斯特群岛'
  }
  if (outer === 2) {
    if (hypot(x + 245, z - 1525) < 210) return '布罗莫火山环'
    if (hypot(x - 245, z - 1465) < 220) return '帕达尔三色海湾'
    return '三色火山岛'
  }
  if (outer === 3) {
    if (hypot(x - 1630, z + 10) < 250) return '德格拉朗镜面梯田'
    return '梯田牛角岛'
  }
  if (outer === 4) {
    if (hypot(x + 1440, z - 20) < 200) return '海神庙与善恶门'
    return '圣庙佛塔岛'
  }
  if (x > -80 && x < 200 && z > 120 && z < 350) return '姓氏桥水上村'
  if (x > 130 && z < -80 && z > -310) return '海峡灯塔岬'
  if (x < -120 && abs(z) < 210) return '南洋侨港老街'
  return '南洋海峡'
}

const bump = (x: number, z: number, r: number) => exp(-(x * x + z * z) / (r * r))
const ebump = (x: number, z: number, rx: number, rz: number) =>
  exp(-((x / rx) ** 2 + (z / rz) ** 2))

// Fixed karst islet coordinates around the northern Star Lagoon (0, -1620)
export const ch3KarstTowers: readonly [number, number, number, number][] = [
  // [x, z, radius, height]
  [-155, -1640, 56, 74],
  [-110, -1775, 52, 68],
  [25, -1815, 58, 78],
  [175, -1745, 54, 72],
  [235, -1615, 52, 64],
  [125, -1455, 50, 58],
  [-135, -1495, 52, 62],
  // Outer dramatic Ha Long / Raja Ampat limestone stacks
  [-455, -1580, 62, 86],
  [-380, -1845, 58, 82],
  [-175, -1975, 54, 76],
  [165, -1985, 56, 79],
  [445, -1740, 60, 84],
  [410, -1435, 55, 70],
  [15, -1620, 24, 34], // tiny emerald center islet inside the Star Lagoon
]

// Kelimutu Tricolor Crater Lake centers [x, z, radius, rimHeight, lakeColorHex]
export const ch3VolcanoLakes: readonly [number, number, number, number, number][] = [
  [-105, 1785, 72, 108, 0x26b4c8], // Tiwu Koo Fai Nuwa Muri (Turquoise)
  [98, 1775, 68, 106, 0x2aa876], // Tiwu Ata Polo (Emerald Jade)
  [0, 1935, 66, 104, 0xb8462c], // Tiwu Ata Mbupu (Volcanic Ochre-Crimson)
]

// Two curved residential terraces follow the shoulders of Penang Hill.
// Share this centreline with the street builder so roads stay on the graded land.
export function portTerrace(z: number) {
  return (z > 0 ? -323 : -213) + 31 * sin((abs(z) - 260) * 0.017) - 0.22 * (abs(z) - 260)
}

export function ch3Ground(x: number, z: number) {
  // Deep tropical strait ocean floor everywhere outside island footprints
  let h = -12.5 + 1.2 * sin(x * 0.008) * cos(z * 0.008)

  // =========================================================================
  // The island grows out from a winding western divide. Model the shoreline
  // separately from relief so a change in peak height cannot strand the port.
  if (x > -810 && x < 360 && z > -750 && z < 605) {
    const ripple = 9 * sin(0.033 * x + 0.024 * z) + 6 * cos(0.051 * z - 0.019 * x)
    const coast = max(
      351 - hypot(x + 385, (z + 48) * 0.704),
      254 - hypot(x + 303, (z + 334) * 0.83),
      202 - hypot(x + 389, (z - 305) * 1.04),
      132 - hypot(x + 93, (z + 314) * 1.32),
      106 - hypot(x + 565, (z - 296) * 0.9),
      114 - hypot(x + 600, (z + 332) * 1.15),
    ) + ripple
    // Two tidal indentations: the southeast ferry bay and an unbuilt
    // mangrove inlet on the west coast. Only the commercial quay is straight.
    const bay = hypot(x + 57, (z - 351) * 0.94) - 155
    const creek = hypot((x + 734) * 0.86, z - 102 - 19 * sin(x / 52)) - 103
    const headland = 99 - hypot(x + 241, (z - 154) * 1.22)
    const shore = max(min(coast, bay, creek), headland)
    const divide = x + 476 + 46 * sin(z / 87) - 20 * cos(z / 43)
    const peaks = 104 * ebump(divide, z + 81, 134, 205)
      + 61 * ebump(divide + 63, z - 176, 117, 144)
      + 52 * ebump(divide - 58, z + 382, 116, 143)
    const folds = 7 * sin(x / 31 + z / 43) + 4 * cos(x / 19 - z / 37) + ripple * 0.22
    const valley = 1 - 0.47 * bump(x + 469, z - 81 - 0.28 * (x + 469), 85)
    const foothills = smoothstep(-x, 231, 435)
    const upland = 11.5 + foothills * max(0, peaks * valley + folds + 6)
    const t = abs(z)
    const plain = 3.2 + 8.3 * smoothstep(-x, 143, 162)
    const apron = lerp(plain, upland, smoothstep(-x, 224, 279))
    const sanctuary = 8.5 * (1 - smoothstep(t, 61, 85)) * smoothstep(-x, 140, 160)
    const town = apron + sanctuary * (1 - smoothstep(-x, 257, 329))
    const slope = 11.5 + max(0, t - 239) * 0.05
    const street = 1 - smoothstep(abs(x - portTerrace(z)), 68, 154)
    const inland = lerp(upland, slope, street * (1 - smoothstep(t, z < 0 ? 460 : 390, 540)))
    const elevation = lerp(town, inland, smoothstep(t, 217, 256))
    const bank = 1 - smoothstep(max(abs(x + 200) - 36, abs(z - 188) - 22), 0, 22)
    let island = lerp(-12.5, elevation, smoothstep(shore, -54, 64))
    island = lerp(island, town, bank)
    // A low sand shelf, dunes and the reclaimed waterfront run into deep water.
    const quay = max(-151 - x, x + 36, -221 - z, z - 202)
    island = lerp(island, 3.2, 1 - smoothstep(quay, 0, 14))
    const basin = smoothstep(x, -36, -16) * (1 - smoothstep(t, 118, 170))
    island = lerp(island, -11, basin)
    const ferry = smoothstep(z, 199, 228) * (1 - smoothstep(abs(x + 125), 36, 90))
    island = lerp(island, -11, ferry)
    const mudflat = -12.5 + 10 * ebump(x - 42, z - 224, 143, 88)
    const cape = 31 * ebump(x - 225, z + 185, 76, 62) - 12.5
    const sandbar = 17 * ebump(x - 144, z + 165 + 10 * sin(x / 34), 98, 26) - 12.5
    h = max(h, island, mudflat, cape, sandbar)
  }

  // 1. NORTH: Emerald Karst Archipelago (翡翠喀斯特群岛) around (0, -1620)
  // =========================================================================
  const dNorth = hypot(x, z + 1620)
  if (dNorth < 780) {
    let north = -12.5
    // Shallow glowing emerald lagoon reef bed around the Star Lagoon
    const lagoonReef = ebump(x, z + 1620, 320, 290)
    north = max(north, -12.5 + 9.4 * lagoonReef)

    // Steep conical/tower limestone karsts (Ha Long Bay / Raja Ampat silhouettes)
    for (const [kx, kz, kr, kh] of ch3KarstTowers) {
      const d = hypot(x - kx, z - kz)
      if (d < kr * 2.1) {
        const ang = atan2(z - kz, x - kx)
        const flutes = 1 + 0.14 * sin(ang * 5 + kx * 0.1) + 0.09 * cos(ang * 8 - kz * 0.1)
        const u = clamp(d / (kr * 1.24 * flutes), 0, 1.5)
        // Steep limestone cliff profile with rounded jungle dome top
        const cliff = (1 - smoothstep(u, 0.25, 1.05)) * kh
        north = max(north, -12.5 + cliff + 12.5 * (1 - smoothstep(u, 0.72, 1.15)))
      }
    }

    // Forested outer banks behind the karsts, leaving the central lagoon open.
    north = max(north, 58 * ebump(x + 337, z + 1815, 172, 154) - 12.5,
      44 * ebump(x - 459, z + 1607, 127, 198) - 12.5)
    const lagoon = max(abs(x - 149) - 94, abs(z + 1560) - 62)
    north = lerp(north, -3.8, 1 - smoothstep(lagoon, 0, 22))

    // Broken Beach Twin Karst Headlands flanking the Sea Arch channel at (-290, -1390)
    // Left pier at (-368, -1390), right pier at (-212, -1390); deep navigable arch channel at x = -290!
    for (const px of [-368, -212]) {
      const d = hypot(x - px, z + 1390)
      if (d < 120) {
        const tower = 68 * (1 - smoothstep(d, 22, 64))
        north = max(north, -12.5 + tower)
      }
    }
    // Keep the arch water channel strictly deep and clear for boats & low-flying planes
    const archChannel = (1 - smoothstep(abs(x + 290), 45, 62)) * (1 - smoothstep(abs(z + 1390), 75, 115))
    north = lerp(north, -10.5, archChannel)

    // Northern Pinisi Dock islet at (-65, -1355), low flat stone quay facing south strait
    const dockPad = max(-102 - x, x + 28, -1382 - z, z + 1335)
    north = lerp(north, 3.4, 1 - smoothstep(dockPad, 0, 14))
    // Keep southern approach to Northern Pinisi Dock deep (z > -1330)
    const northDockApproach = smoothstep(z, -1332, -1314) * (1 - smoothstep(abs(x + 65), 62, 95))
    north = lerp(north, -10.8, northDockApproach)

    // Shallow turquoise shelf under Kampong Water Village at (155, -1560)
    const kampongShelf = ebump(x - 155, z + 1560, 82, 72)
    north = lerp(north, -2.0, clamp(kampongShelf * 1.1, 0, 1) * (1 - smoothstep(north, -1.5, 4)))

    h = max(h, north)
    if (archChannel > 0.01) h = lerp(h, -10.5, archChannel)
    if (northDockApproach > 0.01) h = lerp(h, -10.8, northDockApproach)
  }

  // =========================================================================
  // 2. SOUTH: Tricolor Volcano Island (三色火山岛) around (0, 1740)
  //    Kelimutu Tricolor Crater Lakes + Bromo Ash Cone + Padar Tricolor Bays
  // =========================================================================
  const dSouth = hypot(x, z - 1740)
  if (dSouth < 835) {
    const ang = atan2(z - 1740, x)
    const lobe = 1 + 0.16 * sin(ang * 3 + 0.6) + 0.09 * cos(ang * 5 - 0.4)
    const rNorm = hypot(x / 670, (z - 1740) / 585) / lobe
    const baseCone = 112 * (1 - smoothstep(rNorm, 0.22, 1.04))
    const ridges =
      14 * sin(ang * 7 + dSouth * 0.008) * smoothstep(rNorm, 0.18, 0.65) * (1 - smoothstep(rNorm, 0.72, 1.0))
    let south = -12.5 + baseCone + ridges

    // Kelimutu 3 Summit Crater Rim Walls + Recessed Crater Bowls
    for (const [lx, lz, lr, rimH] of ch3VolcanoLakes) {
      const d = hypot(x - lx, z - lz)
      if (d < lr * 2.4) {
        const rimRing = exp(-(((d - lr * 1.06) / (lr * 0.44)) ** 2))
        south = max(south, rimH * rimRing + 45 * (1 - smoothstep(d, lr * 0.9, lr * 2.1)))
        // Carve crisp sunken crater bowl below lake surface (lake water plane sits at y = 66)
        const bowl = 1 - smoothstep(d, lr * 0.68, lr * 1.02)
        south = lerp(south, 54, bowl)
      }
    }

    // Mount Bromo Sand-Sea Caldera + Smoking Cinder Cone at (-245, 1525)
    const dBromo = hypot(x + 245, z - 1525)
    if (dBromo < 245) {
      // Flat volcanic ash sea basin at y = 34
      const ashBasin = 1 - smoothstep(dBromo, 115, 175)
      south = lerp(south, 34, ashBasin)
      // Outer caldera rim wall around ash sea
      const ashRim = 62 * exp(-(((dBromo - 165) / 48) ** 2))
      south = max(south, 22 + ashRim)
      // Central ribbed Bromo cinder cone rising to y = 88 with crater vent at y = 66
      if (dBromo < 95) {
        const cone = 88 * (1 - smoothstep(dBromo, 18, 86))
        const vent = 1 - smoothstep(dBromo, 14, 28)
        south = max(south, 34 + cone * 0.64)
        south = lerp(south, 62, vent)
      }
    }

    // Padar Island Tricolor Crescent Bays carved into the northeast coast around (245, 1465)
    const bay1 = 1 - smoothstep(hypot(x - 210, z - 1405), 52, 95) // White sand bay
    const bay2 = 1 - smoothstep(hypot(x - 325, z - 1495), 54, 96) // Pink coral sand bay
    const bay3 = 1 - smoothstep(hypot(x - 285, z - 1625), 48, 88) // Black volcanic sand bay
    const bayCarve = max(bay1, bay2, bay3)
    south = lerp(south, -4.5, bayCarve)
    // Dramatic narrow Padar lookout spine separating the crescent bays
    const padarSpine = 56 * ebump(x - 250, z - 1515, 34, 92)
    south = max(south, padarSpine - 4)

    // Open the three enlarged coastal coves to the strait.
    const inlet = max(210 - x, z - 1406 - (x - 210) * 0.55)
    south = lerp(south, -7, 1 - smoothstep(inlet, 0, 42))
    // South Volcano Bay Ferry Dock & Bustling Coastal Fishing Town (x in [58, 225], z in [1325, 1418])
    const southTown = max(-66 - x, x - 218, 1326 - z, z - 1410)
    south = lerp(south, min(south, 6 + 0.14 * max(0, southTown)), 1 - smoothstep(southTown, 0, 95))
    south = lerp(south, 5.2, 1 - smoothstep(southTown, 0, 22))
    const ferryDock = max(98 - x, x - 172, 1286 - z, z - 1338)
    south = lerp(south, 3.4, 1 - smoothstep(ferryDock, 0, 14))
    const southDockApproach = (1 - smoothstep(z, 1265, 1292)) * (1 - smoothstep(abs(x - 135), 60, 96))
    south = lerp(south, -10.8, southDockApproach)

    h = max(h, south)
    if (southDockApproach > 0.01) h = lerp(h, -10.8, southDockApproach)
  }

  // =========================================================================
  // 3. EAST: Terraced Highlands & Horn-Roof Island (梯田牛角岛) around (1660, 0)
  // =========================================================================
  const dEast = hypot(x - 1680, z)
  if (dEast < 820) {
    const ang = atan2(z, x - 1680)
    const lobe = 1 + 0.14 * cos(ang * 3 - 0.5) + 0.08 * sin(ang * 5)
    const rNorm = hypot((x - 1680) / 554, z / 659) / lobe
    let east = -12.5 + 86 * (1 - smoothstep(rNorm, 0.25, 1.03))
    // High eastern jungle waterfall bluff at (1965, -125)
    east += 58 * ebump(x - 1965, z + 125, 135, 165)
    // Southern scenic ridge for Minangkabau & Toraja horn-roof village at (1760, 195)
    east += 32 * ebump(x - 1760, z - 195, 145, 125)
    east += 8 * sin(x * 0.02 + z * 0.018) * smoothstep(east, 6, 30)

    // Sculpted Tegallalang / Banaue Stepped Mirror Rice Terraces in central valley (x in [1410, 1860], z in [-220, 195])
    const tDist = hypot((x - 1630) / 235, (z + 15) / 215)
    if (tDist < 1.25) {
      const tMask = 1 - smoothstep(tDist, 0.72, 1.15)
      // Organic curved contour steps climbing gently eastward from river mouth (x=1400) up to x=1860
      const u = clamp((x - 1390 + 38 * sin(z * 0.014) + 22 * cos(z * 0.028)) / 42, 0, 11)
      const stepIdx = floor(u)
      const frac = u - stepIdx
      const terraceH = 5.5 + 5.2 * (stepIdx + smoothstep(frac, 0.76, 0.98))
      // Shallow central irrigation stream dipping gently along z = -25 + 32*sin(...)
      const streamZ = -25 + 34 * sin((x - 1400) * 0.012)
      const streamDip = 3.2 * (1 - smoothstep(abs(z - streamZ), 14, 34))
      east = lerp(east, terraceH - streamDip, tMask)
    }

    // Flat scenic plateau for Horn-Roof Village (牛角屋与船形村) at (1760, 195), y = 46
    const villagePad = max(1675 - x, x - 1845, 132 - z, z - 258)
    east = lerp(east, 46, 1 - smoothstep(villagePad, 0, 105))
    east = lerp(east, 46, 1 - smoothstep(villagePad, 0, 32))

    // East River-Mouth Junk Dock & Dense Riverside Trading Settlement at x in [1255, 1412], z in [-128, 92]
    const eastTown = max(1285 - x, x - 1408, -222 - z, z - 178)
    east = lerp(east, min(east, 5.2), 1 - smoothstep(eastTown, 0, 104))
    east = lerp(east, 5.2, 1 - smoothstep(eastTown, 0, 22))
    const eastDock = max(1248 - x, x - 1306, -65 - z, z - 16)
    east = lerp(east, 3.4, 1 - smoothstep(eastDock, 0, 14))
    const eastDockApproach = (1 - smoothstep(x, 1225, 1252)) * (1 - smoothstep(abs(z + 25), 62, 98))
    east = lerp(east, -10.8, eastDockApproach)

    h = max(h, east)
    if (eastDockApproach > 0.01) h = lerp(h, -10.8, eastDockApproach)
  }

  // =========================================================================
  // 4. WEST: Sacred Temple & Pagoda Island (圣庙佛塔岛) around (-1680, 0)
  //    Kek Lok Si Seven-Tier Pagoda + Tanah Lot Sea Temple + Giant Candi Bentar Split Gate
  // =========================================================================
  const dWest = hypot(x + 1720, z)
  if (dWest < 845) {
    const ang = atan2(z, x + 1720)
    const lobe = 1 + 0.14 * sin(ang * 4 + 0.3) + 0.09 * cos(ang * 3)
    const rNorm = hypot((x + 1720) / 515, z / 660) / lobe
    let west = -12.5 + 94 * (1 - smoothstep(rNorm, 0.24, 1.03))
    // Air Itam sacred mountain peak behind the Kek Lok Si Pagoda at (-1860, -90)
    west += 54 * ebump(x + 1860, z + 90, 145, 175)
    west += 7 * cos(x * 0.022 - z * 0.02) * smoothstep(west, 6, 30)

    const shrineSlope = max(-1820 - x, x + 1380, -150 - z, z - 85)
    west = lerp(west, min(west, 24 + 44 * smoothstep(-x, 1485, 1735)), 1 - smoothstep(shrineSlope, 0, 100))
    // Stepped Temple Sanctuary Terraces for Kek Lok Si (极乐寺万佛宝塔) at (-1760, -75)
    const pagTop = max(-1818 - x, x + 1705, -132 - z, z + 18)
    west = lerp(west, 66, 1 - smoothstep(pagTop, 0, 32))
    const pagMid = max(-1695 - x, x + 1595, -125 - z, z + 20)
    west = lerp(west, 42, 1 - smoothstep(pagMid, 0, 28))

    const stairSlope = clamp(42 + (-x - 1680) * (24 / 59), 42, 66)
    west = lerp(west, stairSlope, (1 - smoothstep(abs(z + 75), 15, 52)) * (1 - smoothstep(abs(x + 1710), 35, 57)))

    // Sacred Promontory Shelf for Giant Candi Bentar Split Gate (巨型善恶门) at (-1440, 20), y = 24
    const gatePad = max(-1492 - x, x + 1388, -36 - z, z - 76)
    west = lerp(west, 24, 1 - smoothstep(gatePad, 0, 28))

    // Offshore Volcanic Rock Islet for Tanah Lot Sea Temple (巴厘海神庙) at (-1225, 225)
    const tanahD = hypot((x + 1225) / 55, (z - 225) / 49)
    west = lerp(west, -10, 1 - smoothstep(tanahD, 1.58, 2.35))
    if (tanahD < 1.8) {
      const rock = 28 * (1 - smoothstep(tanahD, 0.45, 1.15)) - 12.5
      west = max(west, rock)
      // Flat shrine crown on rock top at y = 14
      west = lerp(west, 14, 1 - smoothstep(tanahD, 0.42, 0.72))
      // Shallow tidal reef surrounding the sea temple rock
      west = max(west, -12.5 + 10.6 * (1 - smoothstep(tanahD, 0.9, 1.65)))
    }

    // Western Temple Stone Dock & Pilgrim Harbor Town (x in [-1412, -1285], z in [-248, -95])
    const westTown = max(-1408 - x, x + 1286, -357 - z, z + 98)
    west = lerp(west, min(west, 5.2), 1 - smoothstep(westTown, 0, 92))
    west = lerp(west, 5.2, 1 - smoothstep(westTown, 0, 22))
    const westDock = max(-1312 - x, x + 1252, -202 - z, z + 128)
    west = lerp(west, 3.4, 1 - smoothstep(westDock, 0, 14))
    const westDockApproach = smoothstep(x, -1254, -1228) * (1 - smoothstep(abs(z + 165), 62, 98))
    west = lerp(west, -10.8, westDockApproach)

    h = max(h, west)
    if (westDockApproach > 0.01) h = lerp(h, -10.8, westDockApproach)
  }

  return h
}

export function ch3SurfaceHeight(x: number, z: number) {
  const a = floor(x / 10) * 10
  const b = floor(z / 10) * 10
  const u = (x - a) / 10
  const v = (z - b) / 10
  const east = ch3Ground(a + 10, b)
  const south = ch3Ground(a, b + 10)
  return u + v <= 1
    ? ch3Ground(a, b) * (1 - u - v) + east * u + south * v
    : ch3Ground(a + 10, b + 10) * (u + v - 1) + east * (1 - v) + south * (1 - u)
}

export function ch3Clearance(x: number, z: number) {
  return max(ch3Ground(x, z), ch3SurfaceHeight(x, z))
}

// Reusable vertex colors (zero per-vertex allocations)
const cReefSand = new Color(0xf0dfb4)
const cCoralPink = new Color(0xe8a8a2)
const cBlackSand = new Color(0x3a3c42)
const cCoastalGrass = new Color(0x528d45)
const cJungleDeep = new Color(0x286238)
const cJungleLush = new Color(0x3b7a3d)
const cKarstRock = new Color(0x70787b)
const cKarstDark = new Color(0x4c5458)
const cTerraceWater = new Color(0x5eb29d)
const cTerracePaddy = new Color(0x6da838)
const cTerraceBund = new Color(0x4e7c2c)
const cVolcanoAsh = new Color(0x6d625a)
const cVolcanoRock = new Color(0x4a4547)
const cVolcanoSavanna = new Color(0x9a9c4e)
const cStoneQuay = new Color(0xc7bca4)
const cTempleStone = new Color(0x665e59)

export function ch3VertexColor(x: number, h: number, z: number, out: Color) {
  // Underwater coral sand vs volcanic seabed
  if (h < 0.3) {
    out.copy(cReefSand).lerp(cVolcanoRock, smoothstep(-h, 2.5, 9.5) * 0.55)
    return out
  }

  const sector = ch3District(x, z)

  if (sector === 1) {
    // North Emerald Karst: pale tropical beaches + sheer grey-slate limestone walls + lush emerald caps
    if (h < 3.8) return out.copy(cReefSand)
    const wall = smoothstep(h, 4, 24) * (1 - smoothstep(h, 44, 62))
    out.copy(cJungleDeep).lerp(cKarstRock, wall * 0.78)
    if (h > 55) out.lerp(cJungleLush, smoothstep(h, 55, 70))
    return out
  }

  if (sector === 2) {
    // South Tricolor Volcano Island: Padar tricolor beaches + golden savanna ridges + Bromo ash sea + basalt cliffs
    const dPink = hypot(x - 325, z - 1495)
    const dBlack = hypot(x - 285, z - 1625)
    if (h < 4.5) {
      if (dPink < 115) return out.copy(cCoralPink)
      if (dBlack < 115) return out.copy(cBlackSand)
      return out.copy(cReefSand)
    }
    const dBromo = hypot(x + 245, z - 1525)
    if (dBromo < 185) {
      out.copy(cVolcanoAsh).lerp(cVolcanoRock, smoothstep(h, 42, 78))
      return out
    }
    out.copy(cVolcanoSavanna).lerp(cJungleLush, smoothstep(h, 8, 34) * 0.45)
    out.lerp(cVolcanoRock, smoothstep(h, 66, 102))
    return out
  }

  if (sector === 3) {
    // East Terraced Highlands: Tegallalang mirror rice paddy steps + deep emerald rainforest
    if (h < 3.6) return out.copy(cReefSand)
    const tDist = hypot((x - 1630) / 235, (z + 15) / 215)
    if (tDist < 1.02 && h > 4.2 && h < 66) {
      const u = clamp((x - 1390 + 38 * sin(z * 0.014) + 22 * cos(z * 0.028)) / 42, 0, 11)
      const frac = u - floor(u)
      if (frac > 0.74) return out.copy(cTerraceBund)
      const wet = sin(floor(u) * 1.9 + z * 0.02) > -0.15 ? 0.58 : 0.18
      return out.copy(cTerracePaddy).lerp(cTerraceWater, wet)
    }
    out.copy(cCoastalGrass).lerp(cJungleDeep, smoothstep(h, 12, 68))
    if (h > 92) out.lerp(cKarstDark, smoothstep(h, 92, 130) * 0.65)
    return out
  }

  if (sector === 4) {
    // West Sacred Temple Island: dark Balinese volcanic stone cliffs + lush sacred hillside
    const dTanah = hypot(x + 1225, z - 225)
    if (dTanah < 82) {
      return out.copy(cTempleStone).lerp(cVolcanoRock, smoothstep(h, 2, 13))
    }
    if (h < 3.6) return out.copy(cReefSand)
    const inTerrace =
      (x > -1820 && x < -1590 && z > -135 && z < 24 && h > 38) ||
      (x > -1495 && x < -1385 && z > -40 && z < 80 && h > 20)
    if (inTerrace) {
      const edge = min(hypot((x + 1760) / 65, (z + 75) / 66), hypot((x + 1645) / 62, (z + 75) / 60),
        hypot((x + 1440) / 38, (z - 20) / 64))
      return out.copy(cStoneQuay).lerp(cCoastalGrass, smoothstep(edge, 0.68, 1.08))
    }
    out.copy(cCoastalGrass).lerp(cJungleDeep, smoothstep(h, 14, 72))
    return out
  }

  // Center: Nanyang Port Main Island — organic coastal urban stone ground following shoreline curves
  const urbanCurve = hypot((x + 128) / 145, z / 238) + 0.08 * sin(z * 0.025 + x * 0.018)
  if (x > -245 && x < -32 && urbanCurve < 1.02 && h < 15.5) return out.copy(cStoneQuay)
  if (x > -268 && x < -152 && abs(z) < 78 && h > 17 && h < 23) return out.copy(cStoneQuay)
  if (h < 3.6) return out.copy(cReefSand)
  out.copy(cCoastalGrass).lerp(cJungleDeep, smoothstep(h, 16, 66))
  return out
}
