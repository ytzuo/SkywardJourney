import { arcade,treePit } from './frontage'
import { lantern,mark } from './grounding'
import { straitBeacon } from './straitBeacon'
import { cargoCrane, freightWarehouse } from './chapter3_freight'
import { path as streetPath, type arcadeStreet } from './chapter3_streets'
import { pitchedRoof, villageHome, straitsHouse, straitsWindows } from './chapter3_houses'
import { glazedSlope, ribbon, type Point } from './chapter3_geometry'
import { portTerrace } from './chapter3_terrain'
import * as T from 'three'
import { group, box, oval, tube, rod, taperRod, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'
import { addPerson, addWaver, type Waver } from './people'
import { addSampan } from './chapter3_ships'
import { addPalmTree } from './trees'

const { sin, cos, PI } = Math

// Deterministic seeded PRNG for organic urban variation
function makeRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}

// ============================================================================
// Weathered Tropical Nanyang Patina Palettes (Sun-baked, muted, non-garish!)
// Inspired by aerial roofscapes of George Town, Malacca & Kampung Morten
// ============================================================================
const weatheredClayRoofs = [
  0x8a5440, // sun-baked weathered terracotta
  0x7c4b39, // aged burnt sienna clay
  0x94604a, // dusty faded brick tile
  0x6f4638, // rain-darkened umber terracotta
  0x845846, // mottled warm clay
  0x695044, // moss-aged dark clay brown
  0x785a4c, // dusty ochre-brown tile
  0x625a54, // weathered slate-grey tile
]

const weatheredTinRoofs = [
  0x6f6861, // faded zinc grey-beige
  0x7c6455, // sun-rusted tin brown
  0x626769, // aged galvanized slate
  0x745849, // weathered rust-ochre sheet
  0x5c605c, // damp mossy grey-green tin
  0x857566, // pale dusty corrugated metal
]

// Authentic heritage limewash facades (muted chalky pastels, never neon!)
const shophouseWalls = [
  0xdfd0ad, // aged Penang ochre cream
  0xe8e0ce, // weathered ivory limewash
  0x9eb8b2, // faded dusty celadon
  0xd9b8a8, // muted dusty rose plaster
  0xa4b4be, // faded colonial slate-blue
  0xc9d2be, // soft sage limewash
  0xd6c1a2, // sun-bleached sandstone buff
  0xe4d9c4, // warm chalky stucco
]

const eclecticWalls = [
  0xe2e4de, // weathered chalk-grey white
  0xcfdcd4, // soft faded mint limewash
  0xe6decb, // aged warm cream
  0xcdd7de, // pale faded Straits blue
  0xe2d2be, // dusty sand plaster
  0xd4dcd2, // pale celadon stucco
]

const shutterCols = [0x3d6356, 0x5c3e2c, 0x355066, 0x6e3a2e, 0x4b6a5e, 0x664935]

// ============================================================================
// 1. Reusable Hokkien Swallowtail Roof & Ornate Jiannian (剪粘) Crest Builder
//    Faithful to Penang Leong San Tong Khoo Kongsi real-world roof silhouette!
// ============================================================================
function addJiannianCluster(parent: T.Object3D, x: number, y: number, z: number, scale = 1) {
  const c = group(parent, x, y, z)
  c.scale.setScalar(scale)
  box(c, 0x2a615f, 0, 0.55, 0, 1.35, 1.1, 2.4)
  box(c, 0x32567c, 0, 1.45, 0, 1.15, 0.9, 1.9)
  oval(c, 0xd8b254, 0, 2.55, 0, 0.65, 1.15, 1.55, 8)
  oval(c, 0x347c72, 0, 2.75, 0.85, 0.45, 0.85, 0.72, 6)
  oval(c, 0x347c72, 0, 2.75, -0.85, 0.45, 0.85, 0.72, 6)
  oval(c, 0xa84232, 0, 3.25, 0, 0.48, 0.78, 0.88, 6)
  for (let i = 0; i < 9; i++) {
    const a = tau * i / 9
    const tip = [cos(a) * 1.1, 4.15 + 0.35 * cos(a * 3), sin(a) * 1.65]
    taperRod(c, 0x35675e, 0.2, 0.09, [0, 2.35, 0], tip, 4)
    oval(c, [0xc7d9c8, 0xb45939, 0xd7ad55][i % 3], tip[0], tip[1], tip[2], 0.36, 0.47, 0.36, 5)
  }
  for (const sz of [-0.65, 0, 0.65]) {
    taperRod(c, 0xdcb85a, 0.16, 0.05, [0, 3.1, sz * 0.7], [0, 4.15, sz * 1.3], 4)
  }
}

export function addSwallowtailRoof(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  spanX: number,
  ridgeLenZ: number,
  riseH: number,
  tileColor: number,
  ridgeColor: number,
  ornamentColor: number,
  ornateKhooKongsi = false,
) {
  const g = group(parent, x, y, z)
  const reach=spanX*.55, half=ridgeLenZ*.5+.85
  const lift=ornateKhooKongsi ? Math.min(1.35,spanX*.085) : .32
  for(const side of [-1,1]) {
    const slope=(u:number,v:number):Point=>[
      side*reach*v, riseH*(1-v)+lift*(2*u-1)**6*v*v, (2*u-1)*half,
    ]
    glazedSlope(g,tileColor,reach,2*half,slope)
    for(const u of [0,1]) {
      const edge=Array.from({length:13},(_,i)=>slope(u,i/12))
      ribbon(g,tileColor,edge,edge.map(([x,y,z])=>[x,y-.76,z]))
      for(let i=1;i<edge.length;i++)taperRod(g,0x468779,.17,.17,edge[i-1],edge[i],10)
    }
  }
  const gable = new T.Shape()
  gable.moveTo(-spanX * 0.48, 0)
  gable.lineTo(spanX * 0.48, 0)
  gable.lineTo(0, riseH)
  gable.closePath()
  extrude(g, 0xe8d9be, gable, ridgeLenZ - 0.5, 0, 0, 0, 0)

  const segs = 14
  const pts: [number, number][] = []
  for (let i = 0; i <= segs; i++) {
    const u = (i / segs) * 2 - 1
    const zz = u * (ridgeLenZ * 0.5 + (ornateKhooKongsi ? 3.2 : 2.2))
    const curve = Math.pow(Math.abs(u), 2.4) * (riseH * 0.65 + (ornateKhooKongsi ? 2.4 : 1.35))
    pts.push([zz, riseH + 0.34 + curve])
  }
  // Fill the upturned ridge down to the roof and roll the eaves upward at each hip.
  const ridge: Point[] = pts.map(([z, y]) => [0, y, z])
  ribbon(g, 0x365853, ridge, pts.map(([z]) => [0, riseH, T.MathUtils.clamp(z, -ridgeLenZ / 2, ridgeLenZ / 2)]))
  for (let i = 0; i < segs; i++) {
    const [z0, y0] = pts[i]
    const [z1, y1] = pts[i + 1]
    const r0 = i === 0 || i === segs - 1 ? 0.22 : 0.46
    taperRod(g, ridgeColor, r0, 0.38, [0, y0, z0], [0, y1, z1], 6)
    if (i > 1 && i < segs - 2) {
      box(g, i % 2 === 0 ? ornamentColor : 0x327870, 0, (y0 + y1) * 0.5 + 0.46, (z0 + z1) * 0.5, 0.42, 0.56, 0.95)
    }
  }
  for (const sz of [-1, 1]) {
    const endZ = sz * (ridgeLenZ * 0.5 + (ornateKhooKongsi ? 3.2 : 2.2))
    const endY = riseH + 0.34 + (riseH * 0.65 + (ornateKhooKongsi ? 2.4 : 1.35))
    taperRod(g, ornamentColor, 0.28, 0.08, [0, endY, endZ], [0.65, endY + 1.25, endZ + sz * 1.45], 5)
    taperRod(g, ornamentColor, 0.28, 0.08, [0, endY, endZ], [-0.65, endY + 1.25, endZ + sz * 1.45], 5)
    if (ornateKhooKongsi) {
      taperRod(g, 0x2f7c6c, 0.45, 0.24, [0, endY - 1.6, endZ - sz * 3.8], [0, endY + 0.6, endZ - sz * 0.8], 6)
      for (let j = 0; j < 6; j++) {
        const y = endY + 0.52 - j * 0.39 + 0.25 * sin(j * 1.6)
        const z = endZ - sz * (0.6 + j * 0.64)
        oval(g, 0x407f75, 0, y, z, 0.5, 0.46, 0.63, 5)
        taperRod(g, 0xcc9951, 0.22, 0.02, [0, y, z], [0, y + 0.96, z - sz * 0.4], 4)
      }
      oval(g, 0xd8b254, 0, endY + 0.8, endZ - sz * 0.5, 0.58, 0.62, 0.72, 6)
    }
  }

  if (ornateKhooKongsi) {
    const clusterZs = [-ridgeLenZ * 0.34, -ridgeLenZ * 0.14, ridgeLenZ * 0.14, ridgeLenZ * 0.34]
    for (const cz of clusterZs) {
      const u = cz / (ridgeLenZ * 0.5 + 3.2)
      const cy = riseH + 0.34 + Math.pow(Math.abs(u), 2.4) * (riseH * 0.65 + 2.4)
      addJiannianCluster(g, 0, cy, cz, ridgeLenZ > 38 ? 1.15 : 0.88)
    }
    oval(g, 0xdcb85a, 0, riseH + 1.65, 0, 0.82, 1.05, 0.82, 8)
  } else {
    oval(g, 0xdcb85a, 0, riseH + 1.35, 0, 0.65, 0.78, 0.65, 8)
  }
  return g
}

