import { plantGeometry, plantMaterial } from './planting'
import { detailLayer } from './water'
import { plume } from './particles'
import { tropicalFlock } from './flocks'
import { inlandWater } from './chapter3_water'
import { coneHouse, type Style } from './chapter3_villages'
import { arcadeStreet, path, buildQuarter } from './chapter3_streets'
import { pitchedRoof, villageHome } from './chapter3_houses'
import { ribbon, type Point } from './chapter3_geometry'
import * as T from 'three'
import { mesh, group, box, oval, tube, rod, taperRod, ring, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'
import { addPerson, addWaver, type Waver } from './people'
import { addPalmTree } from './trees'
import { quarters, hamlets, ch3VolcanoLakes, creekZ, fieldCoordinate, farmMask, streamDistance } from './chapter3_terrain'
import { buildChapter3Port, addSwallowtailRoof } from './chapter3_port'
import { buildChapter3Shipping, addSampan } from './chapter3_ships'
import type { Subject } from './world'
import type { Flocks } from './soundscape'
import type { BakedRiceData } from './bakedWorld'

let riceCaptureHook: ((data: BakedRiceData) => void) | undefined

export function setCh3RiceCapture(fn?: (data: BakedRiceData) => void) {
  riceCaptureHook = fn
}

const { sin, cos, PI, hypot, abs } = Math

// ============================================================================
// Reusable Vernacular Roof Builders (Minangkabau Rumah Gadang & Toraja Tongkonan)
// ============================================================================

/** Minangkabau Rumah Gadang (苏门答腊米南加保水牛角大屋) with soaring multi-horned Gonjong roof */
function addRumahGadang(parent: T.Object3D, x: number, y: number, z: number, yaw: number, scale = 1) {
  const rg = group(parent, x, y, z)
  rg.rotation.y = yaw
  rg.scale.setScalar(scale)

  const timberDark = 0x452616
  const timberRed = 0x7c2d1f
  const gold = 0xe8b444
  const thatch = 0x2d2a28
  const wallWarm = 0x5c341f

  // Elevated stilt foundation
  for (const sx of [-9, -3, 3, 9]) {
    for (const sz of [-3.6, 0, 3.6]) {
      tube(rg, timberDark, sx, 1.8, sz, 0.32, 0.38, 4.2, 6)
    }
  }
  // Outward-flaring carved hardwood body with golden-framed windows
  finish(box(rg, wallWarm, 0, 5.4, 0, 21.5, 4.2, 8.2), 'wood')
  finish(box(rg, timberRed, 0, 7.2, 0, 22.0, 0.75, 8.6), 'wood')
  finish(box(rg, gold, 0, 5.4, 4.22, 19.5, 0.35, 0.16), 'wood')
  for (const wx of [-7.2, -2.4, 2.4, 7.2]) {
    finish(box(rg, 0xffd268, wx, 5.4, 4.18, 1.8, 1.7, 0.14), 'lit')
    finish(box(rg, 0xffd268, wx, 5.4, -4.18, 1.8, 1.7, 0.14), 'lit')
  }
  // Front wooden entrance porch & steps
  finish(box(rg, timberDark, 0, 3.6, 5.6, 5.4, 0.45, 3.2), 'wood')
  for (let s = 0; s < 4; s++) box(rg, timberDark, 0, 3.1 - s * 0.8, 7.4 + s * 0.75, 3.4, 0.35, 0.8)

  for (const x of [-1.4, 1.4]) rod(rg, timberDark, 0.19, [x, 0, 9.98], [x, 3.48, 6.9])
  // Three connected saddle spans. The four peaks share vertices with the
  // roof skin, and each roof end sweeps out beyond the timber gable.
  const ridge: Point[] = []
  for (let span = 0; span < 3; span++) {
    for (let i = span ? 1 : 0; i <= 12; i++) {
      const t = span + i / 12
      const x = (t - 1.5) * 9.1
      const y = 10.25 + (4.1 + 2.45 * (x / 13.65) ** 2) * (2 * i / 12 - 1) ** 4
      ridge.push([x, y, 0])
      if (i === 0 || i === 12) taperRod(rg, gold, 0.17, 0.025, [x, y, 0], [x * 1.03, y + 1.15, 0], 6)
    }
  }
  for (const side of [-1, 1]) {
    const mid: Point[] = ridge.map(([x, y]) => [x * 0.93, 8.65 + (y - 10) * 0.29, side * 2.65])
    const edge: Point[] = ridge.map(([x]) => [x * 0.86, 7.36 + 0.55 * (x / 13.65) ** 4, side * 5.28])
    ribbon(rg, thatch, ridge, mid)
    ribbon(rg, 0x423535, mid, edge)
    ribbon(rg, timberRed, edge, edge.map(([x, y, z]) => [x, y - 0.36, z]))
    // Turn the raking eave under to the top of the timber wall.
    const plate: Point[] = edge.map(([x]) => [x * 10.72 / 11.739, 7.44, side * 4.1])
    ribbon(rg, timberDark, edge, plate, 'wood')
    const e = side < 0 ? 0 : ridge.length - 1
    for (const band of [[ridge[e], mid[e]], [mid[e], edge[e]]]) {
      ribbon(rg, timberRed, band, band.map((v): Point => [v[0], v[1], -v[2]]), 'wood')
    }
    ribbon(rg, timberDark, [edge[e], plate[e]], [edge[e], plate[e]].map(([x,y,z]) => [x,y,-z]), 'wood')
    const barn = group(rg, side * 10, 0, 12)
    for (const dx of [-1.65, 1.65]) {
      for (const dz of [-1.45, 1.45]) tube(barn, timberDark, dx, 1.6, dz, 0.18, 0.24, 3.3, 6)
      rod(barn, timberRed, 0.11, [dx, 2.8, 1.82], [-dx, 6.1, 1.82])
    }
    finish(box(barn, 0xcea777, 0, 4.45, 0, 4.3, 3.5, 3.55), 'wood')
    for (const h of [2.76, 6.2]) box(barn, timberDark, 0, h, 0, 4.8, 0.35, 4.1)
    for (const end of [-1, 1]) {
      const base: Point[] = [[-3, 6.2, end * 2.38], [3, 6.2, end * 2.38]]
      const apex: Point = [0, 11, end * 3.3]
      ribbon(barn, timberDark, base, [apex, apex], 'wood')
    }
    for (const dir of [-1, 1]) {
      const profile: Point[] = [[0, 11, dir * 3.3], [0, 8.4, 0], [0, 11, -dir * 3.3]]
      ribbon(barn, thatch, profile, profile.map(([, , z]) => [dir * 3, 6.2, z * 0.72]))
      rod(barn, timberRed, 0.18, [0, 11, 3.3], [dir * 3, 6.2, 2.38])
    }
    box(barn, timberDark, 0, 6.16, 0, 6.01, 0.14, 4.77)
    const porch: Point[] = [[0, 11.5, 3], [0, 10.5, 5.8], [0, 13.1, 8.2]]
    ribbon(rg, thatch, porch, porch.map(([, , z]) => [side * 3.5, 7.3, z]))
    ribbon(rg, timberRed, [[0, 13.1, 8.2], [side * 3.5, 7.3, 8.2]], [[0, 7.3, 8.2], [side * 3.5, 7.3, 8.2]])
    box(rg, timberDark, side * 2.25, 5.6, 6.65, 0.26, 4, 0.26)
    rod(rg, timberRed, 0.17, [0, 13.1, 8.2], [side * 3.5, 7.3, 8.2])
  }
  for (const s of [-1, 1]) {
    const cheek: Point[] = [[0,11.5,3],[s*3.5,7.3,3]]
    ribbon(rg, timberRed, cheek, [[0,7.3,3],cheek[1]], 'wood')
    for (let i = 1; i <= 4; i++) {
      const x = i * 0.57
      rod(rg, gold, 0.07, [s*x,7.51,8.26], [s*x,12.94-x*1.66,8.26])
    }
  }
  box(rg, timberDark, 0, 7.26, 5.6, 7, 0.14, 5.2)
  return rg
}

/** Toraja Tongkonan (苏拉威西托拉查船形大屋) with iconic giant sweeping boat-saddle roof */
function addTongkonan(parent: T.Object3D, x: number, y: number, z: number, yaw: number, scale = 1) {
  const tk = group(parent, x, y, z)
  tk.rotation.y = yaw
  tk.scale.setScalar(scale)

  const woodDark = 0x432415
  const carvedRed = 0x8f2c1f
  const bambooRoof = 0x4c463d
  const ochre = 0xe0a642

  // High stilt posts + dramatic tall front & rear ridge-prop poles (tulak somba)
  for (const sx of [-3.0, 0, 3.0]) {
    for (const sz of [-5.2, 0, 5.2]) tube(tk, woodDark, sx, 2.2, sz, 0.28, 0.34, 4.8, 6)
  }
  taperRod(tk, woodDark, 0.36, 0.22, [0, 0, 10.6], [0, 14.55, 10.6], 7)
  taperRod(tk, woodDark, 0.36, 0.22, [0, 0, -10.6], [0, 14.55, -10.6], 7)

  // Compact carved timber living hull tucked beneath the colossal overhanging boat roof
  finish(box(tk, carvedRed, 0, 5.8, 0, 6.4, 3.4, 11.4), 'wood')
  finish(box(tk, ochre, 0, 6.4, 5.75, 5.6, 0.5, 0.14), 'wood')
  finish(box(tk, 0xffd268, 0, 5.7, 5.75, 1.8, 1.5, 0.14), 'lit')

  const spine: Point[] = []
  for (let i = -12; i <= 12; i++) {
    const u = i / 12
    spine.push([0, 10.45 + 8.4 * u * u, 15.2 * u])
  }
  for (const side of [-1, 1]) {
    const eave: Point[] = spine.map(([, , z]) => [side * (4.6 - 1.9 * (z / 15.2) ** 4),
      7.1 + 9.6 * (z / 15.2) ** 4, z * 0.94])
    ribbon(tk, bambooRoof, spine, eave, 'wood')
    // Each half of the curved soffit shares the eave and centre seam.
    const underside: Point[] = eave.map(([, y, z]) => [0, y - 0.32, z])
    const lip: Point[] = eave.map(([x, y, z]) => [x, y - 0.55, z])
    ribbon(tk, woodDark, lip, underside, 'wood')
    for (const j of [0, spine.length - 1]) {
      ribbon(tk, carvedRed, [spine[j], eave[j]], [underside[j], lip[j]], 'wood')
      rod(tk, ochre, 0.13, spine[j], eave[j])
    }
    for (let i = -2; i <= 2; i++) {
      const z = i * 2.1 - 0.48
      box(tk, woodDark, side * 3.21, 5.45, z, 0.14, 2.75, 0.18)
      box(tk, ochre, side * 3.24, 5.53, z + 0.96, 0.1, 1.08, 1.08).rotation.x = PI / 4
      box(tk, woodDark, side * 3.31, 5.53, z + 0.96, 0.1, 0.69, 0.69).rotation.x = PI / 4
    }
    ribbon(tk, carvedRed, eave, eave.map(([x, y, z]) => [x, y - 0.55, z]))
    for (let i = 1; i < spine.length; i++) {
      taperRod(tk, ochre, 0.09, 0.09, eave[i - 1], eave[i], 4)
      if (i % 2 === 0) taperRod(tk, 0x685848, 0.09, 0.09, spine[i], eave[i], 5)
    }
    for (const end of [-1, 1]) {
      rod(tk, woodDark, 0.16, [0, 8.3, end * 10.6], [side * 3.7, 11.72, end * 11.8])
      rod(tk, woodDark, 0.17, [0, 4.4, end * 10.6], [0, 7.5, end * 5.4])
    }
    for (let i = 0; i < 6; i++) {
      taperRod(tk, 0xc6ab7b, 0.18, 0.04, [0, 5.5 + i * 0.68, 10.82], [side * 0.9, 5.9 + i * 0.68, 11.1], 5)
    }
  }
  return tk
}

/** Balinese Multi-Tiered Meru Tower (巴厘岛多层黑棕榈梅鲁塔) */
function addMeruTower(parent: T.Object3D, x: number, y: number, z: number, tiers: number, baseScale = 1) {
  const mt = group(parent, x, y, z)
  mt.scale.setScalar(baseScale)
  const stone = 0x5c5652
  const brick = 0x8f4632
  const gold = 0xe8b442
  const palmBlack = 0x262528

  // Carved volcanic andesite stepped base + sanctuary shrine room
  finish(box(mt, stone, 0, 1.2, 0, 7.6, 2.4, 7.6), 'stone')
  finish(box(mt, brick, 0, 3.8, 0, 4.8, 3.2, 4.8), 'plaster')
  finish(box(mt, gold, 0, 3.8, 2.46, 1.9, 2.4, 0.16), 'wood')
  finish(box(mt, 0xffd062, 0, 3.7, 2.52, 1.2, 1.8, 0.12), 'lit')

  // Stacking odd-numbered dark-thatch tiered roofs (tapering gracefully skyward!)
  let curY = 5.4
  for (let i = 0; i < tiers; i++) {
    const f = i / Math.max(1, tiers - 1)
    const w = 8.2 * (1 - 0.69 * f ** 0.84)
    const h = 2.05 * (1 - f * 0.34)
    const tier = tube(mt, palmBlack, 0, curY + h * 0.5, 0, w * 0.34, w * 0.72, h, 4)
    tier.rotation.y = PI / 4
    box(mt, 0x423632, 0, curY, 0, w * 1.03, 0.3, w * 1.03)
    // Narrow recessed crimson/gold neck between thatch tiers
    if (i < tiers - 1) {
      box(mt, brick, 0, curY + h + 0.35, 0, w * 0.38, 0.75, w * 0.38)
    }
    curY += h + 0.55
  }
  // Golden lotus finial crowning the Meru peak
  tube(mt, gold, 0, curY + 0.5, 0, 0.1, 0.42, 2.2, 6)
  return mt
}

/** Shared Outer-Island Timber & Stone Trade Pier */
function addOuterDock(parent: T.Object3D, x: number, y: number, z: number, yaw: number, nameRoofColor: number) {
  const dk = group(parent, x, y, z)
  dk.rotation.y = yaw
  finish(box(dk, 0xc9bca4, 0, -1.6, 0, 26, 4.2, 20), 'stone')
  finish(box(dk, 0x7c4e28, 0, -0.35, 22, 16, 1.4, 30), 'wood')
  for (const sx of [-6.5, 6.5]) {
    for (const sz of [12, 22, 32]) tube(dk, 0x452b1a, sx, -4.8, sz, 0.48, 0.56, 10, 6)
  }
  // A small provision stall beside the ticket hall, clear of the ramp.
  const stall = group(dk,-7,0.51,5)
  finish(box(stall,0x8c5639,0,0.53,0,5.6,1.06,1.8),'wood')
  for (const side of [-1,1]) {
    tube(stall,0x624532,side*2.6,1.6,0,0.11,0.14,3.2,6)
    oval(stall,0xf19b3c,side*2.6,2.31,0.87,0.35,0.47,0.35,6)
  }
  for (let i=-4;i<=4;i++) {
    box(stall,i%2 ? 0x42817a : 0xefe0be,i*0.72,3.13,0,0.73,0.14,3.7).rotation.x=0.16
    for (const row of [-1,0,1])
      oval(stall,i<0 ? 0xe5a73a : 0x97a34a,i*0.52,1.27,row*0.46,0.26,0.26,0.23,5)
  }
  addPerson(stall,1,0,-1.43,{coat:0x9e543b,hat:0xf2d28b,yaw:0})
  addPerson(dk,2,0.51,4,{coat:0x356668,hat:0xeac37f,yaw:-1.2})
  // Shaded wooden customs / ticket pavilion
  for (const side of [-1,1]) {
    for (const u of [12,20,28,36]) {
      tube(dk,0x563821,side*7.35,0.85,u,0.3,0.37,1.6,7)
      tube(dk,0xc09b61,side*7.35,1.28,u,0.38,0.38,0.24,7)
      if (u<28) rod(dk,0xc09b61,0.072,[side*7.35,1.3,u],[side*7.35,1.3,u+8])
    }
    for (let i=0;i<3;i++)
      finish(box(dk,0xb98652,side*5.7,0.98,13+i*1.75,1.7,1.27,1.6),'wood')
  }
  for (let i=0;i<3;i++) finish(box(dk,0xb5a38a,7,0.22-i*0.17,-10.4-i*0.6,6,0.5,0.65),'stone')
  const customs = group(dk, -3, 0.48, -3.5)
  customs.rotation.y = -PI / 2
  villageHome(customs, 7.6, 13, 4.25, 2.36, 0xf2e4c8, nameRoofColor, 0, 'kampung')
  // Glowing pier beacon lantern at seaward tip
  tube(dk, 0x3b2a1e, 6.5, 2.2, 35, 0.24, 0.28, 4.8, 6)
  finish(box(dk, 0xffd670, 6.5, 4.8, 35, 0.85, 1.0, 0.85), 'lit')
}

export function buildChapter3Landmarks(
  scene: T.Scene,
  arch: T.MeshStandardMaterial,
  foliage: T.MeshStandardMaterial,
  height: (x: number, z: number) => number,
  wavers: Waver[],
  weather: Record<string,T.IUniform>,
  bakedRice?: BakedRiceData,
) {
  const root = group(scene)
  inlandWater(root,weather)
  // Regional batches let the frustum cull distant islands independently.
  const districts = Array.from({ length: 5 }, () => group(root))
  let staticArch = districts[0]
  const items: Subject[] = []

  const add = (
    id: string,
    name: string,
    kind: Subject['kind'],
    hint: string,
    description: string,
    x: number,
    y: number,
    z: number,
  ) => {
    const item: Subject = { id, name, kind, hint, description, point: new T.Vector3(x, y, z) }
    items.push(item)
    return item
  }

  // ==========================================================================
  // 0. CENTER: Nanyang Port Main Island + Inter-Island Shipping Fleet
  // ==========================================================================
  const shops = arcadeStreet(root,arch)
  const portCtrl = buildChapter3Port(staticArch, root, height, wavers, shops)
  const fleet = buildChapter3Shipping(root, arch, wavers)

  add(
    'clan_kongsi',
    '龙山堂宗祠会馆',
    '山河志',
    '飞向南洋侨港主岛西侧高台，寻找白石方柱、金漆斗拱、翡翠碧瓦与高耸彩瓷剪粘燕尾脊的闽南大宗祠。',
    '严格仿照槟城龙山堂邱公司格局打造：门前花岗岩双阶配白石御路斜板，檐下金漆斗拱璀璨夺目，屋脊矗立四座华丽彩瓷剪粘花篮，正对前埕大戏台与族人排屋。',
    -208,
    38,
    0,
  )
  add(
    'nanyang_arcade',
    '娘惹骑楼与侨生大宅',
    '山河志',
    '沿着南洋侨港绵延数百米的滨海与山腰老街低空巡航，俯瞰五脚基骑楼、海峡折衷主义娘惹排屋与带露天大天井的侨生豪宅群。',
    '百余栋密布海岸与山麓的南洋华人街区：融合乔治市五脚基骑楼、矮石前院薄荷绿百叶窗娘惹排屋，以及四座带铸铁回廊与红灯笼露天中庭的侨生大宅。',
    -92,
    14,
    38,
  )
  add(
    'clan_jetty',
    '姓氏桥水上木屋',
    '山河志',
    '在侨港主岛东南方的浅海珊瑚滩上，寻找四条由木桩架空、密集并排伸向碧海的水上木屋长桥聚落。',
    '扩建自槟城姓周桥、姓林桥等水上华人聚落，八十余座彩色阳台高脚水屋沿木栈道绵延入海，桥头立着燕尾脊大伯公神龛，门前泊满彩漆木舢板。',
    76,
    9,
    228,
  )
  const pinisiItem = add(
    'pinisi_ship',
    '皮尼西香料商船',
    '山河志',
    '在主港海峡、北境喀斯特与西境圣庙码头之间的主航道上，寻访扬着七面米白大帆的双桅木帆船。',
    '印尼传统双桅七帆皮尼西商船「南风号」，定期穿梭于群岛三座深水码头，满载丁香、肉豆蔻与瓷器。',
    fleet.pinisi.position.x,
    12,
    fleet.pinisi.position.z,
  )

  // ==========================================================================
  // 1. NORTH: Emerald Karst Archipelago — Broken Beach Arch, Kelong & Kampong
  // ==========================================================================
  staticArch = districts[1]
  // 1a. Broken Beach Natural Limestone Sea Arch (破碎海滩海拱) at (-290, 0, -1390)
  const archGroup = group(staticArch, -290, 0, -1390)
  const karstGrey = 0x727b7e
  const karstDark = 0x555e62
  const karstMoss = 0x35743f
  // Arch bridge spanning cleanly between (-368) and (-212) -> span = 156m, clearance opening x in [-328, -252], y < 44
  for (let i = 0; i <= 14; i++) {
    const u = (i / 14) * 2 - 1 // -1 .. +1
    const ax = u * 72
    const ay = 59 - u * u * 23 // keep the underside above the stamp corridor
    const thick = 6.2 + u * u * 5.8
    const depth = 22 + u * u * 10
    const block = oval(archGroup, i % 2 === 0 ? karstGrey : karstDark, ax, ay, (i % 3 - 1) * 1.6, 11.5, thick, depth * 0.55, 7)
    block.rotation.z = -u * 0.34
    // Lush emerald tropical jungle crown riding along the top of the limestone arch!
    if (Math.abs(u) < 0.85) {
      oval(archGroup, karstMoss, ax, ay + thick * 0.85, (i % 2 ? 2 : -2), 9.5, 4.2, depth * 0.48, 6)
      // Hanging tropical vines & cliff-clinging palm silhouettes
      if (i % 2 === 1 && Math.abs(u) < 0.72) {
        const vz = i % 4 === 1 ? depth * 0.48 : -depth * 0.48
        taperRod(archGroup, 0x2a5c36, 0.28, 0.08, [ax, ay + 2.2, vz], [ax + 0.8, ay - thick * 0.85 - 2.6, vz * 1.04], 4)
        taperRod(archGroup, 0x356e3e, 0.22, 0.07, [ax + 3.2, ay + 1.8, -vz], [ax + 2.8, ay - thick * 0.65 - 1.8, -vz * 1.02], 4)
      }
      if (i === 5 || i === 9) {
        addPalmTree(archGroup, ax, ay + thick * 1.15, i === 5 ? -4 : 4, 0.78, i * 1.2)
      }
    }
  }
  add(
    'karst_arch',
    '破碎海滩海拱',
    '山河志',
    '向北飞入翡翠喀斯特群岛入口西侧，寻找横跨在两座苍灰石灰岩峭壁之间的天然巨石海拱。',
    '灵感取自巴厘佩尼达岛破碎海滩与下龙湾海蚀奇观，拱顶覆满翠绿雨林，下方深海通道宽敞可低空穿飞。',
    -290,
    34,
    -1390,
  )

  // 1b. Offshore Kelong Fishing Platform (外海奎笼捕鱼台) at (340, 0, -1940)
  const kelong = group(staticArch, 340, 0, -1940)
  const bamboo = 0x9b743f
  const piling = 0x4b311d
  const thatch = 0xb88c4a
  // Dense grid of mangrove pilings driven into the northern deep sea
  for (const px of [-14, -7, 0, 7, 14]) {
    for (const pz of [-12, -4, 4, 12]) {
      tube(kelong, piling, px, -3.5, pz, 0.32, 0.38, 16.5, 6)
    }
  }
  // Raised wooden working deck at y = 4.6 surrounding central submerged net well
  finish(box(kelong, 0x8a5e36, 0, 4.6, -9.5, 32, 0.65, 9), 'wood')
  finish(box(kelong, 0x8a5e36, 0, 4.6, 9.5, 32, 0.65, 9), 'wood')
  finish(box(kelong, 0x8a5e36, -12.5, 4.6, 0, 7, 0.65, 11), 'wood')
  finish(box(kelong, 0x8a5e36, 12.5, 4.6, 0, 7, 0.65, 11), 'wood')
  // Fisherman's stilted weathered corrugated-tin cabin on the north deck
  const cabin = group(kelong, 0, 4.91, -9.8)
  cabin.rotation.y = -PI / 2
  villageHome(cabin, 6.8, 13.5, 5.2, 2.6, 0x7b9894, 0x6f675f, 1, 'kampung')
  // Four tall bamboo hoist derrick poles + crossbeams + net winch + suspended net well!
  for (const sx of [-8.8, 8.8]) {
    for (const sz of [-5.2, 5.2]) {
      taperRod(kelong, bamboo, 0.3, 0.16, [sx, 4.6, sz], [sx * 0.88, 18.2, sz * 0.88], 6)
    }
  }
  rod(kelong, bamboo, 0.2, [-7.8, 17.8, -4.6], [7.8, 17.8, -4.6])
  rod(kelong, bamboo, 0.2, [-7.8, 17.8, 4.6], [7.8, 17.8, 4.6])
  rod(kelong, bamboo, 0.2, [-7.8, 17.8, -4.6], [-7.8, 17.8, 4.6])
  rod(kelong, bamboo, 0.2, [7.8, 17.8, -4.6], [7.8, 17.8, 4.6])
  // Suspended dark-mesh hoist net sheet & wooden crank winch on south deck
  ribbon(
    kelong,
    0x2c3436,
    [[-6.8, 1.8, -3.8], [6.8, 1.8, -3.8]],
    [[-6.8, 1.8, 3.8], [6.8, 1.8, 3.8]],
  )
  for (const wx of [-7.0, 7.0]) {
    for (const wz of [-3.8, 3.8]) rod(kelong, 0x3b2c1e, 0.05, [wx, 17.6, wz], [wx, 1.8, wz])
  }
  box(kelong, piling, 0, 5.6, 8.8, 3.8, 1.5, 0.9)
  tube(kelong, 0x8f6b3e, 0, 6.2, 8.8, 0.36, 0.36, 3.2, 8).rotation.z = PI / 2
  // Iconic blue plastic float drums & coiled rope barrels around the deck (from real Kelong photo!)
  for (const [dx, dz, dc] of [
    [-12.2, 8.6, 0x265c8c],
    [-10.8, 9.4, 0x2a669a],
    [11.8, -8.2, 0x265c8c],
    [13.0, -7.4, 0x8f4e2a],
    [-13.4, -7.8, 0x265c8c],
  ]) {
    tube(kelong, dc, dx, 5.55, dz, 0.48, 0.48, 1.25, 8)
  }
  // A tapered bamboo V-shaped penaju leader extends 55m seaward to guide fish into the net well!
  rod(kelong, bamboo, 0.15, [-7.8, 17.8, 0], [7.8, 17.8, 0])
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 22; j++) {
      const x = side * (3 + j * 1.48)
      const z = 12 + j * 2.45
      taperRod(kelong, bamboo, 0.16, 0.095, [x, -13, z], [x, 2.1 + sin(j) * 0.28, z], 5)
      if (!j) continue
      const prev = x - side * 1.48
      rod(kelong, piling, 0.08, [prev, 1.48, z - 2.45], [x, 1.48, z])
      for (const y of [0, 1.4]) taperRod(kelong, 0x504536, 0.045, 0.045, [prev, y, z - 2.45], [x, 1.4 - y, z], 4)
    }
    for (const z of [-12, 12]) rod(kelong, piling, 0.19, [side * 7, 0, z], [side * 14, 4.5, z])
    for (const x of [3, 5.8]) box(kelong, 0x47645e, x * side, 7.65, -6.32, 1.42, 2.42, 0.25)
  }
  // Glowing warm night fish-attracting lamps hanging over the water well!
  for (const lx of [-4.2, 0, 4.2]) {
    rod(kelong, 0x3b2c1e, 0.06, [lx, 17.6, 0], [lx, 8.2, 0])
    finish(box(kelong, 0xffdc70, lx, 8.0, 0, 0.95, 1.15, 0.95), 'lit')
  }
  addSampan(kelong, -20, 0.05, 8, 0.4, false)
  addWaver(root, 340 + 8, 5.2, -1940 + 9.5, { coat: 0x26767a, hat: 0xf4dca4, scale: 1.5, yaw: 2.2 }, wavers)
  add(
    'kelong_rig',
    '外海奎笼捕鱼台',
    '山河志',
    '飞往北境喀斯特群岛东北外海，寻找孤立于碧波之上、架着四根高大竹木渔网吊架的海上捕鱼平台。',
    '南洋海峡特有的海上奎笼木架渔排，渔民常年驻守于此，入夜后点亮暖黄诱鱼灯吸引鱼群入网。',
    340,
    14,
    -1940,
  )

  // 1c. Organic Curved-Cove Kampong Water Village (翡翠潟湖甘榜 · 随湾蜿蜒的有机水上木屋聚落) at (155, 0, -1560)
  const kamp = group(staticArch, 155, 0, -1560)
  const kWalls = [0x9e7d5c, 0x7b948c, 0xc2a87e, 0x9c725a, 0x768c98, 0xb89d7a, 0x869a86]
  const kRoofs = [0x7e5a44, 0x6c655e, 0x8a5b44, 0x5f6260, 0x76503e, 0x7a6856]
  // Winding organic branching boardwalk splines hugging the emerald lagoon cove (zero grid!)
  const kPaths: [number, number][][] = [
    [[-54, -8], [-22, -16], [14, -4], [48, -18]],
    [[-14, -14], [-4, 18], [16, 44]],
    [[14, -4], [32, 24], [54, 34]],
    [[-22, -16], [-36, 18], [-26, 46]],
    [[-2, -10], [6, -46]],
    [[-54, -8], [-74, 12], [-78, 49]],
    [[48, -18], [70, 4], [66, 47]],
    [[-54, -8], [-65, -35], [-88, -48]],
  ]
  // Test footprints against every branching walk, including later branches.
  const occupied = [[8, -52], [-56, 16], [58, -8], [-34, 54], [32, 52]]
  const onWalk = (x: number, z: number) => kPaths.some(path => path.slice(1).some(([bx, bz], j) => {
    const [ax, az] = path[j]
    const dx = bx - ax, dz = bz - az
    const f = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
    return hypot(ax + f * dx - x, az + f * dz - z) < 6.2
  }))
  let kIdx = 0
  for (const path of kPaths) {
    for (let s = 0; s < path.length - 1; s++) {
      const [x0, z0] = path[s]
      const [x1, z1] = path[s + 1]
      const len = hypot(x1 - x0, z1 - z0)
      const yaw = Math.atan2(x1 - x0, z1 - z0)
      const seg = group(kamp, x0, 0, z0)
      seg.rotation.y = yaw
      finish(box(seg, 0x85603e, 0, 2.4, len * 0.5, 3.8, 0.4, len + 2.5), 'wood')
      for (let j = 0; j <= len; j += 6) {
        for (const x of [-1.55, 1.55]) tube(seg, piling, x, -2, j, 0.19, 0.22, 8.8, 5)
      }
      const n = Math.max(2, Math.floor(len / 10))
      for (let i = 0; i < n; i++) {
        const hz = (i + 0.5) * (len / n)
        for (const side of [-1, 1]) {
          if (++kIdx % 9 === 0) continue // natural waterfront gaps & fishing deck openings
          const w = 6.2 + ((kIdx * 3) % 4) * 1.1
          const d = 5.6 + ((kIdx * 5) % 3) * 1.1
          const h = 3.4 + (kIdx % 3) * 0.85
          const hx = side * (3.5 + w * 0.5 + (kIdx % 2) * 0.55)
          const x = x0 + hx * cos(yaw) + hz * sin(yaw)
          const z = z0 - hx * sin(yaw) + hz * cos(yaw)
          if (onWalk(x, z) || occupied.some(([a, b]) => hypot(x - a, z - b) < 10.1)) continue
          occupied.push([x, z])
          finish(box(seg, 0x846547, side * 3, 2.42, hz, 3.5, 0.29, 2.3), 'wood')
          const hut = group(seg, hx, 2.5, hz)
          hut.rotation.y = ((kIdx % 5) - 2) * 0.08
          for (const px of [-w * 0.4, w * 0.4]) {
            for (const pz of [-d * 0.38, d * 0.38]) tube(hut, piling, px, -3.2, pz, 0.2, 0.26, 6.4, 5)
          }
          finish(box(hut, 0x855e3c, 0, 0, 0, w + 1.0, 0.32, d + 0.8), 'wood')
          const home = group(hut, 0, 0.15, 0)
          home.rotation.y = side > 0 ? PI : 0
          villageHome(home, w, d, h, 1.9 + (kIdx % 3) * 0.45,
            kWalls[kIdx % kWalls.length], kRoofs[kIdx % kRoofs.length], kIdx, 'kampung')
        }
      }
    }
  }
  // Detailed traditional Malay waterfront Surau (prayer hall) with wraparound veranda,
  // double-tiered pitched roof, ribbed antique-gold onion dome & crescent finial!
  const surau = group(kamp, 8, 2.55, -52)
  finish(box(surau, 0x735339, 0, 0, 0, 16.4, 0.55, 16.4), 'wood')
  for (const sx of [-6.8, 0, 6.8]) for (const sz of [-6.8, 6.8]) tube(surau, piling, sx, -4.5, sz, 0.3, 0.36, 9, 6)
  // Wraparound wooden veranda balustrade & corner posts
  for (const s of [-1, 1]) {
    box(surau, 0x5c3c24, 0, 1.15, s * 7.8, 15.6, 0.18, 0.22)
    box(surau, 0x5c3c24, s * 7.8, 1.15, 0, 0.22, 0.18, 15.6)
    for (let rp = -6; rp <= 6; rp += 2) {
      box(surau, 0x6f4c30, rp, 0.65, s * 7.8, 0.14, 0.95, 0.14)
      box(surau, 0x6f4c30, s * 7.8, 0.65, rp, 0.14, 0.95, 0.14)
    }
    for (const cx of [-7.6, -2.6, 2.6, 7.6]) {
      tube(surau, 0xefe5d2, cx, 2.65, s * 7.6, 0.22, 0.25, 4.9, 6)
    }
  }
  // Whitewashed prayer chamber with recessed pointed-arch glowing windows
  finish(box(surau, 0xeae0cc, 0, 2.75, 0, 11.4, 4.9, 11.4), 'plaster')
  for (let side = 0; side < 4; side++) {
    const face = group(surau)
    face.rotation.y = (side * PI) / 2
    for (const wx of [-3.0, 0, 3.0]) {
      box(face, 0x2f5e58, wx, 2.7, 5.75, 1.65, 2.45, 0.18)
      oval(face, 0x2f5e58, wx, 3.9, 5.75, 0.85, 0.68, 0.18, 7)
      finish(box(face, 0xffd46a, wx, 2.6, 5.82, 1.15, 1.95, 0.12), 'lit')
    }
  }
  // Double-tier Malay limas/hipped timber roof collar + ribbed bronze-gold onion dome
  const tier1 = finish(tube(surau, 0x355f59, 0, 5.7, 0, 7.8, 12.6, 2.0, 4), 'tile')
  tier1.rotation.y = PI / 4
  finish(box(surau, 0xdfd3bc, 0, 7.2, 0, 8.8, 1.4, 8.8), 'plaster')
  const tier2 = finish(tube(surau, 0x2d544f, 0, 8.4, 0, 4.5, 7.6, 1.4, 4), 'tile')
  tier2.rotation.y = PI / 4
  oval(surau, 0xc9a24c, 0, 11.2, 0, 3.4, 3.6, 3.4, 12)
  for (let r = 0; r < 6; r++) {
    const rib = group(surau, 0, 11.2, 0)
    rib.rotation.y = (r * PI) / 6
    const arc = new T.Mesh(new T.TorusGeometry(3.42, 0.09, 5, 14), new T.MeshStandardMaterial({ color: 0xe6be5c, flatShading: true }))
    arc.scale.set(1.0, 1.04, 1.0)
    rib.add(arc)
  }
  tube(surau, 0xd8b254, 0, 15.2, 0, 0.1, 0.34, 1.8, 6)
  const crescent = new T.Mesh(
    new T.TorusGeometry(0.55, 0.085, 5, 12, PI * 1.35),
    new T.MeshStandardMaterial({ color: 0xe8c45e, flatShading: true }),
  )
  crescent.position.set(0, 16.45, 0)
  crescent.rotation.z = PI * 0.8
  surau.add(crescent)
  addSampan(kamp, -56, 0.05, 16, 0.6, true)
  addSampan(kamp, 58, 0.05, -8, -0.8, false)
  addSampan(kamp, -34, 0.05, 54, 0.3, false)
  addSampan(kamp, 32, 0.05, 52, -0.4, true)

  // Northern Pinisi Dock at (-65, 3.4, -1355) facing south open strait (+Z)
  addOuterDock(staticArch, -65, 3.4, -1355, 0, 0x4d6b66)
  path(staticArch,-58,-1366,-58,-1378)
  path(staticArch,-96,-1378,-34,-1378)
  for (const [x,z] of [[-116,-1402],[-107,-1381],[-21,-1392],[-14,-1399]]) {
    const ground = height(x,z)
    if (ground<1) continue
    const hut = group(staticArch,x,ground+0.2,z)
    finish(box(hut,0x82755f,0,-2.1,0,9,4.2,8),'stone')
    villageHome(hut,8,7,4,2,0xb1c3ad,0x805b46,2,'kampung')
  }
  for (let i=0;i<6;i++) {
    shops.place(staticArch,-90+i*10,-1389,-PI/2,i,10,'lagoon')
    if (i>0 && i<5) shops.place(staticArch,-90+i*10,-1409,-PI/2,i+1,10,'lagoon')
  }
  path(staticArch,-92,-1399,-40,-1399,9)
  path(staticArch,-92,-1378,-100,-1399,5)
  for (const x of [-103,-29,-89,-45]) addPalmTree(staticArch,x,height(x,-1371),-1371,1,x)

  add(
    'kampong_lagoon',
    '翡翠潟湖甘榜',
    '山河志',
    '穿过破碎海滩海拱后向东进入星形翡翠潟湖，寻找依偎在石灰岩峰群下的马来水上甘榜村落。',
    '仿照文莱甘榜艾尔与沙巴水上聚落，十余座陡坡茅草水屋由木栈道纵横相连，倒映在清澈的翡翠浅滩中。',
    155,
    10,
    -1560,
  )
  const junkItem = add(
    'red_junk',
    '三桅红头福船',
    '山河志',
    '在南洋侨港与东境梯田甘榜岛之间的海峡航道上，寻找朱红船头、张着三面折扇竹骨硬帆的华商古帆船。',
    '承袭闽粤下南洋传统的「福安号」三桅红头船，船头绘着护航鱼眼，满载新米与茶瓷往返于侨港与梯田码头。',
    fleet.junk.position.x,
    12,
    fleet.junk.position.z,
  )

  // ==========================================================================
  // 2. WEST: Sacred Temple & Pagoda Island — Kek Lok Si, Candi Bentar & Tanah Lot
  // ==========================================================================
  staticArch = districts[2]
  // 2a. Kek Lok Si Hillside Temple & Seven-Tier Syncretic Pagoda (极乐寺明黄琉璃大殿 + 绿瓦长廊 + 满山红灯笼 + 万佛宝塔)
  const klLower = group(staticArch, -1645, 42, -75)
  finish(box(klLower, 0xd8ccb6, 0, -4.5, 0, 64, 10.2, 82), 'stone')
  finish(box(klLower, 0xf6ebd2, -6, 6.2, 0, 24, 10.4, 46), 'plaster')
  finish(box(klLower, 0xb83226, -6, 3.0, 0, 24.4, 3.2, 46.4), 'stone')
  for (let cz = -20; cz <= 20; cz += 5) {
    tube(klLower, 0xb82820, 8.2, 6.2, cz, 0.52, 0.58, 10.4, 8)
    // Crimson festive Kek Lok Si lanterns strung along the colonnade eaves
    oval(klLower, 0xe62e24, 9.4, 10.2, cz, 0.78, 0.95, 0.78, 7)
  }
  finish(box(klLower, 0xffd066, 6.15, 5.8, 0, 0.2, 5.4, 16), 'lit')
  // Signature Kek Lok Si Warm Ochre-Gold Glazed Roof (muted heritage gold, non-neon!)
  addSwallowtailRoof(klLower, -4, 11.6, 0, 30, 50, 6.6, 0xcfa442, 0xa64232, 0x2f746c)
  finish(box(klLower, 0x98382c, 21, 3.6, -23, 18, 4.2, 18), 'wood')
  finish(box(klLower, 0x2b6864, 21, 6.4, -23, 20.5, 1.8, 20.5), 'tile')
  // Upper lantern storey over the broad ochre skirt, with four hipped corners.
  finish(box(klLower, 0xe3d1ad, -4, 18.3, 0, 12, 4.6, 30), 'plaster')
  for (const sign of [-1, 1]) {
    const hip: Point[] = [[-15, 20.4, sign * 19], [-4, 25.5, sign * 12], [7, 20.4, sign * 19]]
    ribbon(klLower, 0xbf8737, hip, [hip[0], [-4, 20.4, sign * 19], hip[2]], 'tile')
    ribbon(klLower, 0xd8a744, [[-4, 25.5, -12], [-4, 25.5, 12]], [[-4 + sign * 11, 20.4, -19], [-4 + sign * 11, 20.4, 19]], 'tile')
    for (const z of [-18, 18]) rod(klLower, 0x934028, 0.22, [-4, 25.5, z * 0.66], [-4 + sign * 11, 20.9, z])
    const gallery = group(klLower, -3, 0, sign * 39)
    const canopy = group(gallery, 0, 6.22, 0)
    canopy.rotation.y = PI / 2
    pitchedRoof(canopy, 7.1, 54, 1.65, 0x793327, 0x386962, 0.94, 1)
    box(gallery, 0x673724, 0, 6.14, 0, 54, 0.25, 7.25)
    for (let x = -26; x <= 26; x += 4) {
      for (const z of [-3.4, 3.4]) tube(gallery, 0x793327, x, 3.12, z, 0.25, 0.28, 6.24, 6)
      oval(gallery, 0xa93928, x, 5, 3.7, 0.61, 0.79, 0.61, 6)
    }
  }
  // Terraced hillside red lantern rows flanking the ascending grand pilgrimage staircase
  for (let s = 0; s < 14; s++) {
    const sx = -1680 - s * 4.5
    const sy = 42.4 + s * 1.84
    finish(box(staticArch, 0xd4c8b2, sx, sy - 1.1, -75, 5.2, 4.4, 18), 'stone')
    if (s % 2 === 0) {
      for (const sz of [-87, -63]) {
        tube(staticArch, 0x452b1a, sx, sy + 2.6, sz, 0.14, 0.16, 4.2, 5)
        oval(staticArch, 0xe62e24, sx, sy + 4.8, sz, 0.82, 1.0, 0.82, 7)
        finish(box(staticArch, 0xffd46a, sx, sy + 4.8, sz, 0.5, 0.55, 0.5), 'lit')
      }
    }
  }

  for (const side of [-1, 1]) {
    const hall = group(staticArch, -1760, 66, -75 + side * 43)
    finish(box(hall, 0xe1cda2, 0, 3.85, 0, 47, 7.8, 13), 'plaster')
    finish(box(hall, 0x9b362a, 0, 1.1, 0, 47.4, 2.2, 13.4), 'stone')
    const roof = addSwallowtailRoof(hall, 0, 7.7, 0, 16, 48, 4.2, 0x38665b, 0x9f462c, 0xb18c49)
    roof.rotation.y = PI / 2
    for (let i = -20; i <= 20; i += 5) {
      tube(hall, 0x872f22, i, 3.8, -side * 7.5, 0.31, 0.36, 7.9, 6)
      oval(hall, 0xaf3623, i + 1, 6.5, -side * 7.5, 0.64, 0.87, 0.64, 6)
    }
    // Add shuttered windows along outer gable & side facades so upper halls have rich depth
    for (let wx = -15; wx <= 15; wx += 10) {
      finish(box(hall, 0x3b6658, wx, 4.2, side * 6.56, 3.4, 2.8, 0.2), 'wood')
      finish(box(hall, 0xffd268, wx, 4.2, side * 6.62, 2.4, 2.1, 0.14), 'lit')
      finish(box(hall, 0x872f22, wx, 4.2, -side * 6.56, 3.6, 3.2, 0.22), 'wood')
      finish(box(hall, 0xffd268, wx, 4.2, -side * 6.62, 2.6, 2.4, 0.14), 'lit')
    }
    for (const endX of [-23.56, 23.56]) {
      finish(box(hall, 0x3b6658, endX, 4.2, 0, 0.2, 2.8, 3.6), 'wood')
      finish(box(hall, 0xffd268, endX + Math.sign(endX) * 0.06, 4.2, 0, 0.14, 2.1, 2.6), 'lit')
    }
  }
  // Upper Sanctuary & Iconic Seven-Tier Pagoda of Ten Thousand Buddhas (万佛宝塔: 中+泰+缅三合一!)
  const pag = group(staticArch, -1760, 66, -75)
  const whiteStucco = 0xfaf3e4
  const crimson = 0xb82820
  const emeraldTile = 0x227868
  const thaiGold = 0xf2c444
  const burmaGold = 0xe8ad32

  // Broad octagonal granite terrace plaza deeply anchored into mountain slope
  finish(box(pag, 0xd8cbb4, 0, -4.6, 0, 74, 10.4, 74), 'stone')
  finish(tube(pag, 0xb8aa94, 0, 2.2, 0, 17.5, 19.2, 4.6, 8), 'stone')

  // Tiers 1–2 (CHINESE OCTAGONAL BASE): Crimson timber colonnade + emerald glazed flying eaves
  finish(tube(pag, crimson, 0, 8.6, 0, 11.6, 12.4, 8.8, 8), 'plaster')
  finish(tube(pag, emeraldTile, 0, 13.8, 0, 9.8, 15.6, 3.2, 8), 'tile')
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8
    for (const [r, y, h] of [[13.6, 8.4, 8.2], [11.4, 18, 5.8]]) {
      tube(pag, 0x943427, r * cos(a), y, r * sin(a), 0.35, 0.42, h, 7)
      taperRod(pag, thaiGold, 0.31, 0.08, [r * cos(a), y + h / 2, r * sin(a)],
        [(r + 3) * cos(a), y + h / 2 + 1.6, (r + 3) * sin(a)], 5)
    }
    finish(box(pag, 0xffd46a, cos(a) * 11.8, 8.4, sin(a) * 11.8, 1.8, 3.4, 1.8), 'lit')
  }
  finish(tube(pag, crimson, 0, 18.2, 0, 9.8, 10.4, 6.4, 8), 'plaster')
  finish(tube(pag, emeraldTile, 0, 22.0, 0, 8.2, 13.2, 2.8, 8), 'tile')

  // Tiers 3–5 (THAI WHITEWASHED MIDDLE): Terraced white stucco octagonal stories with golden arch niches!
  const thaiTiers: [number, number, number][] = [
    [26.2, 8.4, 6.0],
    [32.0, 7.0, 5.4],
    [37.2, 5.6, 4.8],
  ]
  for (const [ty, r, h] of thaiTiers) {
    finish(tube(pag, whiteStucco, 0, ty, 0, r * 0.94, r, h, 8), 'plaster')
    finish(tube(pag, thaiGold, 0, ty + h * 0.5 + 0.65, 0, r * 0.78, r * 1.16, 1.35, 8), 'tile')
    for (let k = 0; k < 8; k++) {
      const a = (k * tau) / 8
      const niche = group(pag, cos(a) * r, ty + h * 0.28, sin(a) * r)
      niche.rotation.y = PI / 2 - a
      for (const sign of [-1, 1]) rod(niche, thaiGold, 0.12, [sign * 0.78, -0.42, 0.2], [0, 0.77, 0.2])
      box(pag, thaiGold, cos(a) * (r - 0.1), ty, sin(a) * (r - 0.1), 1.3, h * 0.58, 1.3)
      finish(box(pag, 0xffdc78, cos(a) * (r + 0.02), ty - 0.2, sin(a) * (r + 0.02), 0.78, h * 0.42, 0.78), 'lit')
    }
  }

  // Tiers 6–7 + Crown (BURMESE GOLDEN STUPA CROWN): Gleaming bell dome + tapered golden spire!
  finish(tube(pag, burmaGold, 0, 42.4, 0, 4.6, 5.2, 4.2, 12), 'stone')
  oval(pag, thaiGold, 0, 46.8, 0, 4.6, 5.4, 4.6, 14)
  tube(pag, burmaGold, 0, 52.8, 0, 0.32, 2.4, 8.8, 12)
  for (let i = 0; i < 6; i++) tube(pag, 0xb27c32, 0, 50 + i, 0, 2.45 - i * 0.32, 2.6 - i * 0.32, 0.28, 12)
  ring(pag, 0xffe484, 0, 54.5, 0, 1.45, 0.22, 6, 14).rotation.x = PI / 2
  oval(pag, 0xfff0a8, 0, 57.8, 0, 0.65, 1.15, 0.65, 8)

  addWaver(root, -1732, 67.2, -75, { coat: 0xd9862c, hat: 0xf4dca4, scale: 1.5, yaw: 1.5 }, wavers)
  add(
    'kek_lok_pagoda',
    '山巅万佛宝塔',
    '山河志',
    '向西飞往圣庙佛塔岛的山脊高处，寻找依山而建的红墙绿瓦丛林与高耸入云的三合一七层金顶宝塔。',
    '灵感取自槟城极乐寺万佛宝塔：底层中国八角飞檐亭、中层泰式白墙尖拱、顶层缅甸鎏金钟塔，尽显南洋多元交融。',
    -1760,
    104,
    -75,
  )

  // 2b. Giant Balinese Candi Bentar Split Gate (巨型善恶门) at (-1440, 24, 20) + Tanah Lot Sea Temple (-1225, 14, 225)
  const gate = group(staticArch, -1440, 24, 20)
  const andesite = 0x403e39
  const andesiteLight = 0x534f47
  const gateGold = 0xe8b444
  // Broad stone ceremonial plaza deeply grounded into headland slope (gap centered at z = 0 -> clear width = 52m!)
  finish(box(gate, 0x8c8276, 0, -5.6, 0, 52, 12.0, 108), 'stone')
  finish(box(gate, 0x6f685f, 0, 0.3, 0, 53.6, 0.9, 109.6), 'stone')
  for (const cx of [-24, 24]) {
    for (const cz of [-51, 51]) {
      finish(box(gate, andesiteLight, cx, 1.8, cz, 2.2, 2.4, 2.2), 'stone')
      finish(box(gate, 0xffd268, cx, 3.3, cz, 1.2, 1.4, 1.2), 'lit')
    }
  }
  // Two monumental mirror-image stepped Candi Bentar split halves at z = -34 and z = +34
  // Inner vertical sheer faces sit at z = ±26 => 52m wide, 54m tall fly-through ceremonial portal!
  for (const side of [-1, 1]) {
    const innerZ = side * 26
    finish(box(gate, andesite, 0, 0.82, side * 34, 20, 1.15, 19), 'stone')
    for (const face of [-1, 1]) {
      const statue = group(gate, 14 * face, 0.35, side * 34)
      statue.rotation.y = face * PI / 2
      finish(box(statue, andesiteLight, 0, 1.25, 0, 6, 2.5, 6), 'stone')
      tube(statue, andesite, 0, 5.4, 0, 1.45, 2.42, 6.2, 8)
      oval(statue, 0x79623f, 0, 8.1, 0, 2.23, 2.4, 1.42, 8)
      oval(statue, 0x907749, 0, 11.2, 0, 1.6, 1.87, 1.46, 8)
      tube(statue, 0x74603b, 0, 13.5, 0, 0.22, 1.86, 3.5, 7)
      for (const s of [-1, 1]) {
        rod(statue, 0x927449, 0.61, [s * 2, 8.9, 0], [s * 1.1, 7.2, 1.92])
        oval(statue, 0x312f26, s * 0.61, 11.48, 1.29, 0.33, 0.17, 0.23, 5)
      }
      tube(statue, 0xae8847, 0, 6, 1.95, 0.18, 0.32, 7, 7)
    }
    const tiers = 9
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1)
      const hStep = 6.0
      const wX = 16.5 * (1 - f * 0.62)
      const dZ = 16.0 * (1 - f * 0.68)
      // Align inner sheer cut edge flush at innerZ (true Candi Bentar split-mountain geometry!)
      const centerZ = innerZ + side * (dZ * 0.5)
      const col = i % 2 === 0 ? andesite : andesiteLight
      finish(box(gate, col, 0, 1.0 + i * hStep + hStep * 0.5, centerZ, wX, hStep * 0.96, dZ), 'stone')
      // Protruding korowelang cornice band & golden temple trim
      finish(box(gate, andesiteLight, 0, 1.0 + (i + 1) * hStep - 0.35, centerZ + side * 0.3, wX + 1.4, 0.72, dZ + 1.2), 'stone')
      const outer = innerZ + side * (dZ - 0.3)
      for (const face of [-1, 1]) {
        const x = face * (wX * 0.5 - 0.4)
        const y = 1 + i * hStep
        box(gate, andesite, x, y + 2.8, outer, 1.8, 5.6, 2.5)
        taperRod(gate, andesite, 1.5, 0.16, [x, y + 5, outer], [x, y + 9.4, outer + side * 2.6], 5)
        oval(gate, andesiteLight, x, y + 3.6, outer + side * 1.4, 1.27, 1.3, 1.52, 6)
      }
      if (i % 2 === 1) {
        box(gate, gateGold, 0, 1.0 + i * hStep + 2.6, innerZ + side * 0.15, wX * 0.65, 0.55, 0.4)
      }
    }
    // Soaring golden temple finial on each half-tower
    tube(gate, gateGold, 0, 58, innerZ + side * 2.4, 0.35, 1.65, 6.2, 6)
    for (const face of [-1, 1]) {
      finish(box(gate, andesite, 12 * face, 2, innerZ + side * 1.4, 1.9, 3.4, 1.9), 'stone')
      tube(gate, andesiteLight, 12 * face, 6.08, innerZ + side * 1.4, 0.22, 1.8, 1.1, 4)
    }
    // Glowing stone shrine lanterns flanking the base passage
    finish(box(gate, 0xffd268, 12, 4.6, innerZ + side * 1.4, 1.5, 2.2, 1.5), 'lit')
    finish(box(gate, 0xffd268, -12, 4.6, innerZ + side * 1.4, 1.5, 2.2, 1.5), 'lit')
  }

  // Tanah Lot Offshore Rock Sea Temple (巴厘海神庙) at (-1225, 14, 225)
  const tanah = group(staticArch, -1225, 14, 225)
  finish(box(tanah, andesite, 0, -0.8, 0, 32, 3.2, 28), 'stone')
  addMeruTower(tanah, 0, 0.8, 0, 9, 1.35)
  addMeruTower(tanah, -10.5, 0.8, -6.5, 5, 0.92)
  addMeruTower(tanah, 10.0, 0.8, 6.2, 3, 0.82)
  // Fractured basalt shelves. Each column reaches beneath the waterline.
  // Widen the upper ledges above the wave-cut notch, then bevel the crown.
  const crag=(x:number,z:number,r:number,top:number,seed:number)=>{
    const n=6+seed%4
    const vertices:number[]=[], indices:number[]=[], detail:number[]=[]
    const rings=[[1.12,-4],[1.05,.6],[.89,top*.33],[1.03,top*.55],[.95,top-.48],[.73,top]]
    for(const [k,[scale,h]] of rings.entries()){
      for(let j=0;j<n;j++){
        const a=tau*(j+.1*sin(j*14+seed))/n+seed
        const d=r*scale*(1+.14*sin(j*2.58+seed)+.045*cos(k*4+j*7))
        const u=x+d*cos(a)+h*.11, v=z+.84*d*sin(a)
        const y=h-14+Math.min(1,top*.16)*(.61*cos(a+seed)+.22*sin(3*a))
        vertices.push(u,y,v)
        detail.push(u+.34*y,v-.65*y,13)
        if(k){
          const lo=(k-1)*n+j,next=(k-1)*n+(j+1)%n
          indices.push(lo,lo+n,next,next,lo+n,next+n)
        }
      }
    }
    const start=(rings.length-1)*n
    for(let j=1;j<n-1;j++) indices.push(start,start+j+1,start+j)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('finish',new T.Float32BufferAttribute(detail,3))
    geo.setIndex(indices)
    const piece=mesh(tanah,geo.toNonIndexed(),[0x655e55,0x605953,0x514e4c,0x71695d][seed%4])
    piece.geometry.computeVertexNormals()
    geo.dispose()
  }
  for(let j=0;j<55;j++){
    const a=tau*j/55
    const spur=sin(3*a+.55)+.56*cos(5*a)+.33*sin(11*a)
    const radius=39+3*spur
    const high=9+2.9*cos(3*a)+1.3*sin(13*a)
    crag(radius*cos(a),radius*.89*sin(a),5.8+1.5*cos(j*4),high,j)
    if(j%2===0){
      crag(31*cos(a),27*sin(a),7.9,13.8+.88*sin(j*7),64+j)
      if(j%6) oval(tanah,0x425839,29*cos(a),.2+.72*sin(j*7),25*sin(a),3.5,1.3,2.6,9)
    }
    const run=2+Math.floor(1.4*spur+1)
    for(let k=0;k<run;k++){
      const d=radius+6+3.4*k+1.4*sin(j+k)
      crag(d*cos(a)+sin(k+j),d*.88*sin(a),4.5-.58*k,Math.max(1.8,high*.57-k*.96),130+6*j+k)
    }
  }
  const bale = group(tanah, 2, 0, -14.5)
  finish(box(bale, andesite, 0, -0.35, 0, 13.5, 2.4, 9.8), 'stone')
  for (const s of [-1, 1]) {
    box(bale, 0x462d21, 0, 1.55, s * 3.1, 10.6, 0.16, 0.16)
    box(bale, 0x462d21, s * 5.1, 1.55, 0, 0.16, 0.16, 6.2)
  }
  for (const x of [-5, 0, 5]) for (const z of [-3, 3]) tube(bale, 0x462d21, x, 3.1, z, 0.2, 0.26, 4.8, 6)
  tube(bale, 0x3d332c, 0, 7.2, 0, 1.6, 9.3, 4.1, 4).rotation.y = PI / 4
  tube(bale, gateGold, 0, 9.7, 0, 0.16, 0.48, 1.8, 6)
  // Miniature split gate welcoming ocean waves on rock edge
  for (const sz of [-4.2, 4.2]) {
    finish(box(tanah, andesiteLight, 14.5, 3.8, sz, 2.4, 7.6, 2.4), 'stone')
  }
  addPalmTree(tanah, -12, 0.4, 10, 0.85, 0.6)
  // Western Temple Stone Dock at (-1275, 3.4, -165) + Organic Coastal Pilgrim Town (non-grid, weathered roofs!)
  addOuterDock(staticArch, -1275, 3.4, -165, PI / 2, 0x864e3c)
  // Local +Z points out to sea. Keep a cross street aligned with the open
  // side of the customs house, independent of the island's compass bearing.
  function harbour(style:Style,x:number,z:number,yaw:number) {
    const at = (u:number,v:number) => [x+cos(yaw)*u-sin(yaw)*v,z-sin(yaw)*u-cos(yaw)*v] as const
    path(staticArch,...at(7,11),...at(7,style==='malay'?137:style==='flores'?39:40),11)
    // One broad forecourt for unloading rather than a strip of grass.
    path(staticArch,...at(-37,40),...at(37,40),13)
    for (const side of [-1,1]) {
      const [px,pz] = at(side*26,style==='flores'?33:40)
      const booth = group(staticArch,px,height(px,pz)+0.14,pz)
      booth.rotation.y=yaw
      for (const dx of [-3,3]) for (const dz of [-1.6,1.6])
        tube(booth,0x6a4632,dx,1.75,dz,0.11,0.17,3.5,6)
      finish(box(booth,0x8e623e,0,0.56,1,6.6,1.12,1.3),'wood')
      for (let i=-4;i<=4;i++) {
        box(booth,i%2 ? 0xebd7a3 : side===1 ? 0x407670 : 0xb8613e,
          i*0.85,3.55,0,0.86,0.16,4.55).rotation.x=0.15
        oval(booth,i%2 ? 0xe9a037 : 0x8fa040,i*0.63,1.36,1,0.36,0.37,0.44,5)
      }
      addPerson(booth,1,0,-0.44,{hat:0xefcc83,coat:0x306464})
    }
    if(style==='flores'){
      path(staticArch,44,1400,44,1462,6)
      // A low stone curb and shaded rest stops mark the climb to the village.
      for(const side of [-1,1]) {
        for(let i=0;i<8;i++){
          const x=44+side*3.18, z=1419+i*4
          const a=height(x,z), b=height(x,z+4)
          finish(box(staticArch,0x938474,x,(a+b)/2+.17,z+2,.44,.66,hypot(4,b-a)+.05),'stone')
            .rotation.x=-Math.atan2(b-a,4)
        }
        for(const z of [1426,1444]){
          const x=44+side*5.5
          addPalmTree(staticArch,x,height(x,z)-.3,z,.82,z)
          addPerson(staticArch,44+side*2.1,height(44,z)+.14,z,{coat:0x9b5030,hat:0xeee0a1})
        }
      }
      // A covered fish market frames the ferry approach without blocking it.
      for(const px of [100,114,143,157,169]){
        const pz=1355+sin(px)*.6, py=height(px,pz)
        const stall=group(staticArch,px,py,pz)
        for(const a of [-1,1]) for(const b of [-1,1])
          tube(stall,0x674331,a*4.6,2.1,b*2.8,.17,.24,4.8,7)
        pitchedRoof(group(stall,0,4.42,0),10,6,1.95,0xd6bc89,px%2?0x7e4635:0x415f60,.55,.57)
        finish(box(stall,0x784933,0,.65,-1.6,9,1.28,1.54),'wood')
        for(let k=-3;k<=3;k++)tube(stall,0xbd8d53,k*1.25,1.58,-1.6,.56,.41,.6,8)
        addPerson(stall,1,0,.12,{coat:0x417572,hat:0xedd59c})
      }
      for(const px of [89,118,138,176]){
        const pz=1333+2*sin(px)
        addPalmTree(staticArch,px,height(px,pz)-.24,pz,.94,px)
      }
      return
    }
    if (style==='malay') {
      // Three winding lanes fan out from the market. Measure each frontage
      // independently and reserve through routes to the fields before building.
      let seed=49276
      const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
      const lanes=[1308,1350,1393]
      const exits=[-119,-18,69]
      for (const [j,cx] of lanes.entries()) {
        const lane=(t:number)=>cx+4.1*sin(t/32+j*1.7)+1.7*cos(t/18-j)
        const start=-209+rand()*7, end=166-rand()*10
        for (let t=start;t<end;t+=8) {
          path(staticArch,lane(t),t,lane(t+8),t+8,j===1?11:9.5)
        }
        for (const side of [-1,1]) {
          let t=start+rand()*5
          while (t<end-9) {
            const span=10.6+rand()*3.8
            const pz=t+span/2
            t+=span
            if (exits.some(e=>abs(e-pz)<11) || (j===0 && side===-1 && abs(pz+25)<48)) continue
            const yaw=Math.atan((lane(pz+3)-lane(pz-3))/6)
            const offset=10.35+rand()*2.8
            const px=lane(pz)+side*offset
            const y=height(px,pz)
            if (y<4.7 || abs(height(px+5,pz)-height(px-5,pz))>0.72) continue
            if (rand()<0.047) {
              addPalmTree(staticArch,px,y,pz,1.13,pz)
              continue
            }
            const design=Math.floor(rand()*16)
            const turn=yaw+(side>0?PI:0)+(rand()-0.5)*0.33
            const size=0.82+rand()*0.2
            const width=Math.min(12.4,(span-2.25)/size)
            shops.place(staticArch,px,pz,turn,design,width,style,y,size)
            const steps=(5.1+Math.ceil((1.34+0.22*(design%4))/0.24)*0.29-1)*size
            const doorZ=pz-sin(turn)*steps
            path(staticArch,px+cos(turn)*steps,doorZ,lane(doorZ)+side*4.8,doorZ,1.9)
            if (rand()<0.38) {
              const ax=px-side*5.7, az=pz+span*0.32
              addPalmTree(staticArch,ax,height(ax,az)-0.2,az,0.62+rand()*0.38,turn)
            }
          }
        }
      }
      for (const exit of exits) {
        if (exit!==-18) path(staticArch,1305,exit,1405,exit,8)
        const endZ=exit===-18 ? creekZ(1464)-8 : exit+6
        path(staticArch,1401,exit,1423,exit,6)
        path(staticArch,1423,exit,1444,endZ,4)
        path(staticArch,1444,endZ,1464,endZ,3.2)
      }
      return
    }
    // The western landing is served by the hillside village lanes.
  }
  harbour('bali',-1275,-165,PI/2)
  path(staticArch,-1286,-172,-1286,-94)
  path(staticArch,-1286,-94,-1360,-65)
  path(staticArch,-1360,-65,-1392,20)
  path(staticArch,-1392,20,-1488,20,9)
  path(staticArch,-1488,20,-1560,-75)
  path(staticArch,-1560,-75,-1600,-75)
  for (let i=0;i<9;i++) {
    const x = -1285 - i*10, z = -88+3*i
    addPalmTree(staticArch,x,height(x,z)-0.3,z,1.05,i)
  }

  add(
    'split_gate',
    '巨型善恶门与海神庙',
    '山河志',
    '在西境圣庙佛塔岛东海岸岬角，寻找左右劈开、高耸对称的巨型火山岩善恶门，以及外海礁石上的多层梅鲁塔海神庙。',
    '巴厘岛经典的善恶门（Candi Bentar）与海神庙组合，两座镜像石塔间留出宽阔通道，驾机正中穿飞极具仪式感。',
    -1440,
    46,
    20,
  )

  // ==========================================================================
  // 3. EAST: Terraced Highlands & Malay Village — Rice Terraces, Waterfall & Village
  // ==========================================================================
  staticArch = districts[3]
  // Short blades give planted benches a textured silhouette at low altitude.
  // A single shared tuft is repeated along the same contours as the shader.
  const tuft = new T.BufferGeometry()
  const blades:number[] = []
  for (let i=0;i<6;i++) {
    const a = i*2.4
    const dx=cos(a), dz=sin(a)
    blades.push(-dz*0.12,-0.12,dx*0.12, dz*0.12,-0.12,-dx*0.12,
      dx*0.49,0.68+0.2*sin(i*1.7),dz*0.49)
  }
  tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  let riceData: BakedRiceData
  if (bakedRice) {
    riceData = bakedRice
  } else {
    const plots = new Map<number, Point[]>()
    for (let z = -188; z < 154; z += 1.08) {
      for (let x = 1430; x < 1830; x += .91) {
        if (farmMask(x, z) < 0.999 || streamDistance(x, z) < 5) continue
        const u = fieldCoordinate(x, z), n = Math.floor(u)
        if (u - n < 0.17 || u - n > 0.74) continue
        const maturity = sin(n * 2.3 + (z >= creekZ(x) ? 2 : 0))
        const key = Math.floor(x / 64) * 100 + Math.floor(z / 64)
        if (!plots.has(key)) plots.set(key, [])
        plots.get(key)!.push([x + .07 * sin(z * 32 + x), maturity, z + .06 * sin(x * 22)])
      }
    }
    const plotList = [...plots.values()]
    const total = plotList.reduce((n, p) => n + p.length, 0)
    const plotOffsets = new Uint32Array(plotList.length + 1)
    const xs = new Float32Array(total)
    const ys = new Float32Array(total)
    const zs = new Float32Array(total)
    const mats = new Float32Array(total)
    let off = 0
    for (let pi = 0; pi < plotList.length; pi++) {
      plotOffsets[pi] = off
      for (const [px, maturity, pz] of plotList[pi]) {
        xs[off] = px
        ys[off] = height(px, pz)
        zs[off] = pz
        mats[off] = maturity
        off++
      }
    }
    plotOffsets[plotList.length] = off
    riceData = { count: total, plotOffsets, x: xs, y: ys, z: zs, maturity: mats }
    riceCaptureHook?.(riceData)
  }

  // Keep a cheap canopy at altitude and grow panicles only on ripe benches.
  const plants = new T.InstancedMesh(tuft, new T.MeshStandardMaterial({
    flatShading: true, side: T.DoubleSide, roughness: .96,
  }), riceData.count)
  plants.name = 'rice-shoots'
  plants.receiveShadow = true
  plants.layers.set(detailLayer)
  root.add(plants)
  const ripe = plantGeometry('rice'), mat = plantMaterial(weather, 126)
  const matrix = new T.Matrix4(), tint = new T.Color(), size = new T.Vector3()
  const heads: T.InstancedMesh[] = []
  let index = 0
  const plotCount = riceData.plotOffsets.length - 1
  for (let pi = 0; pi < plotCount; pi++) {
    const start = riceData.plotOffsets[pi]
    const end = riceData.plotOffsets[pi + 1]
    const len = end - start
    const grain = new T.InstancedMesh(ripe, mat, len)
    grain.name = 'rice-panicles'
    grain.receiveShadow = true
    grain.layers.set(detailLayer)
    grain.count = 0
    for (let k = start; k < end; k++) {
      const px = riceData.x[k], py = riceData.y[k], pz = riceData.z[k], maturity = riceData.maturity[k]
      const scale = .89 + .13 * sin(index * 3.07) + .38 * maturity
      matrix.makeRotationY(index * 2.4).scale(size.set(.86, scale, .86))
      matrix.setPosition(px, py, pz)
      plants.setMatrixAt(index, matrix)
      plants.setColorAt(index++, tint.setHex(maturity < -.32 ? 0x7abb44 : maturity < .35 ? 0x97bc37 : 0xd5b544))
      if (maturity > .12) grain.setMatrixAt(grain.count++, matrix)
    }
    if (grain.count) {
      grain.computeBoundingSphere()
      grain.visible = false
      root.add(grain)
      heads.push(grain)
    }
  }
  function updateRice(eye:T.Vector3) {
    for(const batch of heads) batch.visible=batch.boundingSphere!.distanceToPoint(eye)<126
  }

  // Small groups of palms mark the outside bends. Keep open views up the creek.
  for (let z=-180;z<150;z+=13) {
    for (let x=1440;x<1835;x+=3) {
      const u=fieldCoordinate(x,z)
      if (Math.abs(u-Math.round(u)-0.06)>0.052 || farmMask(x,z)<0.95 ||
          streamDistance(x,z)<11 || sin(x*0.47+z*1.76)<0.91) continue
      addPalmTree(staticArch,x,height(x,z)-0.35,z,0.67+0.21*cos(x),z)
    }
  }
  // Bamboo footbridges link the two halves of the valley.
  for (const x of [1464,1578,1682]) {
    const z=creekZ(x)
    const y=Math.max(height(x,z-7),height(x,z+7),height(x,z))+0.48
    const deck=group(staticArch,x,y,z)
    for (let j=-12;j<=12;j++) {
      finish(box(deck, j%2 ? 0x986439 : 0xb4814d,0,0.38*(1-(j/12)**2),j*0.65,
        2.8,0.24,0.63),'wood')
    }
    for (const side of [-1,1]) {
      for (const dz of [-7,-3.5,0,3.5,7]) {
        const base=height(x+side*1.24,z+dz)-y
        tube(deck,0x624129,side*1.24,(base+1.36)/2,dz,0.11,0.15,2.1-base,5)
      }
      rod(deck,0xc29b60,0.09,[side*1.24,1.45,-7],[side*1.24,1.45,7])
    }
  }
  // Thatched Subak farmer watch huts (Bale) with carved stone base & timber railing
  for (const [bx, bz] of [
    [1510, -75],
    [1645, 55],
    [1720, -95],
  ]) {
    const by = height(bx, bz)
    const hut = group(staticArch, bx, by, bz)
    finish(box(hut, 0x8f8578, 0, -0.4, 0, 7.2, 2.0, 7.2), 'stone')
    for (const sx of [-2.4, 2.4]) for (const sz of [-2.4, 2.4]) tube(hut, 0x6b4424, sx, 2.3, sz, 0.2, 0.22, 4.6, 5)
    finish(box(hut, 0x9b6b3a, 0, 1.0, 0, 6.2, 0.35, 6.2), 'wood')
    for (const s of [-1, 1]) {
      box(hut, 0x5c3a20, 0, 1.95, s * 2.55, 5.2, 0.12, 0.12)
      box(hut, 0x5c3a20, s * 2.55, 1.95, 0, 0.12, 0.12, 5.2)
    }
    const r1 = tube(hut, 0x7c5e3a, 0, 4.9, 0, 1.6, 4.8, 1.9, 4)
    r1.rotation.y = PI / 4
    const r2 = tube(hut, 0x9e7a48, 0, 6.4, 0, 0.18, 2.3, 1.8, 4)
    r2.rotation.y = PI / 4
    finish(box(hut, 0xffd268, 0, 2.6, 0, 0.65, 0.85, 0.65), 'lit')
  }
  // Two rotating traditional bamboo irrigation waterwheels tucked along the terrace stream
  const waterwheels: T.Group[] = []
  for (const [wx, wz] of [
    [1495, 5],
    [1618, -8],
  ]) {
    const wy = height(wx, wz)
    const stand = group(staticArch, wx, wy, wz)
    for (const sz of [-1.4, 1.4]) {
      taperRod(stand, 0x5c3a20, 0.22, 0.16, [-1.5, -0.8, sz], [0, 3.6, sz], 5)
      taperRod(stand, 0x5c3a20, 0.22, 0.16, [1.5, -0.8, sz], [0, 3.6, sz], 5)
    }
    const wheel = group(root, wx, wy + 3.4, wz)
    const rim = new T.Mesh(new T.TorusGeometry(3.2, 0.14, 5, 16), new T.MeshStandardMaterial({ color: 0x8f6b3e, flatShading: true }))
    wheel.add(rim)
    for (let sp = 0; sp < 10; sp++) {
      const a = (sp * tau) / 10
      const spoke = box(wheel, 0x7c552b, 0, 0, 0, 6.3, 0.12, 0.12)
      spoke.rotation.z = a
      const bucket = box(wheel, 0xb88c4a, cos(a) * 3.15, sin(a) * 3.15, 0.45, 0.38, 0.38, 1.1)
      bucket.rotation.z = a
    }
    waterwheels.push(wheel)
  }

  // Drape the cascades over the actual cliff rather than burying a vertical
  // water plane inside the bluff. Mist is local to the foot of the cascade.
  for (let i=0;i<7;i++) {
    const left:Point[] = [], right:Point[] = []
    for (let x=1770;x<=1885;x+=1.25) {
      const z = -125 + (i-3)*(1.1+0.46*cos(x/8)) + 2*sin(x/11) + 0.4*sin(i+x/4)
      const w = 0.48+0.65*(1+sin(x*0.29+i))
      left.push([x,height(x,z)+0.36,z])
      right.push([x,height(x,z+w)+0.36,z+w])
    }
    ribbon(staticArch,[0x659792,0xa6ccbc,0x8fc3bb][i%3],left,right,'water')
  }
  for (let i=0;i<38;i++) {
    const x=1772+sin(i*1.8)*(3+i%6), z=-125+cos(i*1.8)*(4+i%5)
    oval(staticArch,i%2?0x536256:0x696958,x,height(x,z)-0.18,z,1.2,0.63,1.5,6)
  }

  // East River-Mouth Junk Dock at (1265, 3.4, -25) + Organic Curved Riverside Trading Village
  addOuterDock(staticArch, 1265, 3.4, -25, -PI / 2, 0x864e3c)
  harbour('malay',1265,-25,-PI/2)

  add(
    'rice_terraces',
    '镜面水田梯田',
    '山河志',
    '向东飞抵梯田甘榜岛中央山谷，俯瞰沿等高线层层盘旋的反光水田梯田与深谷热带瀑布。',
    '雨水沿山渠流入稻田，天光云影倒映在层层碧绿田埂间，东侧雨林悬崖更有白练飞瀑倾泻。',
    1620,
    34,
    -15,
  )

  // 3b. Malay ridge village (马来长脊木屋村) at (1760, 46, 195)
  const hv = group(staticArch, 1760, 46, 195)
  finish(box(hv, 0xb8a68a, 0, -6.5, 0, 148, 14.0, 108), 'stone')
  finish(box(hv, 0x8d7e69, 0, 0.2, 0, 150, 0.8, 110), 'stone')
  // Awnings, carved posts and rice drying racks along the village green.
  for (const side of [-1,1]) for (let i=0;i<4;i++) {
    const rack = group(hv,side*(25+i*10),0.6,9)
    for (const dx of [-3,3]) {
      tube(rack,0x543523,dx,1.45,0,0.14,0.18,3,6)
      tube(rack,0xbd733c,dx,2.6,0,0.16,0.17,0.38,6)
    }
    rod(rack,0x754426,0.14,[-3.3,2.5,0],[3.3,2.5,0])
    for (let j=-3;j<=3;j++) tube(rack,0xd5a44e,j*0.76,1.92,0,0.16,0.48,1.35,6)
  }
  // The village hall and its flanking houses face a common drying court.
  for (let i=-3;i<=3;i++) {
    const scale = i===0 ? 2.25 : 1.36+0.18*cos(i*3.9)
    shops.place(staticArch,1760+i*20,226+3*sin(i*2.1),PI/2+0.11*sin(i),i+9,10,'malay',46.56,scale)
  }
  for (let i=0;i<10;i++) {
    const x=1697+i*14
    shops.place(staticArch,x,154+2*sin(i*1.9),-PI/2+0.13*cos(i),i*3,10,'malay',46.56,1.11+0.12*sin(i*1.2))
    if (i!==4 && i!==5) shops.place(staticArch,x+1,187+2*cos(i),PI/2+0.15*sin(i*2),i*5+1,10,'malay',46.56,1.07+0.13*cos(i*1.66))
  }
  finish(box(hv,0xc6b295,0,0.57,-24,142,0.13,16),'stone')
  finish(box(hv,0xc6b295,0,0.57,2,12,0.13,38),'stone')
  addWaver(root, 1760, 47.0, 195 + 6, { coat: 0x8f2c1f, hat: 0xf4cf70, scale: 1.5, yaw: PI }, wavers)
  addPerson(hv, -12, 1.0, 4, { coat: 0x26746e, hat: 0xf2e2bc, scale: 1.45, yaw: 0.8 })
  add(
    'horn_village',
    '马来长脊木屋村',
    '山河志',
    '在东境梯田南侧的山脊台地上，寻找两列高脚木屋和晒谷场后方的长脊会堂。',
    '村落取材于马来西亚森美兰，架空的木楼沿街铺开，长屋脊下是通风的前廊和雕花山墙。',
    1760,
    64,
    195,
  )

  // ==========================================================================
  // 4. SOUTH: Tricolor Volcano Island — Kelimutu Lakes, Bromo Cone & Padar Bays
  // ==========================================================================
  staticArch = districts[4]
  // Leave the high crater rims uninhabited.
  for (const [lx,lz,r] of ch3VolcanoLakes) {
    for (let i=0;i<92;i++) {
      const angle = i*2.4
      const radius = r*(1.04+0.14*sin(i*7.1))
      const x = lx+radius*cos(angle), z = lz+radius*sin(angle)
      const y = height(x,z)
      if (y<86) continue
      const stone = new T.Mesh(new T.IcosahedronGeometry(1,0),
        new T.MeshBasicMaterial({color:[0x736155,0x938071,0x544949][i%3]}))
      stone.position.set(x,y-0.65,z)
      stone.scale.set(1.2+0.8*sin(i),1.5+cos(i),2.2+sin(i))
      stone.rotation.y = angle
      staticArch.add(stone)
    }
  }
  // Mount Bromo Smoking Cinder Cone Steam Plume at (-245, 70, 1525)
  const bromoSteam = plume('bromoSteam', 14, 13, 0xf6f3ee, 0.59)
  root.add(bromoSteam)

  add(
    'tricolor_lakes',
    '克里穆图三色湖',
    '山河志',
    '向南爬升至三色火山岛峰顶，俯瞰三座相邻火口中分别呈现青蓝、翠绿与赭红三色的奇观湖泊。',
    '取材自印尼弗洛勒斯岛克里穆图三色火口湖，西侧紧邻腾起淡淡白烟的布罗莫火山锥与上升地热气流。',
    0,
    84,
    1825,
  )

  // South Volcano Bay Ferry Dock at (135, 3.4, 1305) + Organic Curved Coastal Volcano Fishing Village
  addOuterDock(staticArch, 135, 3.4, 1305, PI, 0x52656e)
  harbour('flores',135,1305,PI)

  add(
    'volcano_bay',
    '帕达尔三色海湾',
    '山河志',
    '在南境三色火山岛东北岬角，寻找细长山脊分隔出的白沙、粉红珊瑚沙与黑火山沙三色新月海湾。',
    '灵感取自印尼科莫多帕达尔岛，陡峭火山山脊两侧环抱着三处截然不同色泽的热带新月海湾与海峡轮渡码头。',
    265,
    32,
    1495,
  )

  // ==========================================================================
  // 5. HIGH ALTITUDE (225m+): Monsoon Folk Sky Realm (季风云海 · 写实民俗)
  // ==========================================================================
  // 5a. Bagan-Inspired Sunrise Hot Air Balloon Flotilla (云海热气球编队) at (-210, 246, 340)
  const balloonSpecs: [number, number, number, number, number, number][] = [
    // [dx, dy, dz, scale, colorA, colorB]
    [0, 0, 0, 1.35, 0xc83226, 0xf2c248], // Lead Burmese crimson & gold balloon (airmail target!)
    [-46, -10, -28, 1.05, 0x266c8a, 0xf6e6c2],
    [44, 12, -32, 1.12, 0xd87c2a, 0xffe49c],
    [-38, 16, 42, 0.96, 0x287c68, 0xf2c852],
    [52, -8, 38, 1.02, 0x9c3248, 0xf6d88c],
    [-12, 22, -56, 0.92, 0x3b4d82, 0xf4b84a],
    [18, -16, 62, 0.98, 0xb84c28, 0xf8ebd0],
  ]
  const balloons: { g: T.Group; burner: T.Mesh; baseY: number; phase: number }[] = []
  balloonSpecs.forEach(([dx, dy, dz, sc, colA, colB], idx) => {
    const bg = group(root, -210 + dx, 246 + dy, 340 + dz)
    bg.scale.setScalar(sc)
    const body = group(bg)
    // Striped teardrop balloon envelope using alternating faceted gores
    oval(body, colA, 0, 10.5, 0, 7.6, 9.2, 7.6, 12)
    ring(body, colB, 0, 11.2, 0, 7.55, 0.72, 6, 14).rotation.x = PI / 2
    ring(body, colB, 0, 7.6, 0, 6.25, 0.58, 6, 14).rotation.x = PI / 2
    tube(body, colB, 0, 2.2, 0, 3.6, 2.0, 3.4, 10)
    // Suspension ropes + woven rattan passenger basket
    for (const sx of [-1.4, 1.4]) {
      for (const sz of [-1.4, 1.4]) {
        rod(body, 0x4b3622, 0.07, [sx * 1.1, 0.6, sz * 1.1], [sx, -2.6, sz])
      }
    }
    finish(box(body, 0x9c6c3c, 0, -4.1, 0, 3.2, 2.8, 3.2), 'wood')
    const bakedBalloon = bake(body, arch)
    bakedBalloon.castShadow = bakedBalloon.receiveShadow = true
    // Pulsing warm burner flame visible beneath the balloon throat!
    const burner = new T.Mesh(
      new T.ConeGeometry(0.95, 2.4, 7),
      new T.MeshBasicMaterial({ color: 0xffb838, transparent: true, opacity: 0.85 }),
    )
    burner.position.set(0, -0.4, 0)
    bg.add(burner)
    balloons.push({ g: bg, burner, baseY: 246 + dy, phase: idx * 1.15 })
  })
  add(
    'monsoon_balloons',
    '云海热气球编队',
    '山河志',
    '借火山地热或海峡上升气流爬升至 225 米以上的季风云海，在西南云端寻找成群漂浮的彩色热气球。',
    '灵感取自缅甸蒲甘晨雾热气球盛景，七座竹藤吊篮热气球在赤道暖风中缓缓浮沉，近距离掠过时喷火致意。',
    -210,
    252,
    340,
  )

  // 5b. Giant Traditional Balinese Dragon Kite & Malay Wau Bulan Moon Kites (季风巨龙风筝阵) at (270, 250, -240)
  const kiteRoot = group(root, 270, 250, -240)
  // Central colossal Balinese Janggan Dragon Kite (巴厘巨龙风筝)
  const dragonHead = group(kiteRoot)
  const dhStatic = group(dragonHead)
  // Broad crimson/gold/black bamboo kite wings + carved golden dragon head crest
  box(dhStatic, 0xc82c22, 0, 0, 0, 22, 0.35, 11)
  box(dhStatic, 0xf2c244, 0, 0.22, 0, 18, 0.25, 4.2)
  box(dhStatic, 0x222226, 0, 0.22, 3.6, 20, 0.22, 2.2)
  box(dhStatic, 0x222226, 0, 0.22, -3.6, 20, 0.22, 2.2)
  oval(dhStatic, 0xe8b442, 0, 1.4, -7.2, 2.6, 2.2, 3.6, 8)
  oval(dhStatic, 0xc82c22, 0, 3.2, -6.2, 1.2, 2.1, 1.5, 6)
  const bakedDragonKite = bake(dhStatic)
  bakedDragonKite.castShadow = bakedDragonKite.receiveShadow = true
  dragonHead.rotation.x = 0.32
  // 14 undulating segmented cloth tail banners trailing 56m behind the dragon kite!
  const dragonTail: T.Mesh[] = []
  const tailCols = [0xc82c22, 0xf2c244, 0xf8f4ec, 0x242428]
  for (let i = 0; i < 14; i++) {
    const seg = new T.Mesh(
      new T.BoxGeometry(5.6 * (1 - i * 0.045), 0.2, 3.8),
      new T.MeshStandardMaterial({ color: tailCols[i % tailCols.length], flatShading: true }),
    )
    seg.position.set(0, -i * 1.1, 8 + i * 4.1)
    kiteRoot.add(seg)
    dragonTail.push(seg)
  }

  // Four Malaysian Wau Bulan Moon Kites (马来月亮风筝) soaring alongside the dragon kite!
  const wauSpecs: [number, number, number, number, number][] = [
    [-38, 12, -16, 0x26928a, 0xf2c244],
    [40, 8, -22, 0xd8462c, 0xffe494],
    [-28, -14, 28, 0x286492, 0xf6e6c2],
    [34, 16, 24, 0x3b8a54, 0xf2c244],
  ]
  const wauKites: { g: T.Group; bx: number; by: number; bz: number; phase: number }[] = []
  wauSpecs.forEach(([wx, wy, wz, cA, cB], idx) => {
    const wg = group(kiteRoot, wx, wy, wz)
    const ws = group(wg)
    // Upper arched kite wings + signature broad lower crescent moon tail (Wau Bulan)
    oval(ws, cA, 0, 0, -2.2, 8.8, 0.28, 3.6, 10)
    oval(ws, cB, 0, 0.16, -2.2, 5.2, 0.22, 1.8, 8)
    box(ws, cB, 0, 0, 1.2, 1.6, 0.26, 4.8)
    // Lower crescent moon tail
    const moon = new T.Shape()
    moon.absarc(0, 0, 5.8, PI * 0.15, PI * 0.85, false)
    moon.absarc(0, 1.8, 4.4, PI * 0.85, PI * 0.15, true)
    moon.closePath()
    const mm = extrude(ws, cA, moon, 0.24, 0, 0, 0, 5.6)
    mm.rotation.x = PI / 2
    const bakedWau = bake(ws)
    bakedWau.castShadow = bakedWau.receiveShadow = true
    wg.rotation.x = 0.42
    wauKites.push({ g: wg, bx: wx, by: wy, bz: wz, phase: idx * 1.4 })
  })
  add(
    'giant_kites',
    '季风巨龙风筝阵',
    '万物志',
    '攀升至 225 米以上东北云海，在季风强流中寻找飘展数十米长尾的巴厘巨龙风筝与马来月亮风筝。',
    '取材自巴厘岛季风风筝节的巨龙风筝（Janggan）与马来西亚传统月亮风筝（Wau Bulan），在百米高空随风起伏。',
    270,
    252,
    -240,
  )

  // ==========================================================================
  // 6. Ambient Tropical Sea Gulls & Migrating Hornbill Flocks (for 3D bird calls)
  // ==========================================================================
  const gullCenters: [number, number, number][] = [
    [50, 32, 35],
    [120, 26, 220],
    [-10, 44, -1580],
    [250, 36, 1480],
  ]
  const hornbillCenters: [number, number, number][] = [
    [1680, 74, -40],
    [-1650, 88, -30],
    [80, 236, -60],
  ]
  const gulls = tropicalFlock(root, 'gull', gullCenters, height)
  const hornbills = tropicalFlock(root, 'hornbill', hornbillCenters, height)
  const flocks: Flocks = { gulls: gulls.calls, woodland: hornbills.calls }

  for (const {x,z,y,style} of hamlets) {
    if (style === 'flores') {
      const area = districts[4]
      // Face a break in the ring towards the shared village lane.
      const court=x-42
      for(let i=0;i<7;i++){
        const angle=tau*(i+.5)/7+PI/2
        const dx=sin(angle),dz=cos(angle)
        coneHouse(area,court+dx*26,y,z+dz*26,angle+PI)
        path(area,court+dx*9,z+dz*9,court+dx*18,z+dz*18,2.45)
      }
      finish(tube(area,0x93806a,court,y+.05,z,10,10,.32,32),'stone')
      path(area,court+9,z,x+81,z,7)
      for (const side of [-1,1]) for (let j=0;j<4;j++){
        const px=x+17+j*18, pz=z+side*(20+1.5*sin(j*3.8))
        const house=addTongkonan(area,px,y,pz,side===1?PI:0,.82)
        // The entrance stair runs beside the ridge-prop, not through it.
        for(let step=0;step<17;step++)
          box(house,0x80553c,1.46,4.1-step*.25,5.89+step*.32,1.83,.26,.39)
        path(area,px-side*1.2,z+side*3,px-side*1.2,pz-side*9,2.7)
        addPalmTree(area,px-7,y,z+side*9,.81,j+side)
        addPerson(area,px+2,y+.16,z+side*4,{coat:0x935331,hat:0xecc572})
      }
    }
  }
  for(const site of quarters)buildQuarter(districts[site.region],shops,site)
  shops.build()
  for (const district of districts) shops.bakeDistrict(district)

  const dynamicMailTargets = new Map<string, T.Vector3>([['ch3_pinisi_mail', pinisiItem.point]])

  const dummy = new T.Object3D()

  function animate(t: number, daylight: number, planePos?: T.Vector3, mist=0) {
    portCtrl.animate(t, daylight, mist)
    fleet.animate(t)

    // Keep moving ship Subject & AirMail coordinates synchronized every frame
    pinisiItem.point.set(fleet.pinisi.position.x, 12, fleet.pinisi.position.z)
    junkItem.point.set(fleet.junk.position.x, 12, fleet.junk.position.z)

    // 1. Rotating bamboo terrace waterwheels
    for (const w of waterwheels) w.rotation.z = -t * 0.55
    // 2. Mount Bromo rising geothermal volcanic steam plume
    for (let i = 0; i < 14; i++) {
      const f = (t * 0.08 + i / 14) % 1
      dummy.position.set(
        -245 + sin(t * 0.4 + i * 1.7) * (6 + f * 24) + f * 38,
        70 + f * 125,
        1525 + cos(t * 0.35 + i * 1.3) * (6 + f * 22),
      )
      dummy.scale.setScalar(0.8 + f * 2.4)
      dummy.rotation.set(t * 0.2 + i, t * 0.3, 0)
      dummy.updateMatrix()
      bromoSteam.age.setX(i, f)
      bromoSteam.setMatrixAt(i, dummy.matrix)
    }
    bromoSteam.age.needsUpdate = true
    bromoSteam.instanceMatrix.needsUpdate = true

    // 3. Bagan Sunrise Hot Air Balloons gentle vertical drift & burner flare on flyby
    for (const b of balloons) {
      b.g.position.y = b.baseY + sin(t * 0.42 + b.phase) * 3.8
      b.g.rotation.y = sin(t * 0.18 + b.phase) * 0.25
      const near = planePos ? Math.max(0, 1 - planePos.distanceTo(b.g.position) / 160) : 0
      const pulse = 0.72 + 0.32 * sin(t * 3.4 + b.phase * 2) + near * 0.9
      b.burner.scale.set(0.8 + near * 0.4, pulse, 0.8 + near * 0.4)
    }

    // 4. Giant Balinese Dragon Kite & Malay Wau Bulan soaring undulation
    dragonHead.position.y = sin(t * 1.15) * 2.2
    dragonHead.rotation.z = sin(t * 0.85) * 0.14
    for (let i = 0; i < dragonTail.length; i++) {
      const seg = dragonTail[i]
      seg.position.x = sin(t * 1.7 - i * 0.48) * (1.2 + i * 0.42)
      seg.position.y = -i * 1.05 + cos(t * 1.4 - i * 0.42) * (0.9 + i * 0.22)
      seg.rotation.z = sin(t * 1.7 - i * 0.48) * 0.22
    }
    for (const wk of wauKites) {
      wk.g.position.y = wk.by + sin(t * 0.95 + wk.phase) * 3.2
      wk.g.rotation.z = sin(t * 0.75 + wk.phase) * 0.18
    }

    gulls.animate(t)
    hornbills.animate(t)
  }

  return {
    items,
    flocks,
    updateRice,
    updateDetail: shops.updateDetail,
    forReflectionDetail: shops.forReflection,
    wakeBoats: fleet.wakeBoats,
    dynamicMailTargets,
    animate,
  }
}
