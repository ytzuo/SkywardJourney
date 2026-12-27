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
  [-150, 868, 67, 31],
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
// Shallow lakeside benches shared by the terrain grid and the chalet doors.
export const chaletSites=[
  [-76,-1296,2.73,13],
  [-46,-1282,2.92,13],
  [68,-1294,-2.77,13],
] as const
export function district(x: number, z: number) {
  if (Math.max(Math.abs(x), Math.abs(z)) < 740) return 0
  return Math.abs(z) > Math.abs(x) ? (z < 0 ? 1 : 2) : x > 0 ? 3 : 4
}
export const gorge = (x: number) =>
  38 * Math.sin((x - 755) * 0.026) + 98 * MathUtils.smoothstep(x, 1030, 1380) * Math.sin((x - 1090) * 0.012)
const { abs, sin, cos, exp, max, hypot } = Math
const { smoothstep, lerp } = MathUtils
// Each island has a local ridge axis, an offset shoulder and a lee-side
// indentation. Different windward slopes distinguish high rock from sand spits.
const ridges=islands.map(([x,z,r,h],i)=>({
  x,z,r,h,dx:cos(i*2.39+.38),dz:sin(i*2.39+.38),
  stretch:[1.21,1.44,1.06,1.37,1.18][i%5],phase:i*1.73,
}))
function reefHeight(x:number,z:number) {
  let bed=-8+.93*cos(x*.035+z*.017)+.66*sin(z*.042)
  for(const reef of ridges) {
    const {r,h,dx,dz,phase,stretch}=reef
    const a=(x-reef.x)/r,b=(z-reef.z)/r
    if(abs(a)>2 || abs(b)>2)continue
    const u=(a*dx+b*dz)/stretch
    const v=(b*dx-a*dz)*stretch+.28*(sin(u*3.5+phase)-sin(phase))
    const spine=hypot(u,v*(1+.23*cos(phase+u*3)))
    const shoulder=hypot((u+.51)*1.35,(v-.36)*1.82)+.16
    const point=hypot((u-.68)*1.55,(v+.27)*2.3)+.36
    const wave=sin(x*.109+z*.071)+.56*cos(z*.19-x*.036)+.46*sin(z*.033-x*.21)
    const edge=Math.min(spine,shoulder,point)+.064*wave*smoothstep(spine,.12,.94)
    const cove=1-smoothstep(hypot(u-.27,v-.81),.18,.55)
    const cliff=.58+.23*cos(phase+u*3)
    const summit=1-smoothstep(edge,.04,cliff+.29)
    const beach=1-smoothstep(edge,.49,1.15)
    const peak=h*(.77*summit+.23*beach)+8*(beach-1)
    bed=max(bed,peak-cove*(h*.53+6)+wave*1.65*smoothstep(summit,0,.55))
  }
  // Preserve deep water under the stilt markets, sea arch, dolphin feeding
  // grounds and the three outrigger circuits, with a soft shallows transition.
  const clearance=Math.min(
    hypot(x,z-853)-38,hypot(x+10,z-911)-33,hypot(x-11,z-1328)-35,
    hypot(x-36,z-1224)-55,hypot(x+98,z-1590)-58,hypot(x-28,z-1145)-43,
    max(abs(x-122)-23,abs(z-1016)-55), max(abs(x+162)-23,abs(z-1199)-55),
    max(abs(x-126)-23,abs(z-1628)-55))
  return lerp(Math.min(-6,bed),bed,smoothstep(clearance,0,30))
}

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
    h=reefHeight(x,z)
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
        .lerp(scratchC.setHex(0x397963), smoothstep(h, 11, 23))
        .lerp(scratchB.setHex(0x8f927f),smoothstep(h,22,49)*(.64+.29*sin(x*.088+z*.039)))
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