// ============================================================================
// 2. Penang Leong San Tong Khoo Kongsi Style Hokkien Clan Temple (龙山堂邱公司风格)
//    Weathered deep turquoise-slate glazed roof, white granite pillars & Dragon Ramp
// ============================================================================
function buildKhooKongsi(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  wavers: Waver[],
  dynamicRoot: T.Object3D,
) {
  const k = group(parent, x, y, z)
  const graniteWhite = 0xe6e0d4
  const stone = 0xcfc4b0
  const stoneDark = 0x978d7c
  const brickRed = 0x8e4234
  const plaster = 0xeee5d4
  const kongsiTurq = 0x2b5f5e // Aged heritage turquoise-jade glazed tiles (never neon!)
  const clayTile = 0x86503c // Weathered terracotta clay tiles on courtyard wing houses
  const crimson = 0x8a2c24
  const gold = 0xd6ae4e
  const goldDeep = 0xb88b34
  const woodDark = 0x452518

  finish(box(k, stone, 0, -1.2, 0, 96, 3.6, 122), 'stone')
  finish(box(k, stoneDark, 0, 0.72, 0, 98, 0.55, 124), 'stone')
  for (const sz of [-1, 1]) finish(box(k, stone, 0, 1.55, sz * 60.2, 95, 1.35, 1.2), 'stone')
  finish(box(k, stone, -47.4, 1.55, 0, 1.2, 1.35, 120), 'stone')
  for (const sz of [-1, 1]) finish(box(k, stone, 47.4, 1.55, sz * 39, 1.2, 1.35, 42), 'stone')

  for (let s = 0; s < 10; s++) {
    finish(box(k, stone, 49.8 + s * 2.2, -s * 1.65, 0, 2.6, 2.4, 24), 'stone')
  }

  // Ceremonial Hokkien Stone & Glazed-Tile Paifang Archway at east entrance
  const gateX = 44.5
  for (const gz of [-12.0, -4.8, 4.8, 12.0]) {
    finish(box(k, stoneDark, gateX, 1.6, gz, 1.9, 2.0, 1.9), 'stone')
    finish(box(k, graniteWhite, gateX, 7.6, gz, 1.1, 10.6, 1.1), 'stone')
  }
  finish(box(k, crimson, gateX, 10.8, 0, 1.35, 1.7, 25.5), 'wood')
  finish(box(k, gold, gateX + 0.75, 11.0, 0, 0.25, 1.55, 6.2), 'wood')
  addSwallowtailRoof(k, gateX, 12.8, 0, 5.8, 12.2, 3.0, kongsiTurq, gold, 0xa84634, true)
  for (const sz of [-1, 1]) {
    addSwallowtailRoof(k, gateX, 11.0, sz * 8.8, 4.4, 7.4, 2.2, kongsiTurq, gold, 0xa84634)
  }

  // Gilded paired brackets and silk lanterns under the three entrance bays.
  for (const z of [-12,-4.8,4.8,12]) {
    for (const y of [2.64,3.15,9.34,9.82]) {
      const w = y===3.15 || y===9.34 ? 1.26 : 1.55
      box(k,y<4 ? graniteWhite : goldDeep,gateX,y,z,w,0.25,w)
    }
    for (const side of [-1,1]) {
      box(k,kongsiTurq,gateX,9.53,z+side*1.04,0.78,0.34,1.9).rotation.x=-side*0.54
      box(k,gold,gateX+0.44,9.6,z+side*1.07,0.15,0.12,1.84).rotation.x=-side*0.54
    }
  }
  for (const z of [-8.4,-3.2,3.2,8.4]) {
    const x=gateX+0.23
    rod(k,woodDark,0.045,[x,10,z],[x,8.6,z])
    oval(k,0xb92e22,x,8.34,z,0.62,0.81,0.62,10)
    for (const y of [7.59,9.09]) tube(k,gold,x,y,z,0.32,0.32,0.16,8)
    tube(k,crimson,x,7.23,z,0.06,0.14,0.66,6)
  }

  // Opposite Opera Stage Pavilion
  const stage = group(k, 31, 1.0, 32)
  finish(box(stage, stoneDark, 0, 1.2, 0, 15, 2.4, 18), 'stone')
  finish(box(stage, brickRed, 0, 4.8, 7.6, 13.5, 5.4, 1.2), 'plaster')
  finish(box(stage, gold, 0, 5.4, 6.8, 8.2, 3.4, 0.3), 'wood')
  for (const sx of [-6.2, 6.2]) {
    for (const sz of [-7.6, 0, 7.6]) tube(stage, crimson, sx, 5.4, sz, 0.44, 0.5, 6.4, 8)
  }
  finish(box(stage, 0xffd268, 0, 4.8, 0, 4.8, 2.6, 0.2), 'lit')
  addSwallowtailRoof(stage, 0, 8.5, 0, 16.5, 19.2, 4.4, kongsiTurq, gold, 0xa84634, true)

  // Flanking 19th-Century Clan Terrace Rowhouses enclosing courtyard
  for (const sz of [-1, 1]) {
    const wingZ = sz * 42.5
    finish(box(k, plaster, -8, 4.8, wingZ, 58, 7.8, 13.0), 'plaster')
    finish(box(k, brickRed, -8, 2.3, wingZ, 58.4, 2.4, 13.4), 'stone')
    for (let wx = -32; wx <= 16; wx += 8) {
      finish(box(k, graniteWhite, wx + 4, 4.6, wingZ - sz * 7.2, 0.72, 7.6, 0.72), 'stone')
      finish(box(k, 0x3b6658, wx, 6.2, wingZ - sz * 6.58, 2.8, 2.4, 0.2), 'wood')
      finish(box(k, 0xffd268, wx, 3.2, wingZ - sz * 6.58, 2.4, 2.4, 0.16), 'lit')
    }
    const wr = addSwallowtailRoof(k, -8, 8.8, wingZ, 14.8, 58, 3.8, clayTile, 0x9e563a, gold)
    wr.rotation.y = PI / 2
  }

  // Flanking bronze incense urns & stone guardian plinths at gate entry stair
  for (const sz of [-7.5, 7.5]) {
    finish(box(k, stoneDark, 48.2, 1.35, sz, 2.2, 1.4, 2.2), 'stone')
    oval(k, stone, 48.2, 2.8, sz, 0.78, 0.95, 0.78, 7)
    oval(k, goldDeep, 48.2, 3.6, sz, 0.55, 0.52, 0.55, 6)
  }
  tube(k, 0x4b5c58, 12, 2.4, 0, 2.0, 1.4, 3.2, 10)
  oval(k, 0xc99c44, 12, 4.2, 0, 1.55, 0.68, 1.55, 8)

  // Grand Khoo Kongsi Main Ancestral Hall
  finish(box(k, graniteWhite, -19, 2.4, 0, 36, 4.0, 56), 'stone')
  for (const sz of [-1, 1]) {
    for (let st = 0; st < 5; st++) {
      finish(box(k, graniteWhite, 0.2 + st * 1.1, 4.1 - st * 0.72, sz * 15.5, 1.3, 0.8, 7.2), 'stone')
    }
    oval(k, 0x467a38, 4.5, 2.4, sz * 9.2, 2.1, 1.65, 2.1, 7)
    oval(k, 0x52883e, 3.6, 2.3, sz * 21.8, 2.2, 1.75, 2.2, 7)
  }
  const ramp = finish(box(k, graniteWhite, 2.4, 2.18, 0, 6.2, 0.75, 11.2), 'stone')
  ramp.rotation.z = -0.52
  for (const side of [-1, 1]) {
    for (const offset of [5.4, 12, 19]) {
      const z = side * offset
      rod(k, 0xeee9df, 0.11, [-1, 6.1, z], [5.3, 2.4, z])
      for (let j = 0; j < 9; j++) box(k, graniteWhite, -1 + 0.78 * j, 5.21 - j * 0.46, z, 0.11, 1.86, 0.11)
    }
    for (let z = 0.3; z <= 26; z += 0.55) {
      if (z > 12 && z < 19) continue
      box(k, 0xeeece6, -1, 5.2, side * z, 0.1, 1.85, 0.1)
      box(k, graniteWhite, -1, 5.75, side * z, 0.16, 0.28, 0.2)
    }
    for (const [z, length] of [[6, 12], [22.5, 7]]) box(k, graniteWhite, -1, 6.1, side * z, 0.2, 0.18, length)
  }
  for (const side of [-1, 1]) {
    oval(k, stoneDark, 0.22, 4.62, side * 0.45, 0.49, 0.38, 0.47, 6)
    rod(k, stoneDark, 0.12, [0.26, 4.7, side * 0.5], [0.72, 4.82, side * 1.47])
    for (const j of [5, 14]) {
      const x = j * 0.24
      rod(k, stoneDark, 0.14, [x, 4.54 - x * 0.57, 2 * sin(j * 0.43)], [x + 0.33, 4.4 - x * 0.57, side * 3])
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = -0.1 + i * 0.24
    oval(k, i % 2 ? stone : stoneDark, x, 4.55 - x * 0.57, 2 * sin(i * 0.43), 0.38, 0.23, 0.65, 5)
  }


  finish(box(k, woodDark, -22.5, 9.6, 0, 24, 10.6, 46), 'wood')
  finish(box(k, brickRed, -22.5, 6.0, 0, 24.4, 3.4, 46.4), 'stone')
  finish(box(k, 0x472721, -2.2, 12.45, 0, 0.7, 2.0, 8.6), 'wood')
  for (const h of [11.5, 13.4]) box(k, goldDeep, -1.82, h, 0, 0.18, 0.14, 8.7)
  // Gold lettering on the plaque, written as strokes in the facade plane.
  const inscription = [
    [[-4, 2, 4, 2], [0, 4, -1, 0], [-1, 0, -4, -4], [0, 1, 0, -4], [0, -4, 4, -4], [4, -4, 4, -2], [3, 1, -2, -3], [2, 4, 3, 3]],
    [[0, 4, 0, -3], [-4, 2, -4, -3], [-4, -3, 4, -3], [4, 2, 4, -3]],
    [[0, 4, 0, 2], [-3, 4, -2, 3], [3, 4, 2, 3], [-4, 1, -4, 2], [-4, 2, 4, 2], [4, 2, 4, 1], [-2, 1, 2, 1],
      [-2, 1, -2, -1], [2, 1, 2, -1], [-2, -1, 2, -1], [0, -1, 0, -4], [-3, -2.5, 3, -2.5], [-4, -4, 4, -4]],
  ]
  inscription.forEach((glyph, i) => {
    for (const [a, b, c, d] of glyph) {
      const z = (1 - i) * 2.35
      rod(k, gold, 0.075, [-1.79, 12.43 + b * 0.17, z - a * 0.19], [-1.79, 12.43 + d * 0.17, z - c * 0.19])
    }
  })
  for (const dz of [-11.5, 0, 11.5]) {
    for (let j = -2; j <= 2; j++) box(k, woodDark, -9.96, 8.8, dz + j, 0.19, 6.2, 0.17)
    for (const cy of [6.3, 7, 10.6, 11.3]) box(k, woodDark, -9.92, cy, dz, 0.18, 0.16, 5.1)
    finish(box(k, goldDeep, -10.35, 9.2, dz, 0.45, 7.2, 6.4), 'wood')
    finish(box(k, 0xffd062, -10.12, 8.8, dz, 0.2, 6.0, 5.0), 'lit')
  }

  for (const cz of [-21, -7.8, 7.8, 21]) {
    finish(box(k, stoneDark, -2.6, 4.8, cz, 1.9, 1.1, 1.9), 'stone')
    finish(box(k, graniteWhite, -2.6, 10.4, cz, 1.25, 10.8, 1.25), 'stone')
    // Incised seal-style strokes, with a recessed plinth and lotus capital.
    for (let row = 0; row < 7; row++) {
      const cy = 7.05 + row * 0.91
      box(k, stoneDark, -1.96, cy, cz, 0.05, 0.73, 0.7)
      for (const offset of [-0.21, 0, 0.2]) {
        box(k, 0x433d35, -1.92, cy + offset, cz, 0.05, 0.065, offset ? 0.45 : 0.58)
      }
      box(k, 0x433d35, -1.91, cy, cz, 0.05, 0.63, 0.07).rotation.x = row % 2 ? 0 : 0.4
    }
    for (let j = 0; j < 3; j++) box(k, j === 1 ? goldDeep : stone, -2.6, 13.35 + j * 0.35, cz, 1.7 + j * 0.5, 0.36, 1.7 + j * 0.5)
  }

  finish(box(k, crimson, -5.2, 14.8, 0, 11.5, 1.4, 48.5), 'wood')
  finish(box(k, gold, -1.8, 14.1, 0, 1.6, 1.85, 48.0), 'wood')
  for (let dz = -22; dz <= 22; dz += 3.15) {
    for (const side of [-1, 1]) {
      box(k, goldDeep, -0.32, 13.5, dz + side * 0.68, 0.78, 0.39, 1.65).rotation.x = -side * 0.55
      box(k, kongsiTurq, 0.24, 14.92, dz + side * 0.71, 1.7, 0.35, 0.62)
    }
    box(k, gold, -1.1, 13.6, dz, 1.75, 1.35, 1.55)
    box(k, goldDeep, -0.6, 14.3, dz, 2.2, 0.72, 1.95)
    box(k, crimson, -1.6, 13.1, dz, 1.2, 0.55, 1.1)
  }
  for (const lz of [-14.5, -4.0, 4.0, 14.5]) {
    oval(k, 0xc83828, -5.8, 11.6, lz, 0.82, 1.08, 0.82, 8)
    finish(box(k, 0xffd46a, -5.8, 11.6, lz, 0.52, 0.56, 0.52), 'lit')
  }

  // The lower eaves are a hipped skirt around the clerestory. A second
  // full ridge here used to pierce the main roof with its ceramic flowers.
  const skirt=group(k,-21,15.6,0)
  for(const side of [-1,1]) {
    const outerX=side===1?24:-15
    const corner=(v:number)=>1.25*v*v
    glazedSlope(skirt,kongsiTurq,Math.abs(outerX)-8,54,(u,v)=>[
      T.MathUtils.lerp(side*8,outerX,v),4.8*(1-v)+corner(v)*(2*u-1)**6,(2*u-1)*(16+11*v)])
    glazedSlope(skirt,kongsiTurq,11,39,(u,v)=>[
      T.MathUtils.lerp(-8-7*v,8+16*v,u),4.8*(1-v)+corner(v)*(2*u-1)**6,side*(16+11*v)])
    for(const x of [-15,24]) {
      const hip=(v:number)=>[T.MathUtils.lerp(Math.sign(x)*8,x,v),4.98*(1-v)+corner(v)+.14,side*(16+11*v)]
      for(let i=0;i<12;i++)taperRod(skirt,0x407c70,.32,.32,hip(i/12),hip((i+1)/12),10)
    }
  }
  finish(box(k, crimson, -21, 21.5, 0, 16.5, 4.6, 32.3), 'wood')
  finish(box(k, gold, -12.6, 23.4, 0, 0.8, 0.9, 32.4), 'wood')
  for (const uz of [-11, -4, 4, 11]) finish(box(k, 0xffd670, -12.65, 21.6, uz, 0.2, 2.4, 3.6), 'lit')
  addSwallowtailRoof(k, -21.0, 23.8, 0, 22.5, 36.0, 6.8, kongsiTurq, gold, 0xa84634, true)

  addWaver(dynamicRoot, x + 16, y + 1.2, z - 8, { coat: 0xa83828, hat: 0xf4cf70, scale: 1.5, yaw: 1.3 }, wavers)
  addPerson(k, 22, 1.2, 10, { coat: 0x2e6470, hat: 0xeee0c4, scale: 1.45, yaw: 0.4 })
}

// ============================================================================
// 3. Mixed Overseas Chinese Shophouse & Peranakan Mansion Builders
//    All roofs use weathered terracotta / clay-brown / slate patina + internal airwells!
// ============================================================================

/** Type C: Grand Pinang Peranakan Courtyard Mansion (open airwell courtyard + weathered terracotta/slate roof) */
function addPeranakanMansion(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  yaw: number,
  wallHex: number,
  roofHex: number,
) {
  const m = group(parent, x, y, z)
  m.rotation.y = yaw
  const trim = 0xeee8da
  const shutter = 0x355c4e
  const woodDark = 0x3b2216
  const gold = 0xd6ae4e
  const ironBlue = 0x8ca6b2

  finish(box(m, 0x8f8574, 0, -0.8, 0, 34, 2.2, 34), 'stone')
  for (const sz of [-11, 11]) {
    finish(box(m, trim, 16.5, 1.2, sz, 0.8, 2.2, 10), 'stone')
    finish(box(m, 0x6f6658, 16.5, 0.45, sz, 0.95, 0.9, 10.2), 'stone')
  }
  for (const sz of [-5.5, 5.5]) {
    finish(box(m, trim, 16.5, 1.9, sz, 1.35, 3.6, 1.35), 'stone')
    oval(m, gold, 16.5, 3.9, sz, 0.5, 0.65, 0.5, 6)
  }

  const wings: [number, number, number, number][] = [
    [10.2, 0, 7.6, 28.0],
    [-10.2, 0, 8.6, 28.0],
    [0, -10.4, 14.0, 7.2],
    [0, 10.4, 14.0, 7.2],
  ]
  for (const [wx, wz, ww, wd] of wings) {
    finish(box(m, wallHex, wx, 5.4, wz, ww, 10.4, wd), 'plaster')
    finish(box(m, 0x6f6658, wx, 0.65, wz, ww + 0.25, 1.3, wd + 0.25), 'stone')
    finish(box(m, trim, wx, 10.8, wz, ww + 0.5, 0.75, wd + 0.5), 'stone')
    const attic = group(m, wx, 11.15, wz)
    if (ww > wd) attic.rotation.y = PI / 2
    pitchedRoof(attic, Math.min(ww, wd), Math.max(ww, wd), 2.5, wallHex, roofHex, 0.52, 0.36)
  }

  for (const cz of [-12.9, -4.25, 4.25, 12.9]) finish(tube(m, trim, 14.3, 5.4, cz, 0.48, 0.54, 10.4, 8), 'stone')
  // Classical Peranakan pediment with recessed tympanum, dentil cornice & gold relief medallion
  const ped = new T.Shape()
  ped.moveTo(-6.8, 0)
  ped.lineTo(6.8, 0)
  ped.lineTo(0, 3.2)
  ped.closePath()
  const pedMesh = extrude(m, trim, ped, 0.75, 0, 14.3, 11.0, 0)
  pedMesh.rotation.y = PI / 2
  const innerPed = new T.Shape()
  innerPed.moveTo(-5.5, 0.32)
  innerPed.lineTo(5.5, 0.32)
  innerPed.lineTo(0, 2.52)
  innerPed.closePath()
  const tymp = extrude(m, wallHex, innerPed, 0.25, 0, 14.95, 11.0, 0)
  tymp.rotation.y = PI / 2
  oval(m, gold, 15.18, 12.15, 0, 0.22, 0.65, 0.65, 8)
  for (let dz = -5.8; dz <= 5.8; dz += 1.45) {
    box(m, trim, 14.88, 10.88, dz, 0.42, 0.28, 0.55)
  }
  for (const s of [-1, 1]) {
    const facade = group(m, s > 0 ? 14 : -14.5, 0, 0)
    if (s < 0) facade.rotation.y = PI
    for (const z of [-8.5, 0, 8.5]) {
      if (s > 0 && !z) straitsWindows(group(facade, 0, 0, z), 8.3, 5.45, 5.15, shutter, 1, true)
      else straitsWindows(group(facade, 0, 0, z), 8.3, 0.52, 10.08, shutter, 1, true)
    }
    const flank = group(m, 0, 0, s * 14)
    flank.rotation.y = -s * PI / 2
    straitsWindows(flank, 13.7, 0.52, 10.08, shutter, 0, true)
  }
  finish(box(m, woodDark, 14.15, 2.84, 0, 0.4, 5.1, 3.8), 'wood')
  for (const side of [-1, 1]) {
    box(m, gold, 14.37, 2.84, side * 1.8, 0.12, 5.03, 0.15)
    box(m, gold, 14.43, 2.48, side * 0.19, 0.15, 0.38, 0.14)
  }

  // Open central airwell courtyard
  finish(box(m, 0xe4ddd0, 0, 0.4, 0, 12.6, 0.3, 13.4), 'stone')
  for (let i = 0; i < 4; i++) {
    const gallery = group(m)
    gallery.rotation.y = PI * i / 2
    finish(box(gallery, woodDark, 0, 5.4, 5.76, 11.8, 0.25, 2.35), 'wood')
    box(gallery, ironBlue, 0, 6.84, 4.65, 9.5, 0.16, 0.16)
    for (let j = -8; j <= 8; j++) {
      box(gallery, ironBlue, j * 0.58, 6.14, 4.65, 0.09, 1.34, 0.09)
      if (j % 4 === 0) {
        box(gallery, ironBlue, j * 0.58, 3, 4.65, 0.19, 4.9, 0.19)
        box(gallery, gold, j * 0.58, 5.05, 4.65, 0.48, 0.48, 0.48)
      }
    }
    box(gallery, 0xa37850, 0, 0.57, 3.8, 7.7, 0.04, 0.25)
  }
  for (let i = -4; i <= 4; i++) box(m, gold, -5.47, 2.95, i, 0.12, 4.8, 0.1)
  finish(box(m, woodDark, -5.85, 3.0, 0, 0.35, 5.2, 9.2), 'wood')
  finish(box(m, gold, -5.65, 4.4, 0, 0.16, 1.4, 5.2), 'wood')
  finish(box(m, 0xffd268, -5.68, 2.4, 0, 0.14, 3.2, 3.6), 'lit')
  for (const [lx, lz] of [
    [-3.2, -3.5],
    [-3.2, 3.5],
    [3.2, -3.5],
    [3.2, 3.5],
  ]) {
    rod(m, woodDark, 0.05, [lx, 5.8, lz], [lx, 6.7, Math.sign(lz) * 4.65])
    oval(m, 0xc83828, lx, 5.2, lz, 0.65, 0.85, 0.65, 7)
    finish(box(m, 0xffd46a, lx, 5.2, lz, 0.42, 0.45, 0.42), 'lit')
  }
}

/** Compact organic timber/plaster Kampung house for back-lanes & hillside fringes */
function addKampungHouse(parent: T.Object3D, x: number, y: number, z: number, yaw: number, idx: number) {
  const kh = group(parent, x, y, z)
  kh.rotation.y = yaw
  const w = 7.4 + (idx % 3) * 1.4
  const d = 6.2 + ((idx + 1) % 3) * 1.2
  const h = 3.8 + (idx % 3) * 0.9
  const wallCols = [0xc9b492, 0x9b7a58, 0xb8a88c, 0x869a90, 0xa88664, 0xd4c8b0]
  const roofCol = idx % 3 === 0 ? weatheredTinRoofs[idx % weatheredTinRoofs.length] : weatheredClayRoofs[idx % weatheredClayRoofs.length]
  // Raised stilt/stone foundation adapting cleanly to hillside slopes
  finish(box(kh, 0x6f5a46, 0, -1.2, 0, w + 0.6, 3.2, d + 0.6), 'stone')
  villageHome(group(kh, 0, 0.4, 0), w, d, h, 2 + (idx % 2) * 0.55,
    wallCols[idx % wallCols.length], roofCol, idx, 'kampung')
}

// ============================================================================
// 4. Organic Non-Grid Nanyang Port City (George Town / Malacca Curved Blocks!)
//    Irregular angled street pockets, staggered roof depths, courtyards & pocket trees
// ============================================================================
function buildPeranakanCity(
  parent: T.Object3D,
  height: (x: number, z: number) => number,
  wavers: Waver[],
  dynamicRoot: T.Object3D,
  treeCollector: [number, number, number][],
  shops: ReturnType<typeof arcadeStreet>,
) {
  const rand = makeRng(4281)
  const y = 3.2
  const q = group(parent, 0, y, 0)
  const stone = 0xa59b8a
  const stoneDark = 0x756c5e
  const tileWeathered = 0x844e3a
  const tileSlate = 0x4f605e
  const wood = 0x5c3922

  // Harborfront stone quay wall & trade piers
  finish(box(q, stone, -88, -2.5, -5, 110, 6.2, 412), 'stone')
  // Keep the quay walk continuous, with flush thresholds to both piers and warehouses.
  for (const [a,b] of [[-212,-106],[-78,-65],[-47,14],[82,84],[108,202]]) {
    finish(box(q, stoneDark, -34.2, -2.08, (a+b)/2, 3.6, 6.9, b-a), 'stone')
    finish(box(q, stone, -34.2, 1.47, (a+b)/2, 3.85, 0.24, b-a), 'stone')
  }
  for (const z of [-56,24]) {
    finish(box(q,wood,-32,0.4,z,4.5,0.22,12),'wood').rotation.z = -0.05
    for (const x of [-26,-14,1,14]) for (const side of [-1,1]) {
      const edge = z + side * (z===24 ? 8 : 7)
      tube(q,wood,x,0.73,edge,0.46,0.5,1.6,8)
      tube(q,0xc09a67,x,1.12,edge,0.54,0.54,0.34,8)
    }
  }
  finish(box(q, wood, -8, -0.4, 24, 54, 1.6, 18), 'wood')
  finish(box(q, wood, -6, -0.4, -56, 56, 1.6, 16), 'wood')
  for (let px = -30; px <= 18; px += 8) {
    for (const pz of [16, 32, -63, -49]) tube(q, 0x452b1a, px, -5.2, pz, 0.55, 0.65, 10.5, 6)
  }
  // Waterfront spice godowns (muted aged terracotta roofs) & cargo crane
  for (const [z, w, d, h] of [[-92, 18, 26, 6.3], [96, 16, 22, 5.8]]) {
    const store = group(q, -24, 0.59, z)
    finish(box(store,wood,-0.6,-0.67,0,23.5,1.32,d+3),'wood')
    for (const dx of [-8,0,9]) for (const dz of [-d/2,0,d/2]) {
      tube(store,0x4e372b,dx,-6,dz,0.68,0.78,11,8)
      if (dx===9) rod(store,wood,0.32,[dx,-4,dz],[dx-4,-1,dz])
    }
    finish(box(store, 0xe0d2b6, 0, h / 2, 0, w, h, d), 'plaster')
    for (const sign of [-1, 1]) {
      const end = group(store, 0, 0, sign * d / 2)
      box(end, wood, 0, h, 0, w, 0.3, 0.27)
      for (const x of [-w * 0.28, 0, w * 0.28]) {
        box(end, 0x30413d, x, 4.32, 0, 3.4, 1.64, 0.19)
        for (let j = -2; j <= 2; j++) box(end, wood, x + j * 0.61, 4.32, 0, 0.11, 1.72, 0.29)
      }
    }
    pitchedRoof(group(store, 0, h, 0), w, d, 3.4, 0xc9b48f, tileWeathered, 1, 0.92)
    for (const sign of [-1, 1]) {
      const face = group(store, sign * w / 2, 0, 0)
      if (sign < 0) face.rotation.y = PI
      for (const bay of [-1, 0, 1]) {
        const door = group(face, 0, 0, bay * d * 0.31)
        finish(box(door, wood, 0.15, 2.16, 0, 0.34, 4.32, 4.8), 'wood')
        for (const s of [-1, 1]) {
          box(door, 0x946a48, 0.37, 2.1, s * 1.15, 0.15, 0.21, 4.42).rotation.x = s * 1.05
          box(door, 0xf1e2c5, 0.1, h / 2, s * d * 0.15, 0.44, h, 0.38)
        }
        box(door, 0x36473e, 0.1, 4.99, 0, 0.24, 0.81, 4.8)
        for (let j = -3; j <= 3; j++) box(door, wood, 0.25, 5, j * 0.6, 0.14, 0.86, 0.11)
      }
    }
  }
  freightWarehouse(q)
  const wharf=group(dynamicRoot,0,y,0)
  const cranes=[cargoCrane(q,wharf,-2,24,0),cargoCrane(q,wharf,1,-56,2.6)]

  // Helper: place an ORGANIC ANGLED TERRACE BLOCK of contiguous shophouses along ANY street vector!
  // Mimics George Town / Malacca's irregular trapezoidal & angled coastal blocks!
  let bIdx = 0
  function addAngledBlock(
    startX: number,
    startZ: number,
    yaw: number, // block axis direction along local +Z
    count: number,
    eclecticBias: number,
    faceDir: 1 | -1,
    baseY?: number,
    withLanterns = false,
  ) {
    const blk = group(parent, startX, 0, startZ)
    blk.rotation.y = yaw
    let curZ = 0
    for (let i = 0; i < count; i++) {
      const lotD = 8.4 + rand() * 3.8 // varied narrow frontage widths (8.4..12.2m)
      const lotW = 13.5 + rand() * 6.5 // deep uneven shophouse lots (13.5..20m)
      const lotH = 7.6 + Math.floor(rand() * 3) * 2.4 + rand() * 0.8 // organic 2..3 story roofline waves
      const setback = faceDir*(8.24-lotW*.5)+(rand()-.5)*.12
      const wx = startX + Math.sin(yaw) * (curZ + lotD * 0.5)
      const wz = startZ + Math.cos(yaw) * (curZ + lotD * 0.5)
      const gy = baseY ?? Math.max(3.2, height(wx, wz))
      const useEclectic = rand() < eclecticBias
      finish(box(blk, 0x988977, setback, gy - 0.67, curZ + lotD * 0.5, lotW, 1.56, lotD - 0.1), 'stone')
      const lot = group(blk, setback, gy + 0.1, curZ + lotD * 0.5)
      if (faceDir < 0) lot.rotation.y = PI
      const palette = useEclectic ? eclecticWalls : shophouseWalls
      const paint = useEclectic ? (bIdx % 2 ? 0x584238 : 0x547768) : shutterCols[bIdx % shutterCols.length]
      straitsHouse(lot, lotW, lotD, lotH, bIdx, palette[bIdx % palette.length], paint,
        weatheredClayRoofs[bIdx % weatheredClayRoofs.length], useEclectic)
      arcade(lot,lotW/2,lotD,bIdx,useEclectic)
      if (withLanterns && i % 2 === 1) {
        // Warm silk lanterns strung out across the narrow angled lane
        const lx = setback + faceDir * (lotW * 0.5 + 4.8)
        const lz = curZ + lotD * 0.5
        rod(blk, wood, 0.055, [lx - 6, gy + 9.8, lz], [lx + 3, gy + 9.8, lz])
        for (let k = -1; k <= 1; k++) {
          rod(blk, wood, 0.035, [lx + k * 2.4, gy + 9.8, lz], [lx + k * 2.4, gy + 8.1, lz])
          const ly=gy+8.1+Math.abs(k)*.7
          lantern(blk,lx+k*2.4,ly,lz,gy)
          finish(tube(blk,k===0?0xe55126:0xffb245,lx+k*2.4,ly,lz,.48,.48,1.07,10),'lit')
          for(const s of [-1,1]) tube(blk,wood,lx+k*2.4,ly+s*.56,lz,.4,.4,.12,8)
        }
      }
      curZ += lotD + 0.14
      bIdx++
    }
  }

  // =========================================================================
  // ORGANIC IRREGULAR BLOCKS OF NANYANG PORT OLD TOWN (Zero rigid grid!)
  // =========================================================================
  // 1. Curved Harborfront Waterfront Blocks hugging the crescent bay (varying yaw!)
  addAngledBlock(-58, -198, -0.14, 7, 0.3, 1, 3.88, true) // North cove curve
  addAngledBlock(-50, -112, -0.05, 8, 0.35, 1, 3.88, true) // North trade quay
  addAngledBlock(-52, 18, 0.06, 7, 0.35, 1, 3.88, true) // South trade quay
  addAngledBlock(-62, 108, 0.18, 7, 0.45, 1, 3.88, true) // South jetty headland curve

  // 2. Inner Angled Alleyway Blocks (trapezoidal pockets, Armenian St / Jonker St feel!)
  addAngledBlock(-96, -186, -0.18, 6, 0.55, 1, 3.88, true)
  addAngledBlock(-88, -98, 0.08, 7, 0.5, 1, 3.88, true)
  addAngledBlock(-94, 22, -0.09, 6, 0.55, 1, 3.88, true)
  addAngledBlock(-102, 102, 0.22, 6, 0.65, 1, 3.88, false)

  // 3. Cross-oriented & Diagonal Heritage Lanes (breaking north-south monotony!)
  addAngledBlock(-134, -172, 0.09, 5, 0.72, 1, 3.88, false)
  addAngledBlock(-131, -92, -0.04, 6, 0.68, 1, 3.88, false)
  addAngledBlock(-134, 24, 0.14, 5, 0.72, 1, 3.88, false)
  addAngledBlock(-129, 104, -0.08, 4, 0.75, 1, 3.88, false)
  // East-West cross-street row facing the northern harbor lane & southern cross-alley
  addAngledBlock(-135, -214, PI / 2 + 0.12, 6, 0.6, -1, 3.88, false)
  // Keep the ferry ticket hall and its pedestrian approach open.

  // 4. Four Grand Pinang Peranakan Courtyard Mansions nestled organically at varied angles!
  addPeranakanMansion(parent, -188, 11.8, -118, 0.16, 0x89aba0, 0x824e3c) // Faded celadon Mansion
  addPeranakanMansion(parent, -206, 11.8, -204, -0.24, 0x6c8ca0, 0x5c6466) // Weathered Indigo Blue Mansion
  addPeranakanMansion(parent, -184, 11.8, 122, -0.18, 0xdfd0a4, 0x7c4a38) // Heritage Ochre Mansion
  addPeranakanMansion(parent, -212, 11.8, 196, 0.28, 0xd4afa2, 0x6f4638) // Dusty Rose Peranakan Mansion

  // 5. Angled Mid-Slope Eclectic Terrace Pockets wrapping around the 4 Mansions
  addAngledBlock(-226, -174, 0.07, 4, 0.8, 1, 11.6, false)
  addAngledBlock(-170, -181, -0.03, 3, 0.75, 1, 11.6, false)
  addAngledBlock(-221, 98, 0.03, 5, 0.8, 1, 11.6, false)
  addAngledBlock(-177, 149, 0.09, 4, 0.75, 1, 11.6, false)

  // Low weathered stone retaining walls & tropical shrubs grounding the slope transitions to Mansions & Kongsi
  for (const [rx, rz, rlen] of [
    [-154, -148, 132],
    [-154, 148, 128],
    [-232, -88, 54],
    [-232, 88, 54],
  ]) {
    const ry = height(rx, rz)
    finish(box(parent, stoneDark, rx, ry - 0.6, rz, 2.2, 6.2, rlen), 'stone')
    finish(box(parent, stone, rx + 0.2, ry + 2.6, rz, 2.8, 0.55, rlen + 1.0), 'stone')
    for (let si = -rlen * 0.4; si <= rlen * 0.4; si += 14) {
      const sy = height(rx - 2.6, rz + si)
      oval(parent, Math.abs(Math.round(si)) % 28 === 0 ? 0x3b6634 : 0x2f542c, rx - 2.8, sy + 0.9, rz + si, 2.8, 1.8, 3.2, 6)
    }
  }

  // Three winding streets on each flank. Orient houses to the local tangent,
  // leave cross lanes open, and step each plinth to the actual terrain mesh.
  for (const sign of [-1, 1]) {
    const crossZ = sign*330
    const crossX = portTerrace(crossZ)
    streetPath(parent,crossX-72,crossZ,crossX+72,crossZ,8)
    for (const offset of [-49, 0, 49]) {
      const end = sign < 0 ? 444 : 389
      const entry = portTerrace(sign * 263) + offset
      const roadStart = sign < 0 ? -193 : -237
      // Join both residential spines to the lane behind the mansions.
      for (let j = 0; j < 14; j++) {
        const point = (i: number): Point => {
          const u = i / 14
          const x = T.MathUtils.lerp(roadStart, entry, u)
          const z = sign * (221 + 42 * u)
          return [x, height(x, z) + 0.1, z]
        }
        const [x, y, z] = point(j)
        const [xx, yy, zz] = point(j + 1)
        const length = Math.hypot(xx - x, zz - z)
        const path = finish(box(parent, 0xb29b79, (x + xx) / 2, (y + yy) / 2 - 0.32, (z + zz) / 2,
          9, 0.64, Math.hypot(length, yy - y) + 0.12), 'stone')
        path.rotation.set(-Math.atan2(yy - y, length), Math.atan2(xx - x, zz - z), 0, 'YXZ')
      }
      for (let t = 263; t < end; t += 9) {
        const z = sign * t
        const x = portTerrace(z) + offset
        const dx = portTerrace(z + 9 * sign) - portTerrace(z)
        streetPath(parent,x,z,x+dx,z+9*sign,14.6)
        if ((t-263)%36 === 0) {
          for (const side of [-1,1]) {
            const px = x+side*5.9
            const y = height(px,z)
            tube(parent,wood,px,y+1.9,z,0.1,0.16,4,6)
            finish(box(parent,0xffcd77,px,y+4,z,0.55,0.81,0.55),'lit')
            tube(parent,0x385354,px,y+4.59,z,0.13,0.62,0.38,4)
          }
        }
      }
      for (const side of [-1, 1]) {
        for (let t = 268; t < end; t += 11.7) {
          const z = sign * t
          const yaw = Math.atan((portTerrace(z + 1) - portTerrace(z - 1)) / 2)
          const setback = side * 14.1
          const hx = portTerrace(z) + offset + cos(yaw) * setback
          const hz = z - sin(yaw) * setback
          if (Math.abs(hz - crossZ) < 10) {
            if (Math.abs(hz-crossZ)>6) treeCollector.push([hx, hz, 1.1])
            continue
          }
          if (height(hx,hz) > 7 && Math.abs(height(hx-7,hz)-height(hx+7,hz))<2.4)
            shops.place(parent,hx,hz,yaw + (side > 0 ? PI : 0),bIdx++,10.9)
        }
      }
    }
  }

  // Narrow back street between the mansions and the first wooded slope.
  for (const sign of [-1,1]) {
    for (let i=0; i<11; i++) {
      const z = sign*(98+i*10)
      if (i !== 5 && height(-247,z)>9) shops.place(parent,-247,z,0,bIdx++)
    }
  }
  // A broken row of timber houses wraps behind the ancestral compound.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      if (sign === -1 && i === 2) continue // mountain quarter footpath
      const z = sign * (18 + i * 17)
      const x = -272 - 5 * cos(z / 31)
      const y = height(x, z)
      const relief = Math.abs(height(x - 7, z) - height(x + 7, z))
      if (relief < 3.3 && i % 5 !== 2) addKampungHouse(parent, x, y + 0.45, z, 0.16 * sin(i), bIdx++)
      else treeCollector.push([x, z, 1.05])
    }
  }
  const pocketTrees: [number, number, number][] = [
    [-72, -138, 1.05],
    [-112, -124, 0.95],
    [-70, -18, 1.0],
    [-74, 18, 1.0],
    [-114, 72, 1.1],
    [-76, 142, 0.95],
    [-156, -142, 1.15],
    [-162, 146, 1.1],
    [-204, -158, 1.05],
    [-202, 158, 1.0],
  ]
  for (const pt of pocketTrees) treeCollector.push(pt)

  // South Ferry Pier & Shaded Waiting Pavilion at (-125, 0, 182)
  const ferry = group(q, -125, 0.2, 182)
  finish(box(ferry, stone, 0, -1.6, 0, 32, 4.4, 24), 'stone')
  finish(box(ferry, wood, 0, -0.3, 24, 18, 1.5, 34), 'wood')
  for (const fx of [-7, 7]) {
    for (const fz of [14, 24, 34, 40]) tube(ferry, 0x452b1a, fx, -4.8, fz, 0.5, 0.6, 10, 6)
  }
  finish(box(ferry, 0xebe0ca, 0, 3.0, -3, 16, 4.2, 8.5), 'plaster')
  finish(box(ferry, tileSlate, 0, 5.8, -3, 18.5, 1.5, 11.0), 'tile')
  finish(box(ferry, 0xffd670, 0, 3.0, 1.35, 9.5, 1.8, 0.16), 'lit')

  // Remove unused extrude import warning check handled by TS — keep existing imports
  // Quay bollards, spice crate stacks, handcart & Penang trishaws along the waterfront promenade
  const ironBollard = 0x2a3136
  for (let bz = -168; bz <= 168; bz += 24) {
    if (Math.abs(bz) < 12 || (bz>34 && bz<83)) continue
    tube(q, ironBollard, -34.2, 1.15, bz, 0.28, 0.36, 1.2, 8)
    tube(q, ironBollard, -34.2, 1.75, bz, 0.42, 0.34, 0.22, 8)
  }
  // Wooden quay boarding ladders down to the harbor basin
  for (const lz of [-36, 2]) {
    for (const dx of [-0.45, 0.45]) rod(q, wood, 0.08, [-32.2, -3.2, lz + dx], [-32.2, 0.75, lz + dx])
    for (let ry = -2.6; ry <= 0.4; ry += 0.6) rod(q, wood, 0.055, [-32.2, ry, lz - 0.45], [-32.2, ry, lz + 0.45])
  }
  // Spice crate & burlap sack stacks beside godowns and main pier
  const sackCols = [0xc2a274, 0xb29264, 0xa88656]
  for (const [cx, cz] of [
    [-39.5, -62],
    [-39.5, -48],
    [-38.8, 16],
    [-39.2, 34],
    [-39.5, 86],
    [-14, 29],
  ]) {
    finish(box(q, 0x8f6239, cx, 1.2, cz, 2.2, 1.25, 1.9), 'wood')
    finish(box(q, 0xa87644, cx + 0.3, 2.25, cz - 0.2, 1.5, 0.95, 1.4), 'wood')
    for (let si = 0; si < 3; si++) {
      oval(q, sackCols[si], cx + 1.65 + (si % 2) * 0.65, 0.92 + Math.floor(si / 2) * 0.52, cz + (si - 1) * 0.52, 0.65, 0.42, 0.5, 6)
    }
  }
  // Penang Street Trishaws (槟城人力三轮车) parked along the five-foot-way promenade!
  function addNanyangTrishaw(x: number, z: number, yaw: number, canopyColor: number) {
    const tc = group(q, x, 0.62, z)
    tc.rotation.y = yaw
    const frame = 0x262d32
    const wheel = (wx: number, wz: number, r: number) => {
      const wg = group(tc, wx, r, wz)
      const rim = new T.Mesh(new T.TorusGeometry(r, 0.055, 5, 12), new T.MeshStandardMaterial({ color: 0x242628, flatShading: true }))
      wg.add(rim)
      for (let sp = 0; sp < 4; sp++) {
        box(wg, 0xc9c4b8, 0, 0, 0, r * 1.9, 0.035, 0.035).rotation.z = (sp * PI) / 4
      }
    }
    wheel(0.85, -0.68, 0.44)
    wheel(0.85, 0.68, 0.44)
    wheel(-0.95, 0, 0.46)
    // Chassis axle, bench seat & rider saddle
    rod(tc, frame, 0.06, [0.85, 0.44, -0.68], [0.85, 0.44, 0.68])
    rod(tc, frame, 0.06, [0.85, 0.44, 0], [-0.95, 0.46, 0])
    rod(tc, frame, 0.05, [-0.55, 0.44, 0], [-0.55, 1.05, 0])
    box(tc, 0x9e3428, -0.55, 1.08, 0, 0.34, 0.14, 0.24)
    box(tc, 0x6e4226, 0.55, 0.68, 0, 0.95, 0.22, 1.18)
    box(tc, 0x9c382b, 0.15, 0.95, 0, 0.24, 0.72, 1.16)
    // Folding striped canvas sun-canopy
    const cap = oval(tc, canopyColor, 0.42, 1.62, 0, 0.76, 0.42, 0.72, 7)
    cap.rotation.z = -0.18
    for (const sz of [-0.62, 0.62]) rod(tc, 0xd8c8a8, 0.035, [0.15, 1.15, sz], [0.95, 1.52, sz])
    // Cyclist handlebars
    rod(tc, frame, 0.04, [-0.28, 1.28, -0.45], [-0.28, 1.28, 0.45])
  }
  addNanyangTrishaw(-40.5, -24, 1.55, 0xd8b254)
  addNanyangTrishaw(-40.2, 56, 1.62, 0x3b7870)
  addNanyangTrishaw(-41.0, 128, 1.48, 0xa84232)
  addNanyangTrishaw(-40.8, -118, 1.68, 0xc8a468)
  // Wooden quay handcart loaded with burlap sacks
  const cart = group(q, -37.2, 0.65, -28)
  cart.rotation.y = 0.22
  finish(box(cart, wood, 0, 0.62, 0, 2.3, 0.18, 1.35), 'wood')
  for (const s of [-1, 1]) {
    const rw = new T.Mesh(new T.TorusGeometry(0.42, 0.06, 5, 10), new T.MeshStandardMaterial({ color: 0x3b281c, flatShading: true }))
    rw.position.set(0, 0.42, s * 0.76)
    cart.add(rw)
    rod(cart, wood, 0.06, [1.0, 0.65, s * 0.55], [2.1, 0.85, s * 0.55])
  }
  oval(cart, 0xbca072, -0.2, 0.98, 0, 0.85, 0.36, 0.55, 6)

  addWaver(dynamicRoot, -39, y + 1.0, 14, { coat: 0xc87432, hat: 0xfff0cc, scale: 1.45, yaw: 1.5 }, wavers)
  addPerson(q, -39, 1.0, -24, { coat: 0x2e6470, hat: 0xf0d698, scale: 1.4, yaw: 1.4 })
  addPerson(q, -72, 1.0, 42, { coat: 0xa83828, hat: 0xf4e0a8, scale: 1.4, yaw: 0.2 })
  addPerson(q, -108, 1.0, -48, { coat: 0x3b607e, hat: 0xf6e6c2, scale: 1.4, yaw: -0.5 })
  return cranes
}

