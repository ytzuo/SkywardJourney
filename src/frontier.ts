import { Color, MathUtils } from 'three'

export const radius = 1810
export const extent = radius + 130
export const departures = [
  { name: '晨曦山谷', x: 0, z: 310, y: 84, yaw: 0 },
  { name: '霜冠雪山', x: 0, z: -758, y: 165, yaw: 0 },
  { name: '琉璃群岛', x: 0, z: 755, y: 95, yaw: Math.PI },
  { name: '丹霞峡谷', x: 780, z: 0, y: 115, yaw: -Math.PI / 2 },
  { name: '杉海森林', x: -782, z: 0, y: 143, yaw: Math.PI / 2 },
]
export const islands = [
  [-102, 872, 66, 31],
  [78, 910, 62, 26],
  [5, 1045, 65, 43],
  [-204, 1038, 80, 33],
  [197, 1002, 70, 29],
  [277, 871, 56, 20],
  [-312, 900, 70, 29],
  [137, 1137, 45, 23],
  [-99, 1145, 52, 18],
  [384, 1210, 110, 40],
  [-389, 1196, 121, 46],
  [217, 1350, 113, 45],
  [-174, 1335, 91, 32],
  [-62, 1450, 54, 14],
  [130, 1510, 87, 20],
  [-298, 1580, 126, 58],
  [0, 1710, 101, 34],
  [273, 1690, 118, 49],
  [-472, 1480, 82, 36],
  [490, 1540, 128, 60],
  [-520, 1010, 93, 45],
  [490, 920, 88, 42],
]
export function district(x: number, z: number) {
  if (Math.max(Math.abs(x), Math.abs(z)) < 740) return 0
  return Math.abs(z) > Math.abs(x) ? (z < 0 ? 1 : 2) : x > 0 ? 3 : 4
}
export const gorge = (x: number) =>
  38 * Math.sin((x - 755) * 0.026) + 98 * MathUtils.smoothstep(x, 1030, 1380) * Math.sin((x - 1090) * 0.012)
const { abs, sin, cos, exp, max, hypot } = Math
const { smoothstep, lerp } = MathUtils
export function outerHeight(x: number, z: number, base: number) {
  const sector = district(x, z)
  if (!sector) return base
  const along = max(abs(x), abs(z)),
    side = Math.min(abs(x), abs(z))
  const weight = smoothstep(along, 740, 835) * (1 - smoothstep(side, 545, 740))
  if (!weight) return base
  let h = 0
  if (sector === 1) {
    h = 38 + 12 * sin(x * 0.024 + z * 0.042)
    for (const [cx, cz, size] of peaks)
      h = max(h, size - 0.83 * hypot(x - cx, z - cz) + 8 * sin(x * 0.082 + z * 0.041) * cos(z * 0.066))
    // A low saddle opens into a glacial lake beyond the first ridge.
    h = lerp(h, -8, 1 - smoothstep(hypot(x / 115, (z + 1380) / 149), 0.59, 1.12))
  } else if (sector === 2) {
    h = -6
    for (const [cx, cz, r, y] of islands)
      if (abs(cx - x) < r * 2 && abs(cz - z) < r * 2)
        h = max(h, (y + 6) * exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r * 0.48)) - 6)
  } else if (sector === 3) {
    const d = abs(z - gorge(x)) + 4 * cos(x * 0.12 + z * 0.054)
    h =
      -5 +
      17 * smoothstep(d, 12, 38) +
      (101 + 16 * cos(x * 0.053) + 9 * sin(z * 0.098)) * smoothstep(d, 42, 77) +
      33 * smoothstep(d, 93, 114)
  } else {
    h = 48 + 17 * cos(x * 0.036) * sin(z * 0.033) + 13 * sin(x * 0.018 + z * 0.032)
    h -= 91 * exp(-((x + 1370) ** 2 / 16500 + (z - 18) ** 2 / 41500))
    h -= 80 * exp(-((x + 1630) ** 2 / 3900 + (z + 183) ** 2 / 8500))
    h -= 68 * exp(-((x + 974) ** 2 / 4700 + (z - 24) ** 2 / 12800))
  }
  return lerp(base, Math.min(201, h), weight)
}
const peaks = [
  [-136, -960, 193],
  [94, -917, 166],
  [0, -1120, 195],
  [252, -1060, 185],
  [-318, -1040, 182],
  [-475, -1275, 188],
  [440, -1260, 201],
  [235, -1430, 182],
  [-226, -1390, 174],
  [64, -1660, 195],
  [-137, -1700, 177],
  [365, -1650, 182],
  [-438, -1570, 191],
]
const scratchA = new Color(),
  scratchB = new Color(),
  scratchC = new Color()
export function blendOuterColor(x: number, z: number, h: number, out: Color) {
  const along = max(abs(x), abs(z)),
    side = Math.min(abs(x), abs(z))
  const weight = smoothstep(along, 745, 865) * (1 - smoothstep(side, 540, 710))
  if (weight <= 0) return out
  switch (district(x, z)) {
    case 1:
      scratchA.setHex(0x78998e).lerp(scratchB.setHex(0x7187a4), smoothstep(h, 52, 78))
      break
    case 2:
      scratchA
        .setHex(0xffdd99)
        .lerp(scratchB.setHex(0x89bd59), smoothstep(h, 2, 7.5))
        .lerp(scratchC.setHex(0x409575), smoothstep(h, 11, 23))
      break
    case 3:
      scratchA
        .setHex(0xf4b77c)
        .lerp(scratchB.setHex(0xda804e), smoothstep(h, 1, 8))
        .lerp(scratchC.setHex(0xc75934), smoothstep(h, 116, 144))
      break
    case 4:
      scratchA
        .setHex(0xbeac79)
        .lerp(scratchB.setHex(0x589447), smoothstep(h, 0.5, 5.5))
        .lerp(scratchC.setHex(0x367456), smoothstep(h, 50, 74))
      break
    default:
      return out
  }
  return out.lerp(scratchA, weight)
}