// ============================================================================
// 5. Organic Multi-Branch Penang Clan Jetties (Dogleg bends + weathered tin/clay roofs!)
// ============================================================================
function buildClanJetties(parent: T.Object3D, wavers: Waver[], dynamicRoot: T.Object3D) {
  const rand = makeRng(7719)
  const cj = group(parent)
  const stiltCol = 0x463020
  const plankCol = 0x856242
  const wallCols = [0x9e7d5c, 0x8a6d52, 0x7e8e88, 0xb8a386, 0x748592, 0xa68666, 0x8f7464, 0xc2b298]

  function buildOrganicJetty(
    waypoints: [number, number][],
    densityStep: number,
    hasShrine: boolean,
    seedOffset: number,
  ) {
    let houseIdx = seedOffset
    for (let seg = 0; seg < waypoints.length - 1; seg++) {
      const [x0, z0] = waypoints[seg]
      const [x1, z1] = waypoints[seg + 1]
      const dx = x1 - x0
      const dz = z1 - z0
      const segLen = Math.hypot(dx, dz)
      const yaw = Math.atan2(dx, dz)
      const br = group(cj, x0, 0, z0)
      br.rotation.y = yaw

      // Slightly uneven timber boardwalk & stilts
      finish(box(br, plankCol, 0, 2.55, segLen * 0.5, 4.8, 0.44, segLen + 3.5), 'wood')
      for (let z = 0; z <= segLen; z += 7.5) {
        for (const sx of [-2.0, 2.0]) tube(br, stiltCol, sx, -1.2, z, 0.26, 0.32, 7.6, 5)
      }

      const count = Math.max(2, Math.floor((segLen - 8) / densityStep))
      for (let i = 0; i < count; i++) {
        const hz = 5 + i * densityStep + (rand() - 0.5) * 1.4
        for (const side of [-1, 1]) {
          // Organic missing gaps, boat slips & asymmetric lean-to clusters!
          if (rand() < 0.22 || (seg === 0 && hz < 30) || hz > segLen - 8) continue
          const w = 6.8 + rand() * 3.8
          const d = Math.min(densityStep * (0.76 + rand() * 0.16), 9.4)
          const h = 3.5 + rand() * 2.1
          const hx = side * (2.55 + w * 0.5 + rand() * 0.9)
          const wCol = wallCols[houseIdx % wallCols.length]
          const rCol =
            houseIdx % 3 === 0
              ? weatheredClayRoofs[houseIdx % weatheredClayRoofs.length]
              : weatheredTinRoofs[houseIdx % weatheredTinRoofs.length]

          const hs = group(br, hx, 0, hz)
          hs.rotation.y = (rand() - 0.5) * 0.12 // subtle hand-built imperfection!
          finish(box(hs, plankCol, 0, 2.5, 0, w + 1.1, 0.38, d + 0.8), 'wood')
          for (const px of [-w * 0.4, w * 0.4]) {
            for (const pz of [-d * 0.36, d * 0.36]) tube(hs, stiltCol, px, -1.3, pz, 0.22, 0.28, 7.6, 5)
          }
          const home = group(hs, 0, 2.69, 0)
          home.rotation.y = side > 0 ? PI : 0
          villageHome(home, w, d, h, 1.65 + rand() * 0.75, wCol, rCol, houseIdx, 'jetty')
          // Subtle faded painted railing facing the sea
          const balcony = side * (w / 2 + 1.65)
          const paint = houseIdx % 2 ? 0x587b75 : 0x954f45
          box(hs, plankCol, balcony - side * 0.13, 2.48, 0, 0.32, 0.36, d * 0.81)
          box(hs, paint, balcony, 3.59, 0, 0.19, 0.18, d * 0.8)
          for (let j = -2; j <= 2; j++) {
            box(hs, paint, balcony, 3.08, j * d * 0.19, 0.14, 1.04, 0.14)
            if (Math.abs(j) === 2) rod(hs, stiltCol, 0.13, [balcony, 2.46, j * d * 0.19], [side * w * 0.4, 0.5, j * d * 0.18])
          }
          if (houseIdx % 3 === 1) {
            const line = group(home, -w / 2 - 1.43, 0, 0)
            box(line, stiltCol, 0, 2.68, 0, 0.045, 0.045, d * 0.76)
            for (let i = -1; i <= 1; i++) {
              const cloth = box(line, [0xc3bba3, 0x677e8b, 0x995348][i + 1], 0.12, 2.14, i * 1.12, 0.045, 1.17, 0.9)
              cloth.rotation.z = 0.21
            }
          }
          const lanternY = Math.min(h - 0.32, 3.62) - 0.88
          box(home, stiltCol, w / 2 + 1.48, lanternY + 0.35, 1, 0.05, 0.65, 0.05)
          finish(tube(home,0xbb3722,w/2+1.48,lanternY,1,.29,.29,.72,9),'lit')
          lantern(home,w/2+1.48,lanternY,1,0)
          box(home, 0xcb9d50, w / 2 + 1.48, lanternY - 0.49, 1, 0.09, 0.31, 0.09)
          houseIdx++
        }
      }

      // Seaward landing platform & miniature Fu-De Sea Shrine on final segment tip
      if (seg === waypoints.length - 2) {
        finish(box(br, plankCol, 0, 2.65, segLen + 6.5, 14.2, 0.52, 12.4), 'wood')
        for (const sx of [-6.0, 0, 6.0]) {
          for (const sz of [segLen + 2, segLen + 11]) tube(br, stiltCol, sx, -1.2, sz, 0.3, 0.36, 7.8, 5)
        }
        if (hasShrine) {
          // Corner railing posts, balustrade rails & hanging red lanterns around shrine deck
          for (const sx of [-6.4, 6.4]) {
            box(br, 0x5c3922, sx, 3.6, segLen + 6.5, 0.18, 0.16, 11.4)
            for (const lz of [segLen + 1.4, segLen + 11.6]) {
              box(br, 0x5c3922, sx, 3.4, lz, 0.28, 1.4, 0.28)
            }
          }
          box(br, 0x5c3922, 0, 3.6, segLen + 12.2, 12.8, 0.16, 0.18)
          for (const sx of [-3.4, 3.4]) {
            tube(br, 0x452b1a, sx, 4.8, segLen + 4.2, 0.14, 0.16, 4.4, 5)
            oval(br, 0xc83a28, sx, 6.4, segLen + 4.2, 0.46, 0.58, 0.46, 7)
            finish(box(br, 0xffd46a, sx, 6.4, segLen + 4.2, 0.3, 0.34, 0.3), 'lit')
          }
          finish(box(br, 0x9e3a2c, 0, 4.9, segLen + 8.0, 5.2, 4.0, 4.8), 'plaster')
          finish(box(br, 0xffd268, 0, 4.5, segLen + 5.52, 2.4, 2.2, 0.16), 'lit')
          const sr = addSwallowtailRoof(br, 0, 6.9, segLen + 8.0, 6.4, 6.2, 2.0, 0x2b5f5e, 0xd6ae4e, 0xa84634)
          sr.rotation.y = PI / 2
        }
      }
    }
  }

  // 4 Organically kinked & branching Clan Jetties (dogleg bends like real Penang Clan Jetties!)
  buildOrganicJetty(
    [
      [-35, 124],
      [42, 166],
      [118, 224],
    ],
    11.8,
    true,
    1,
  )
  buildOrganicJetty(
    [
      [-38, 150],
      [26, 202],
      [82, 260],
    ],
    11.5,
    true,
    25,
  )
  buildOrganicJetty(
    [
      [-52, 174],
      [8, 232],
      [44, 286],
    ],
    12.0,
    false,
    49,
  )
  buildOrganicJetty(
    [
      [-68, 192],
      [-22, 246],
      [2, 294],
    ],
    11.8,
    false,
    73,
  )

  // Irregular wooden side-spur walkway connecting middle jetties
  const boatSpots: [number, number, number, boolean][] = [
    [136, 234, 0.65, true],
    [122, 250, 1.05, false],
    [96, 270, 0.85, true],
    [76, 286, 1.25, false],
    [48, 298, 0.42, true],
    [18, 304, -0.35, false],
    [116, 198, -0.4, false],
    [146, 212, 0.9, true],
  ]
  for (const [bx, bz, byaw, hood] of boatSpots) {
    addSampan(cj, bx, 0.05, bz, byaw, hood)
  }

  addWaver(dynamicRoot, 118, 3.2, 226, { coat: 0xa83828, hat: 0xf4dca4, scale: 1.5, yaw: 0.7 }, wavers)
}

/** 6. Malacca Strait Colonial Octagonal Lighthouse (海峡八角灯塔) at (225, y, -185) */
function buildStraitLighthouse(
  parent: T.Object3D,
  dynamicRoot: T.Object3D,
  x: number,
  y: number,
  z: number,
) {
  const lh = group(parent, x, y, z)
  const white = 0xf2ece0
  const red = 0x9e382c // Weathered heritage lighthouse brick-red
  const stone = 0xb2a896
  const stoneDark = 0x7c7466
  const iron = 0x2a363c

  // Dressed octagonal masonry bastion plinth with moulded coping collar
  finish(tube(lh, stoneDark, 0, 0.4, 0, 10.6, 11.4, 3.8, 8), 'stone')
  finish(tube(lh, stone, 0, 2.75, 0, 9.2, 9.9, 2.4, 8), 'stone')
  finish(tube(lh, stoneDark, 0, 3.95, 0, 9.5, 9.5, 0.38, 8), 'stone')
  // Keeper's whitewashed cottage set cleanly clear of the octagonal bastion on its own stone terrace
  finish(box(lh, stoneDark, -15.6, -0.8, 5.6, 12.2, 3.2, 10.6), 'stone')
  finish(box(lh, stone, -10.8, 0.85, 2.4, 4.8, 0.9, 3.6), 'stone')
  finish(box(lh, white, -16.0, 3.4, 5.6, 9.6, 5.4, 7.6), 'plaster')
  finish(box(lh, 0x86503c, -16.0, 6.8, 5.6, 10.8, 1.8, 8.8), 'tile')
  finish(box(lh, stoneDark, -16.0, 2.4, 9.45, 2.9, 2.6, 0.35), 'stone')
  finish(box(lh, 0xffd268, -16.0, 3.4, 9.48, 2.1, 1.6, 0.14), 'lit')
  finish(box(lh, 0x3b6658, -19.1, 3.5, 9.46, 1.35, 1.8, 0.2), 'wood')
  finish(box(lh, 0x3b6658, -12.9, 3.5, 9.46, 1.35, 1.8, 0.2), 'wood')
  // Low whitewashed perimeter cliff wall & coastal boulders (leave keeper's cottage zone open)
  for (let wi = 0; wi < 8; wi++) {
    const a = wi * (tau / 8) + 0.35
    const r = 19.5
    const wx = cos(a) * r
    const wz = sin(a) * r
    if (wx < -6 && wz > -4 && wz < 14) continue
    const wallSeg = finish(box(lh, white, wx, -0.2, wz, 0.9, 1.5, 6.2), 'plaster')
    wallSeg.rotation.y = -a
    oval(lh, wi % 2 ? 0x4b6e3c : 0x3a5a30, cos(a + 0.2) * 16.5, -0.3, sin(a + 0.2) * 16.5, 2.2, 1.4, 2.0, 6)
  }
  for (const [bx, bz, bs] of [
    [13.5, 14.5, 2.6], [17.8, 6.2, 2.2], [11.2, -16.4, 3.1], [-22.4, -4.2, 2.4], [-10.2, 16.8, 2.1],
  ]) {
    oval(lh, 0x69645b, bx, -0.6, bz, bs * 1.25, bs * 0.65, bs, 6)
  }
  tube(lh, iron, -9.8, 3.0, 7.6, 0.14, 0.18, 4.2, 5)
  finish(box(lh, 0xffd670, -9.8, 5.2, 7.6, 0.65, 0.85, 0.65), 'lit')

  const bands: [number, number, number, number, number][] = [
    [6.4, 4.6, 5.3, 5.8, white],
    [12.2, 4.0, 4.6, 5.8, red],
    [18.0, 3.45, 4.0, 5.8, white],
    [23.6, 2.95, 3.45, 5.4, red],
    [28.5, 2.6, 2.95, 4.4, white],
  ]
  for (const [by, rt, rb, bh, col] of bands) {
    finish(tube(lh, col, 0, by, 0, rt, rb, bh, 8), 'plaster')
    // Crisp stone horizontal belt ring at each stripe transition
    tube(lh, stoneDark, 0, by + bh * 0.5, 0, rt + 0.16, rt + 0.16, 0.24, 8)
  }
  // Recessed dark observation slit windows spiraling up the lighthouse tower
  for (const [wy, wr, ang] of [
    [9.4, 4.82, 0.3],
    [15.4, 4.18, 1.9],
    [21.2, 3.62, 3.5],
    [26.2, 3.12, 5.0],
  ]) {
    const wx = cos(ang) * wr
    const wz = sin(ang) * wr
    const win = group(lh, wx, wy, wz)
    win.rotation.y = -ang + PI / 2
    box(win, stone, 0, 0, 0, 1.25, 1.75, 0.28)
    finish(box(win, 0xffd268, 0, 0, 0.12, 0.72, 1.25, 0.12), 'lit')
  }
  // Cast-iron cantilevered gallery deck with corbel brackets, railing posts & lantern mullions
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8
    const br = group(lh, cos(a) * 2.75, 30.1, sin(a) * 2.75)
    br.rotation.y = -a
    rod(br, iron, 0.12, [-0.15, -0.8, 0], [0.95, 0.85, 0])
    box(lh, iron, cos(a) * 3.68, 32.0, sin(a) * 3.68, 0.12, 1.35, 0.12)
  }
  finish(tube(lh, iron, 0, 31.1, 0, 3.92, 3.7, 0.72, 10), 'stone')
  const rail = new T.Mesh(new T.TorusGeometry(3.68, 0.09, 6, 16), new T.MeshStandardMaterial({ color: iron, flatShading: true }))
  rail.rotation.x = PI / 2
  rail.position.y = 32.65
  lh.add(rail)
  // Fresnel glowing lantern glass + vertical iron glazing mullions
  finish(tube(lh, 0xffe48c, 0, 33.4, 0, 2.15, 2.15, 3.9, 10), 'lit')
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8
    rod(lh, iron, 0.08, [cos(a) * 2.22, 31.45, sin(a) * 2.22], [cos(a) * 2.22, 35.4, sin(a) * 2.22])
  }
  tube(lh, red, 0, 36.6, 0, 0.25, 2.75, 2.8, 10)
  oval(lh, 0xd6ae4e, 0, 38.2, 0, 0.45, 0.65, 0.45, 8)
  // Stone breakwater mole arm with riprap wave-break boulders lining its outer flanks
  const mole = finish(box(lh, stone, -56, -y + 2.0, 30, 92, 4.5, 9.5), 'stone')
  mole.rotation.y = 0.46
  for (let bi = 0; bi < 18; bi++) {
    const t = -42 + bi * 5.0
    const mx = -56 + cos(0.46) * t
    const mz = 30 - sin(0.46) * t
    const side = bi % 2 === 0 ? 1 : -1
    oval(lh, bi % 3 ? 0x6f6960 : 0x56524a, mx + sin(0.46) * side * 6.2, -y + 0.4, mz + cos(0.46) * side * 6.2, 2.6 + (bi % 3) * 0.6, 1.5 + (bi % 2) * 0.5, 2.3, 5)
  }

  return straitBeacon(dynamicRoot,x,y+33.4,z)
}

export function buildChapter3Port(
  staticArch: T.Group,
  dynamicRoot: T.Group,
  height: (x: number, z: number) => number,
  wavers: Waver[],
  shops: ReturnType<typeof arcadeStreet>,
) {
  const treeSpots: [number, number, number][] = [
    [-38, -196, 1.1],
    [-38, -104, 1.0],
    [-38, -18, 1.05],
    [-38, 18, 1.0],
    [-38, 104, 1.1],
    [-38, 186, 1.15],
    [-156, -60, 1.2],
    [-156, 60, 1.15],
    [-254, -64, 1.25],
    [-254, 64, 1.2],
    [205, -172, 1.05],
    [244, -195, 0.95],
  ]

  buildKhooKongsi(staticArch, -208, 20.0, 0, wavers, dynamicRoot)
  const cranes=buildPeranakanCity(staticArch, height, wavers, dynamicRoot, treeSpots, shops)
  buildClanJetties(staticArch, wavers, dynamicRoot)

  const lhY = Math.max(12, height(225, -185))
  const lighthouse = buildStraitLighthouse(staticArch, dynamicRoot, 225, lhY, -185)

  const palmRoot = group(dynamicRoot)
  for (let i = 0; i < treeSpots.length; i++) {
    const [px, pz, sc] = treeSpots[i]
    const py = px===-38?3.8:height(px,pz)
    if(px===-38) treePit(staticArch,px,py,pz)
    else if(py>1) mark(staticArch,px,py,pz,2.6,2.6,.7,0,.8)
    if (py > 1.0) addPalmTree(palmRoot, px, py - 0.5, pz, sc, i * 1.17)
  }
  const bakedPalms = bake(palmRoot)
  bakedPalms.castShadow = true
  bakedPalms.receiveShadow = true

  return {
    lighthouse,
    animate(t: number, daylight: number, mist:number) {
      for(const operate of cranes)operate(t)
      lighthouse(t,daylight,mist)
    },
  }
}
