import { locomotive, tender, coach } from './chapter2_train'
import { mirrorRoads } from './roads'
import { buildSprings } from './chapter2_springs'
import * as T from 'three'
import { group, box, oval, tube, rod, taperRod, ring, lathe, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'
import { addPerson, addWaver, type Waver } from './people'
import { addPalmTree } from './trees'
import { junction, islandZ, railY, railPoint, trainDistance } from './chapter2_line'
import { buildRailway, placeCar, saltFreight } from './chapter2_rail'
import { buildPort, portTower, saltworks } from './chapter2_port'
import { addTerrainTrail } from './trails'
import type { Subject } from './world'

const { sin, cos, PI } = Math

export function buildChapter2Landmarks(
  scene: T.Scene,
  arch: T.MeshStandardMaterial,
  foliage: T.MeshStandardMaterial,
  height: (x: number, z: number) => number,
  wavers: Waver[],
) {
  const root = group(scene)
  const staticArch = group(root)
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

  const wood = 0x6f3e24,
    woodLight = 0x9b643a,
    plaster = 0xfff0d4,
    cream = 0xfff5de,
    ochre = 0xf4cfa0,
    tile = 0xc33d24,
    tileDark = 0x992c19,
    copper = 0x3b8f82,
    brass = 0xe6a84c,
    iron = 0x2a3942,
    stone = 0xd2c2a8,
    stoneLight = 0xebe0ca,
    sandstone = 0xd68952,
    sandDark = 0xb36438,
    sandWarm = 0xe8a866,
    jade = 0x2c8c8a,
    gold = 0xf6c953,
    coral = 0xff7f8a

  // ==========================================================================
  // 0. Core Transport & Harbor Infrastructure (preserved verbatim for timetable tests)
  // ==========================================================================
  buildRailway(root, arch, height)
  const animateFreight = saltFreight(root)
  const animatePort = buildPort(root, arch, height)
  saltworks(staticArch)

  // ==========================================================================
  // 1. Middle Eastern Domed Clocktower Water Station (中东风钟楼水站) at (junction, railY, islandZ)
  // ==========================================================================
  const stX = junction,
    stZ = islandZ
  const stCobalt = 0x1b5c88
  const stTurq = 0x269298
  const stSand = 0xf4dcb4
  const stWarm = 0xe7c38e
  const station = group(staticArch, stX, railY, stZ)
  station.rotation.y = -PI / 2
  finish(box(station, stone, 7.6, 0, 0, 9, 2.35, 86), 'stone')
  finish(box(station, stone, -9.3, -0.5, 0, 12.4, 2.8, 42), 'stone')
  finish(box(station, stoneLight, -9.3, 1.0, 0, 12.8, 0.36, 42.8), 'stone')
  // Ornate Hejaz / Samarkand sandstone waiting hall with crenellated parapet, cobalt Pishtaq & 3 glazed domes!
  finish(box(station, stSand, -11.4, 4.9, 0, 7.8, 7.6, 32), 'plaster')
  finish(box(station, stWarm, -11.4, 9.0, 0, 8.4, 0.65, 32.8), 'stone')
  finish(box(station, stoneLight, -11.4, 1.4, 0, 8.2, 1.2, 32.6), 'stone')
  for (let m = -7; m <= 7; m++) {
    box(station, stWarm, -7.45, 9.65, m * 2.15, 0.55, 0.9, 1.15)
    box(station, stWarm, -15.35, 9.65, m * 2.15, 0.55, 0.9, 1.15)
  }
  // Lapis-cobalt tiled Pishtaq entrance portal facing the platform
  finish(box(station, stSand, -7.4, 5.8, 4.5, 1.2, 9.6, 8.4), 'plaster')
  finish(box(station, stCobalt, -6.78, 5.9, 4.5, 0.25, 8.4, 7.0), 'stone')
  box(station, iron, -6.68, 4.1, 4.5, 0.26, 4.6, 3.8)
  oval(station, iron, -6.68, 6.4, 4.5, 0.26, 1.5, 1.9, 10)
  finish(box(station, 0xffd268, -6.6, 3.8, 4.5, 0.16, 3.6, 2.8), 'lit')
  // Glazed Persian turquoise central dome + twin flanking cupolas crowning the waiting hall!
  for (const [dz, r, h, col] of [
    [4.5, 3.6, 3.4, stTurq],
    [12.4, 2.2, 2.1, stCobalt],
    [-12.2, 2.2, 2.1, stCobalt],
  ]) {
    finish(tube(station, stCobalt, -11.4, 10.1, dz, r * 0.92, r * 0.96, 1.8, 10), 'stone')
    oval(station, col, -11.4, 11.2 + h * 0.42, dz, r, h, r, 14)
    oval(station, gold, -11.4, 11.5 + h * 1.4, dz, 0.34, 0.85, 0.34, 6)
  }
  // Vintage wooden luggage trolley with brass handle & spice crates on platform
  box(station, wood, -4.6, 1.75, 12.2, 1.4, 0.25, 2.6)
  box(station, tile, -4.6, 2.3, 11.8, 1.0, 0.8, 1.1)
  box(station, stCobalt, -4.55, 2.25, 12.85, 0.9, 0.7, 0.85)
  // Cobalt-framed pointed-arch glowing windows along both waiting-hall facades
  for (let k = -2; k <= 2; k++) {
    const wz = k * 5.6
    if (Math.abs(wz - 4.5) > 3.2) {
      box(station, stCobalt, -7.42, 4.9, wz, 0.26, 3.1, 2.35)
      oval(station, stCobalt, -7.42, 6.45, wz, 0.24, 0.85, 1.15, 8)
      finish(box(station, 0xffd268, -7.32, 4.8, wz, 0.16, 2.4, 1.75), 'lit')
    }
    box(station, stCobalt, -15.38, 4.9, wz, 0.26, 3.1, 2.35)
    finish(box(station, 0xffd268, -15.48, 4.8, wz, 0.16, 2.4, 1.75), 'lit')
    box(station, wood, -5.8, 1.5, k * 6.4, 1.1, 0.55, 2.6)
    tube(station, stWarm, -7.1, 5.2, k * 6.4, 0.2, 0.24, 8.2, 8)
  }
  for (const bz of [-16, 0, 16]) tube(station, iron, -15.2, 1.5, bz, 0.42, 0.48, 1.1, 8)
  // Arched turquoise-and-brass train shed canopy spanning cleanly over the tracks
  for (const side of [-1, 1]) {
    finish(box(station, stTurq, side * 4.2, 12.4, 0, 9.1, 0.75, 38), 'tile').rotation.z = -side * 0.3
    box(station, gold, side * 8.1, 11.0, 0, 0.36, 0.42, 38.4)
    for (const k of [-17, -8, 0, 8, 17]) {
      tube(station, stWarm, side * 6.2, 6.3, k, 0.22, 0.3, 10.5, 8)
      rod(station, brass, 0.18, [side * 6.2, 10, k], [0, 13.3, k])
    }
  }
  box(station, gold, 0, 13.8, 0, 0.55, 0.55, 38.4)
  // Grand Middle Eastern Minaret Clocktower (sandstone shaft + cobalt mosaic collars + sherefe balcony + onion dome!)
  finish(box(station, stWarm, -13.6, 4.8, -6, 10.4, 9.2, 10.4), 'stone')
  finish(box(station, stSand, -13.6, 16.8, -6, 9.0, 22, 9.0), 'plaster')
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      finish(box(station, stoneLight, -13.6 + sx * 4.5, 16.8, -6 + sz * 4.5, 1.05, 22.4, 1.05), 'stone')
    }
  }
  finish(box(station, stCobalt, -13.6, 15.6, -6, 9.35, 1.35, 9.35), 'stone')
  finish(box(station, stWarm, -13.6, 27.9, -6, 11.4, 1.45, 11.4), 'stone')
  ring(station, gold, -13.6, 28.85, -6, 5.5, 0.26, 6, 16).rotation.x = PI / 2
  // Open arched glowing lantern gallery beneath the ribbed turquoise-cobalt onion dome!
  for (const sx of [-3.3, 3.3])
    for (const sz of [-3.3, 3.3])
      finish(box(station, stSand, -13.6 + sx, 30.9, -6 + sz, 1.15, 4.6, 1.15), 'stone')
  finish(tube(station, 0xffd268, -13.6, 30.8, -6, 2.3, 2.3, 3.8, 8), 'lit')
  finish(tube(station, stCobalt, -13.6, 33.8, -6, 4.2, 4.4, 1.6, 12), 'stone')
  oval(station, stTurq, -13.6, 37.8, -6, 5.2, 4.8, 5.2, 16)
  oval(station, stCobalt, -13.6, 38.9, -6, 4.2, 4.1, 4.2, 14)
  for (let r = 0; r < 6; r++) {
    const rib = group(station, -13.6, 37.8, -6)
    rib.rotation.y = (r * tau) / 6
    ring(rib, gold, 0, 0, 0, 5.05, 0.16, 6, 18).scale.set(1.03, 0.94, 1.03)
  }
  tube(station, gold, -13.6, 43.2, -6, 0.22, 0.55, 2.8, 8)
  oval(station, gold, -13.6, 44.5, -6, 0.58, 1.1, 0.58, 8)
  for (let k = 0; k < 4; k++) {
    const face = group(station, -13.6, 22.8, -6)
    face.rotation.y = (k * PI) / 2
    box(face, stCobalt, 0, 0, 4.46, 6.6, 6.8, 0.24)
    tube(face, gold, 0, 0, 4.6, 3.05, 3.05, 0.28, 20).rotation.x = PI / 2
    tube(face, cream, 0, 0, 4.72, 2.65, 2.65, 0.16, 20).rotation.x = PI / 2
    for (let h = 0; h < 12; h++) {
      const ha = (h * tau) / 12
      box(face, iron, sin(ha) * 2.15, cos(ha) * 2.15, 4.84, 0.22, 0.34, 0.1).rotation.z = -ha
    }
  }
  addWaver(root, stX - 10, railY + 1.2, stZ + 5, { coat: 0x265c78, hat: 0xf4c862, scale: 1.5, yaw: -1.4 }, wavers)
  addPerson(station, -5.4, 1.2, 6, { coat: 0xc33d24, hat: 0xfff0cc, scale: 1.45, yaw: 1.5, backpack: true })
  addPerson(station, 5.4, 1.2, -7, { coat: 0x2c786c, hat: 0xe6b55c, scale: 1.4, yaw: -1.6 })
  add(
    'clockstation',
    '钟楼水站',
    '山河志',
    '沿红色桁架桥飞到风向塔东南的湖心小岛，寻找两股铁轨旁的绿铜钟楼。',
    '运盐列车在南侧让行，等红色客车停稳，站长便挥旗放行。',
    stX + 6,
    railY + 23,
    stZ - 13.6,
  )
  const clockPivot = group(root, stX + 6 + 4.88, railY + 22.8, stZ - 13.6)
  clockPivot.rotation.y = PI / 2
  const clockMinute = group(clockPivot)
  box(clockMinute, iron, 0, 0.95, 0, 0.2, 2.1, 0.1)
  bake(clockMinute)
  const clockHour = group(clockPivot, 0, 0, 0.04)
  box(clockHour, tile, 0, 0.65, 0, 0.28, 1.35, 0.1)
  bake(clockHour)

  // ==========================================================================
  // 2. Mirror Express Steam Train (海上蒸汽列车) — 5 individual bogie cars
  // ==========================================================================
  const passengerCars: { pivot: T.Group; offset: number }[] = []
  function vehicle(offset: number) {
    const pivot = group(root)
    pivot.name = 'mirror-express'
    passengerCars.push({ pivot, offset })
    return pivot
  }
  const trainShell = vehicle(22.5)
  const driveWheels = locomotive(trainShell)
  tender(vehicle(13))
  for (let c = 0; c < 3; c++) coach(vehicle(3.4 - c * 13.6), c === 2)

  const steamCount = 12
  const trainSteam = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.98, 1),
    new T.MeshBasicMaterial({ color: 0xfffaf2, transparent: true, opacity: 0.46, depthWrite: false }),
    steamCount,
  )
  trainSteam.frustumCulled = false
  trainShell.add(trainSteam)
  const trainDummy = new T.Object3D()
  const trainItem = add(
    'seatrains',
    '海上蒸汽列车',
    '山河志',
    '沿着连接镜海与东境绯崖海港的海上铁道巡视，寻找吐着白烟奔跑的红色蒸汽列车。',
    '客车往返于西岸盐场和绯崖海港，在湖心钟楼水站与运盐列车交会。回程由尾车司机瞭望，蒸汽机车从后方推行。',
    junction,
    railY + 4,
    islandZ,
  )

  // ==========================================================================
  // 3. Sculpted Salt Crystal Windmill Spire (盐晶风向塔) at (0, smY, 0)
  // ==========================================================================
  const smY = Math.max(2, height(0, 0))
  const saltSpire = group(staticArch, 0, smY, 0)
  // Octagonal stone bastion terrace + flared masonry base + porch entryway + whitewashed tower
  finish(tube(saltSpire, stone, 0, 1.6, 0, 11.2, 12.6, 4.2, 8), 'stone')
  finish(tube(saltSpire, stoneLight, 0, 5.4, 0, 7.2, 9.2, 6.2, 10), 'stone')
  finish(tube(saltSpire, plaster, 0, 16.0, 0, 3.9, 6.4, 16.2, 10), 'plaster')
  // Stone stringcourses & timber entrance porch with red-tile roof & warm door lantern
  ring(saltSpire, stoneLight, 0, 12.2, 0, 5.7, 0.32, 6, 12)
  ring(saltSpire, stoneLight, 0, 18.8, 0, 4.7, 0.28, 6, 12)
  finish(box(saltSpire, plaster, 0, 5.4, 8.6, 4.2, 4.8, 3.6), 'plaster')
  finish(box(saltSpire, tile, 0, 8.5, 8.8, 5.2, 1.6, 4.4), 'tile')
  finish(box(saltSpire, wood, 0, 4.6, 10.45, 2.0, 3.4, 0.28), 'wood')
  finish(box(saltSpire, 0xffd066, 1.6, 6.2, 10.7, 0.68, 0.85, 0.68), 'lit')
  // Wraparound timber observation gallery + balusters + shuttered windows + copper dome + weathervane
  finish(tube(saltSpire, woodLight, 0, 9.2, 0, 9.2, 9.2, 0.55, 10), 'wood')
  for (let k = 0; k < 10; k++) {
    const a = (k * tau) / 10
    finish(box(saltSpire, wood, cos(a) * 8.8, 10.1, sin(a) * 8.8, 0.24, 1.55, 0.24), 'wood')
    rod(saltSpire, wood, 0.18, [cos(a) * 6.7, 6.4, sin(a) * 6.7], [cos(a) * 8.8, 9.1, sin(a) * 8.8])
    if (k % 2 === 0) {
      const f = group(saltSpire)
      f.rotation.y = a
      finish(box(f, 0xffd168, 0, 15.6, 5.35, 1.4, 2.25, 0.25), 'lit')
      box(f, copper, -0.95, 15.6, 5.42, 0.36, 2.25, 0.18)
      box(f, copper, 0.95, 15.6, 5.42, 0.36, 2.25, 0.18)
      box(f, wood, 0, 14.35, 5.5, 1.85, 0.22, 0.38)
    }
  }
  ring(saltSpire, wood, 0, 10.85, 0, 8.85, 0.18, 6, 12)
  // Bell-shaped copper dome + dormer hub + brass anemometer pinnacle
  finish(tube(saltSpire, copper, 0, 26.2, 0, 0.55, 4.6, 6.2, 10), 'tile')
  finish(box(saltSpire, plaster, 0, 21.8, 3.8, 2.8, 2.6, 2.6), 'plaster')
  finish(box(saltSpire, copper, 0, 23.4, 3.8, 3.4, 0.65, 3.2), 'tile')
  oval(saltSpire, brass, 0, 29.8, 0, 0.58, 0.95, 0.58, 8)
  rod(saltSpire, brass, 0.1, [0, 30.2, 0], [0, 34.0, 0])
  // Concentric terraced salt-pan basins, white salt mounds & timber walkways radiating around the islet
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6 + 0.3
    const px = cos(a) * 18.5,
      pz = sin(a) * 18.5
    finish(box(saltSpire, stoneLight, px, 0.25, pz, 12.2, 0.9, 9.4), 'stone').rotation.y = a
    box(saltSpire, k % 2 ? 0xd8f4f7 : 0xffe4d8, px, 0.62, pz, 10.6, 0.3, 7.8).rotation.y = a
    if (k % 2 === 0) {
      tube(saltSpire, 0xfffdf6, cos(a + 0.28) * 15, 1.8, sin(a + 0.28) * 15, 0.4, 3.6, 3.2, 7)
    }
  }
  addWaver(root, 4.5, smY + 10.0, 7.6, { coat: 0x26756b, hat: 0xf4dca0, scale: 1.45, yaw: 0.4 }, wavers)
  add(
    'saltmill',
    '盐晶风向塔',
    '山河志',
    '飞向镜海湖心红桥北面的白色盐晶小岛，白墙青顶高塔正迎风转动六翼风轮。',
    '洁白盐池映着天空流云，湖心风向塔为穿过镜海雾气的邮机标明风向。',
    0,
    smY + 20,
    0,
  )
  // Animated 6-blade lattice wooden sails + top brass spinning anemometer!
  const saltBlades = group(root, 0, smY + 22.0, 5.2)
  for (let j = 0; j < 6; j++) {
    const arm = group(saltBlades)
    arm.rotation.z = (tau * j) / 6
    taperRod(arm, brass, 0.26, 0.12, [0, 0.4, 0], [0, 12.8, 0], 6)
    taperRod(arm, woodLight, 0.13, 0.08, [2.2, 2.4, 0.2], [1.9, 12.4, 0.2], 5)
    for (let r = 0; r < 5; r++) box(arm, woodLight, 1.05, 2.8 + r * 2.2, 0.12, 2.1, 0.13, 0.14)
    box(arm, cream, 1.12, 7.6, 0.16, 1.9, 9.2, 0.1).rotation.y = 0.2
    box(arm, copper, 1.12, 11.8, 0.2, 1.94, 0.78, 0.12).rotation.y = 0.2
  }
  oval(saltBlades, brass, 0, 0, 0.38, 1.05, 1.05, 1.05, 10)
  const bakedSaltBlades = bake(saltBlades)
  bakedSaltBlades.castShadow = bakedSaltBlades.receiveShadow = true
  const saltVane = group(root, 0, smY + 33.4, 0)
  for (let k = 0; k < 4; k++) {
    const a = (k * tau) / 4
    rod(saltVane, brass, 0.08, [0, 0, 0], [cos(a) * 2.4, 0, sin(a) * 2.4])
    oval(saltVane, tile, cos(a) * 2.5, 0, sin(a) * 2.5, 0.42, 0.42, 0.42, 6)
  }
  bake(saltVane).castShadow = true

  // ==========================================================================
  // 4. Sculpted Coral-Pink Flamingo V-Flock (绯霞火烈鸟)
  // ==========================================================================
  const flamingos = Array.from({ length: 7 }, () => {
    const g = group(root)
    oval(g, coral, 0, 0, 0, 0.36, 0.28, 1.32, 9)
    oval(g, 0xffb3bc, 0, 0.14, -0.2, 0.28, 0.16, 0.95, 7)
    taperRod(g, coral, 0.15, 0.11, [0, 0.04, -1.15], [0, 0.26, -2.0], 6)
    taperRod(g, 0xff9ea8, 0.11, 0.09, [0, 0.26, -2.0], [0, 0.16, -2.72], 6)
    oval(g, 0x222226, 0, 0.06, -2.92, 0.11, 0.14, 0.26, 6)
    for (const s of [-0.12, 0.12])
      taperRod(g, 0xf2a0a8, 0.055, 0.035, [s, -0.05, 1.05], [s * 1.15, -0.1, 2.65], 5)
    const wings = [-1, 1].map((s) => {
      const p = group(g, s * 0.26, 0.06, -0.1)
      oval(p, 0xff9ea8, s * 1.15, 0, 0.08, 1.4, 0.07, 0.48, 8)
      oval(p, coral, s * 0.85, 0.04, -0.04, 0.85, 0.06, 0.32, 7)
      oval(p, 0x262028, s * 2.25, 0, 0.22, 0.56, 0.06, 0.34, 6)
      return p
    })
    g.scale.setScalar(1.38)
    return { g, wings }
  })
  const flamingoItem = add(
    'flamingos',
    '绯霞火烈鸟',
    '万物志',
    '起飞后直视前方镜海低空，一群绯红色的长翼火烈鸟正在水面盘旋。',
    '长颈与粉翼掠过盐湖镜面，在淡蓝水镜里拖出一道温柔的朝霞。',
    0,
    58,
    130,
  )

  // ==========================================================================
  // 5. North — Golden Dune Sea: Stratified Natural Sandstone Arch, Silk-Road
  //    Courtyard Caravanserai Oasis & Sand Skiff Caravan with Dust Wakes
  // ==========================================================================
  const daBase = Math.max(24, height(0, -1420))
  const duneArch = group(staticArch, 0, daBase, -1420)
  // Sculpted organic wind-carved natural sandstone arch (layered extruded arch ribs + faceted talus buttresses!)
  const archOuter = new T.Shape()
  archOuter.moveTo(-58, -10)
  archOuter.bezierCurveTo(-56, 22, -46, 52, -16, 60)
  archOuter.bezierCurveTo(-4, 63, 12, 62, 24, 57)
  archOuter.bezierCurveTo(48, 47, 56, 20, 58, -10)
  archOuter.lineTo(35, -10)
  archOuter.bezierCurveTo(34, 24, 24, 44, 0, 46)
  archOuter.bezierCurveTo(-24, 45, -35, 24, -36, -10)
  archOuter.closePath()
  extrude(duneArch, sandstone, archOuter, 12.5, 1.4, 0, 0, 0)
  // Flanking offset sedimentary strata ribs & weathered rock fins for rich organic 3D volume
  const archMid = new T.Shape()
  archMid.moveTo(-62, -10)
  archMid.bezierCurveTo(-58, 16, -44, 48, -10, 56)
  archMid.bezierCurveTo(14, 58, 46, 42, 60, -10)
  archMid.lineTo(40, -10)
  archMid.bezierCurveTo(36, 20, 22, 42, 0, 44)
  archMid.bezierCurveTo(-24, 43, -38, 22, -40, -10)
  archMid.closePath()
  extrude(duneArch, sandDark, archMid, 6.2, 0.9, 0, -1.2, 7.6)
  extrude(duneArch, sandWarm, archMid, 6.2, 0.9, 0, 1.8, -7.6)
  // Eroded sandstone talus buttresses & weathered boulders anchoring both piers into the desert wadi
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const col = [sandDark, sandstone, sandWarm][k % 3]
      const r = 12.5 - k * 1.8
      const rock = oval(duneArch, col, s * (49 + k * 2.4), -3 + k * 5.2, (k % 2 ? 1 : -1) * 6.5, r, 6.8, r * 0.85, 7)
      rock.rotation.set(0.15 * k, s * 0.4 * k, s * -0.18)
    }
    oval(duneArch, sandWarm, s * 22, 54.5, 0, 14.5, 4.2, 8.8, 7).rotation.z = -s * 0.22
    // Carved Silk-Road milestone cairns & desert fire braziers framing the wadi floor
    finish(box(duneArch, stone, s * 28, 3.0, 18, 2.8, 6.2, 2.8), 'stone')
    finish(box(duneArch, 0xffd066, s * 28, 6.8, 18, 1.35, 1.55, 1.35), 'lit')
    finish(box(duneArch, stone, s * 28, 2.4, -18, 2.4, 5.0, 2.4), 'stone')
    finish(box(duneArch, 0xffd066, s * 28, 5.6, -18, 1.2, 1.4, 1.2), 'lit')
  }
  oval(duneArch, sandWarm, 0, 60.2, 0, 18.5, 3.8, 7.6, 8)
  // Colorful caravan wind-flags strung on a catenary rope between the south milestone cairns
  for (let s = -4; s < 4; s++) {
    const x0 = s * 7,
      x1 = (s + 1) * 7
    const y0 = 5.8 - 1.2 * (1 - (x0 / 28) ** 2)
    const y1 = 5.8 - 1.2 * (1 - (x1 / 28) ** 2)
    rod(duneArch, woodLight, 0.08, [x0, y0, 18], [x1, y1, 18])
  }
  for (let f = -4; f <= 4; f++) {
    const fx = f * 5.2
    const fy = 5.2 - 1.2 * (1 - (fx / 28) ** 2)
    box(duneArch, [tile, gold, copper, cream][Math.abs(f) % 4], fx, fy, 18, 2.2, 1.2, 0.14)
  }
  add(
    'dunearch',
    '沙海风蚀巨拱',
    '山河志',
    '从鎏金沙海起点向北直飞，风沙雕琢出的天然红砂岩巨拱横跨沙脊。',
    '千年干风在砂岩脊上凿开宽阔拱门，低空穿过时能听见沙粒轻敲机翼的回响。',
    0,
    daBase + 38,
    -1420,
  )

  // Grand Samarkand-Style Silk-Road Oasis Palace & Caravanserai Citadel at (150, oaY, -1965)
  const oaX = 60,
    oaZ = -1940
  const oaY = Math.max(0.5, height(oaX + 90, oaZ - 25))
  const oasis = group(staticArch, oaX + 90, oaY, oaZ - 25)
  const desertCream = 0xf6dfba
  const desertWarm = 0xe9c692
  const cobalt = 0x1e6088
  const turq = 0x2f949a

  // 1. Monumental Stepped Limestone Citadel Platform (66m x 58m, deeply rooted into oasis shore)
  finish(box(oasis, stone, 0, -1.8, 0, 66, 8.0, 58), 'stone')
  finish(box(oasis, stoneLight, 0, 2.45, 0, 67.4, 0.55, 59.4), 'stone')
  // Wide ceremonial stone steps descending south & west from the palace terrace toward the bazaar & lake
  for (let st = 0; st < 4; st++) {
    finish(box(oasis, stoneLight, 0, 2.0 - st * 0.55, 30.2 + st * 1.4, 16 - st * 0.6, 0.6, 1.8), 'stone')
    finish(box(oasis, stoneLight, -34.2 - st * 1.4, 2.0 - st * 0.55, 0, 1.8, 0.6, 14 - st * 0.6), 'stone')
  }

  // 2. Expansive Two-Story Four-Sided Courtyard Arcade Walls + Crenellated Battlements
  finish(box(oasis, desertCream, 0, 8.2, -21.5, 56, 11.4, 11.0), 'plaster') // North main palace wing
  finish(box(oasis, desertCream, 0, 7.6, 21.5, 56, 10.2, 9.5), 'plaster') // South front gate wing
  finish(box(oasis, desertCream, 23.0, 7.6, 0, 9.8, 10.2, 34), 'plaster') // East bazaar arcade wing
  finish(box(oasis, desertCream, -23.0, 7.6, 0, 9.8, 10.2, 34), 'plaster') // West lake-facing arcade wing
  // Warm sandstone belt course + crenellated parapet merlons crowning all 4 outer walls
  finish(box(oasis, desertWarm, 0, 13.0, 26.3, 56.8, 0.75, 0.8), 'stone')
  finish(box(oasis, desertWarm, -28.0, 13.0, 0, 0.8, 0.75, 52.8), 'stone')
  for (let m = -8; m <= 8; m++) {
    box(oasis, desertWarm, m * 3.1, 13.7, 26.0, 1.55, 1.25, 0.9)
    box(oasis, desertWarm, m * 3.1, 14.5, -26.8, 1.55, 1.25, 0.9)
  }
  for (let m = -7; m <= 7; m++) {
    box(oasis, desertWarm, -27.6, 13.7, m * 3.1, 0.9, 1.25, 1.55)
    box(oasis, desertWarm, 27.6, 13.7, m * 3.1, 0.9, 1.25, 1.55)
  }

  // 3. Monumental Pishtaq / Iwan Grand Archway Portals on South (+Z) and West (-X, lake-facing!) walls
  const addPishtaq = (px: number, pz: number, rotY: number) => {
    const iw = group(oasis, px, 2.5, pz)
    iw.rotation.y = rotY
    finish(box(iw, desertCream, 0, 10.2, 0, 16.5, 20.4, 3.6), 'plaster')
    finish(box(iw, cobalt, 0, 10.5, 1.75, 14.2, 18.2, 0.45), 'stone')
    finish(box(iw, desertWarm, 0, 20.8, 0, 17.6, 1.15, 4.2), 'stone')
    // Deep recessed shadowed pointed arch + glowing golden ceremonial inner gateway
    box(iw, iron, 0, 6.2, 1.92, 8.2, 10.6, 0.45)
    oval(iw, iron, 0, 11.4, 1.92, 4.1, 3.2, 0.42, 14)
    finish(box(iw, 0xffd268, 0, 5.4, 2.08, 5.4, 7.6, 0.2), 'lit')
    // Twin slender gilded portal pinnacles (guldasta) flanking the iwan
    for (const s of [-7.8, 7.8]) {
      tube(iw, desertWarm, s, 11.5, 1.5, 0.72, 0.92, 23.0, 8)
      oval(iw, cobalt, s, 23.6, 1.5, 0.85, 1.1, 0.85, 8)
      oval(iw, gold, s, 25.0, 1.5, 0.34, 0.72, 0.34, 6)
    }
  }
  addPishtaq(0, 26.2, 0)
  addPishtaq(-27.8, 0, -PI / 2)

  // Two-story glowing cobalt-framed arched alcove windows along South & West facades
  for (const wx of [-17.5, -12.0, 12.0, 17.5]) {
    for (const wy of [6.4, 10.6]) {
      box(oasis, cobalt, wx, wy, 26.35, 2.6, 2.9, 0.24)
      finish(box(oasis, 0xffd268, wx, wy, 26.48, 1.9, 2.2, 0.14), 'lit')
    }
  }
  for (const wz of [-16.5, -11.5, 11.5, 16.5]) {
    for (const wy of [6.4, 10.6]) {
      box(oasis, cobalt, -28.05, wy, wz, 0.24, 2.9, 2.6)
      finish(box(oasis, 0xffd268, -28.18, wy, wz, 0.14, 2.2, 1.9), 'lit')
    }
  }

  // 4. Grand Palatial Central Sanctuary + Soaring Ribbed Samarkand Turquoise-Cobalt-Gold Dome (y ≈ 42m!)
  finish(box(oasis, desertCream, 0, 16.8, -19.5, 28, 8.6, 22), 'plaster')
  finish(box(oasis, desertWarm, 0, 21.4, -19.5, 29.2, 0.9, 23.2), 'stone')
  // Ornate 12-sided tall mosaic dome drum with ring of glowing clerestory windows
  finish(tube(oasis, cobalt, 0, 24.4, -19.5, 11.2, 11.8, 5.8, 12), 'stone')
  ring(oasis, gold, 0, 27.3, -19.5, 11.35, 0.52, 8, 24).rotation.x = PI / 2
  for (let k = 0; k < 12; k++) {
    const a = (k * tau) / 12
    const wG = group(oasis, 0, 24.4, -19.5)
    wG.rotation.y = a
    finish(box(wG, 0xffd46c, 0, 0, 11.5, 1.9, 2.8, 0.24), 'lit')
  }
  // Bulbous ribbed Samarkand grand dome + 8 gilded meridian ribs + soaring golden crescent spire!
  oval(oasis, turq, 0, 31.2, -19.5, 12.2, 10.4, 12.2, 22)
  oval(oasis, cobalt, 0, 32.8, -19.5, 10.6, 9.4, 10.6, 20)
  for (let r = 0; r < 8; r++) {
    const a = (r * tau) / 8
    const rib = group(oasis, 0, 31.2, -19.5)
    rib.rotation.y = a
    const rMesh = ring(rib, gold, 0, 0, 0, 11.6, 0.26, 6, 24)
    rMesh.scale.set(1.04, 0.89, 1.04)
  }
  tube(oasis, gold, 0, 42.6, -19.5, 0.35, 0.9, 4.6, 8)
  oval(oasis, gold, 0, 43.2, -19.5, 1.1, 1.1, 1.1, 8)
  oval(oasis, gold, 0, 45.2, -19.5, 0.65, 1.25, 0.65, 8)

  // 4 Medium Satellite Domes crowning the side pavilion halls
  for (const [dx, dz] of [
    [-19.5, -19.5],
    [19.5, -19.5],
    [-22.5, 14.5],
    [22.5, 14.5],
  ]) {
    finish(tube(oasis, desertWarm, dx, 14.6, dz, 4.8, 5.2, 2.8, 10), 'stone')
    oval(oasis, desertCream, dx, 17.8, dz, 5.2, 4.4, 5.2, 14)
    oval(oasis, turq, dx, 19.0, dz, 4.1, 3.6, 4.1, 12)
    oval(oasis, gold, dx, 23.0, dz, 0.55, 1.3, 0.55, 8)
  }

  // 5. Lush Reflecting Pool Channel, Tiered Marble Fountain & Arched Chahar-Taq Courtyard Pavilion!
  finish(box(oasis, stoneLight, 0, 3.0, 2.0, 18.5, 0.75, 24.5), 'stone')
  box(oasis, 0x32bcc4, 0, 3.42, 2.0, 15.8, 0.32, 21.8)
  tube(oasis, stoneLight, 0, 4.8, 2.0, 2.6, 3.4, 2.6, 12)
  tube(oasis, 0x7ef2f5, 0, 6.1, 2.0, 2.1, 2.1, 0.35, 12)
  tube(oasis, stoneLight, 0, 7.2, 2.0, 0.85, 1.4, 2.4, 8)
  oval(oasis, 0xd4fcff, 0, 8.8, 2.0, 1.8, 0.9, 1.8, 8)
  // Slender gilded corner columns + turquoise cupola shading the central courtyard fountain
  for (const sx of [-5.2, 5.2]) {
    for (const sz of [-5.2, 5.2]) {
      tube(oasis, desertWarm, sx, 7.2, 2.0 + sz, 0.38, 0.44, 7.6, 8)
    }
  }
  finish(box(oasis, desertWarm, 0, 11.2, 2.0, 11.6, 0.85, 11.6), 'stone')
  oval(oasis, turq, 0, 13.8, 2.0, 4.4, 3.2, 4.4, 14)
  oval(oasis, gold, 0, 17.4, 2.0, 0.42, 0.95, 0.42, 6)
  // Fluttering saffron-gold & crimson Silk-Road banners flanking both Pishtaq portals
  for (const [fx, fz, col] of [
    [-9.5, 27.2, gold],
    [9.5, 27.2, 0xc84830],
    [-28.8, -9.5, gold],
    [-28.8, 9.5, turq],
  ]) {
    tube(oasis, wood, fx, 14.5, fz, 0.14, 0.18, 12.5, 6)
    box(oasis, col, fx, 18.8, fz + 1.4, 0.14, 3.8, 2.2)
  }

  // 6. Four Soaring Octagonal Corner Minarets (~34m tall!) with Carved Balconies & Lantern Galleries
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = sx * 28.2,
        mz = sz * 24.2
      finish(box(oasis, desertWarm, mx, 6.2, mz, 7.4, 12.2, 7.4), 'stone')
      finish(tube(oasis, desertCream, mx, 19.2, mz, 2.5, 3.4, 18.0, 8), 'plaster')
      // Cobalt mosaic collar + projecting carved muezzin balcony (sherefe)
      ring(oasis, cobalt, mx, 23.0, mz, 2.95, 0.48, 6, 14).rotation.x = PI / 2
      finish(tube(oasis, desertWarm, mx, 27.6, mz, 4.1, 3.1, 1.8, 8), 'stone')
      ring(oasis, gold, mx, 28.75, mz, 4.05, 0.26, 6, 14).rotation.x = PI / 2
      // Upper glowing lantern pavilion + pointed turquoise onion cupola + golden finial
      finish(tube(oasis, 0xffd46c, mx, 30.8, mz, 2.1, 2.2, 3.4, 8), 'lit')
      oval(oasis, cobalt, mx, 34.4, mz, 2.6, 3.0, 2.6, 12)
      oval(oasis, turq, mx, 35.6, mz, 1.9, 2.2, 1.9, 10)
      oval(oasis, gold, mx, 38.2, mz, 0.45, 1.35, 0.45, 8)
    }
  }

  // 7. Bustling Silk-Road Waterfront Spice Bazaar (8 striped tents symmetrically flanking both Pishtaq staircases!)
  for (const [ax, az, col] of [
    [-36, 19.5, tile],
    [-36, 11.8, cobalt],
    [-36, -11.8, gold],
    [-36, -19.5, 0x9b4b6a],
    [-20.5, 34, turq],
    [-12.8, 34, tile],
    [12.8, 34, gold],
    [20.5, 34, cobalt],
  ]) {
    const westSide = ax < -30
    const canopy = box(oasis, col, ax, 5.4, az, 6.4, 0.34, 6.4)
    const stripe = box(oasis, cream, ax, 5.58, az, westSide ? 6.4 : 2.1, 0.14, westSide ? 2.1 : 6.4)
    if (westSide) {
      canopy.rotation.z = 0.2
      stripe.rotation.z = 0.2
    } else {
      canopy.rotation.x = 0.2
      stripe.rotation.x = 0.2
    }
    for (const ps of [-2.5, 2.5]) {
      if (westSide) rod(oasis, wood, 0.14, [ax, 0.2, az + ps], [ax, 5.05, az + ps])
      else rod(oasis, wood, 0.14, [ax + ps, 0.2, az], [ax + ps, 5.05, az])
    }
    finish(box(oasis, 0xffd268, ax, 2.4, az, 1.15, 1.4, 1.15), 'lit')
    oval(oasis, sandDark, ax + 1.3, 1.25, az + 1.4, 0.68, 0.98, 0.68, 7)
  }

  // 8. Grand Lakeside Pier with Lantern Beacons & Two Moored Oasis Wooden Dhows
  const pier = group(staticArch, oaX + 36, 1.5, oaZ - 10)
  pier.rotation.y = 0.28
  finish(box(pier, stone, 12, -0.4, 0, 12, 3.2, 8.4), 'stone')
  finish(box(pier, wood, -6, 0.2, 0, 32, 0.7, 6.2), 'wood')
  for (const px of [-20, -12, -4, 4])
    for (const pz of [-2.6, 2.6]) tube(pier, wood, px, -2.5, pz, 0.34, 0.4, 5.6, 6)
  for (const pz of [-2.6, 2.6]) {
    tube(pier, wood, -21, 2.2, pz, 0.18, 0.22, 4.2, 6)
    finish(box(pier, 0xffd268, -21, 4.6, pz, 0.9, 1.1, 0.9), 'lit')
  }
  // Two graceful moored oasis dhows beside the grand pier
  for (const [bx, bz, yaw, col] of [
    [-12, 6.4, 0.18, cobalt],
    [-22, -6.2, -0.32, tile],
  ]) {
    const db = group(pier, bx, -0.7, bz)
    db.rotation.y = yaw
    oval(db, woodLight, 0, 0, 0, 4.6, 1.0, 1.85, 10)
    oval(db, col, 0, 0.35, 0, 4.1, 0.5, 1.45, 8)
    tube(db, wood, -0.6, 3.6, 0, 0.12, 0.16, 6.8, 6)
    rod(db, woodLight, 0.09, [-3.4, 2.2, 0], [3.2, 6.4, 0])
  }

  // 9. Abundant Oasis Date-Palm Grove (42 lush varied palms encircling the entire emerald lagoon & palace!)
  for (let k = 0; k < 42; k++) {
    const a = (k * tau) / 42 + (k % 3) * 0.05
    const r = k % 2 === 0 ? 78 + (k % 5) * 14 : 112 + (k % 4) * 18
    const px = oaX + cos(a) * r
    const pz = oaZ + sin(a) * r * 0.9
    const py = height(px, pz)
    if (py > 0.2 && Math.hypot(px - 150, pz + 1965) > 44) {
      addPalmTree(staticArch, px, py - 0.8, pz, 1.05 + (k % 4) * 0.28, a)
    }
  }
  addWaver(root, oaX + 54, oaY + 2.8, oaZ - 24, { coat: 0xc33d24, hat: 0xfff0d4, scale: 1.6, yaw: -1.5 }, wavers)
  add(
    'oasis',
    '绿洲圆顶驿站',
    '山河志',
    '越过沙海巨拱继续向北，碧绿棕榈环抱的泉水旁耸立着恢宏的蓝穹金顶丝路宫殿驿站。',
    '四座高耸宣礼塔与鎏金肋拱穹顶倒映在翡翠泉湖中，湖畔彩棚集市为穿越沙海的旅人与邮机备好清茶。',
    oaX + 90,
    oaY + 26,
    oaZ - 25,
  )

  // Sculpted Silk-Road Desert Sand-Skiff Caravan (3 twin-runner wind-sled dhows with billowing lateen sails!)
  const skiffs = Array.from({ length: 3 }, (_, idx) => {
    const sg = group(root)
    const sailCol = [tile, gold, copper][idx]
    const trimCol = [gold, tile, cream][idx]

    // Twin wide desert ski-runners with upturned curved tips + outrigger cross-beams & rear spoked wheels
    for (const s of [-3.1, 3.1]) {
      box(sg, wood, s, 0.34, -0.4, 0.62, 0.32, 9.8)
      box(sg, iron, s, 0.14, -0.4, 0.68, 0.14, 10.0)
      taperRod(sg, wood, 0.32, 0.18, [s, 0.34, -5.2], [s, 1.85, -7.2], 6)
      taperRod(sg, gold, 0.18, 0.08, [s, 1.85, -7.2], [s, 2.5, -7.6], 5)
      // Outrigger strut braces up to hull
      rod(sg, woodLight, 0.18, [s, 0.55, -2.6], [s * 0.48, 1.65, -2.6])
      rod(sg, woodLight, 0.18, [s, 0.55, 2.6], [s * 0.48, 1.65, 2.6])
      // Heavy iron-rimmed sand stabilizer wheel at stern of each runner
      tube(sg, iron, s + (s > 0 ? 0.42 : -0.42), 1.05, 3.2, 1.05, 1.05, 0.36, 10).rotation.z = PI / 2
      tube(sg, brass, s + (s > 0 ? 0.45 : -0.45), 1.05, 3.2, 0.42, 0.42, 0.42, 8).rotation.z = PI / 2
    }
    box(sg, brass, 0, 1.35, -2.6, 6.4, 0.28, 0.42)
    box(sg, brass, 0, 1.35, 2.6, 6.4, 0.28, 0.42)

    // Sleek sculpted wooden dhow hull (pointed bow at -Z, raised stern at +Z)
    const hullShape = new T.Shape()
    hullShape.moveTo(0, -7.6)
      .quadraticCurveTo(2.35, -3.6, 2.15, 2.4)
      .lineTo(1.55, 5.2)
      .lineTo(-1.55, 5.2)
      .lineTo(-2.15, 2.4)
      .quadraticCurveTo(-2.35, -3.6, 0, -7.6)
    const hullLower = extrude(sg, wood, hullShape, 1.15, 0.08, 0, 1.1, 0)
    hullLower.rotation.x = PI / 2
    const deck = extrude(sg, woodLight, hullShape, 0.22, 0.02, 0, 2.25, 0)
    deck.rotation.x = PI / 2
    deck.scale.set(0.92, 0.94, 1)
    // Gilded side gunwales, raised stern helm rail & swept bowsprit with glowing brass lantern
    for (const s of [-1.92, 1.92]) {
      box(sg, gold, s, 2.52, 0.2, 0.16, 0.32, 7.6)
    }
    box(sg, wood, 0, 2.65, 4.9, 3.1, 0.72, 0.24)
    box(sg, gold, 0, 3.05, 4.9, 3.25, 0.16, 0.28)
    taperRod(sg, woodLight, 0.26, 0.12, [0, 2.15, -7.2], [0, 3.65, -10.4], 6)
    oval(sg, gold, 0, 3.72, -10.55, 0.26, 0.26, 0.26, 6)
    rod(sg, iron, 0.05, [0, 3.5, -10.0], [0, 2.85, -10.0])
    oval(sg, 0xffdf78, 0, 2.68, -10.0, 0.28, 0.36, 0.28, 7)

    // Silk-Road cargo rolls & seated desert pilot at the stern helm (facing forward -Z!)
    oval(sg, trimCol, -0.78, 2.55, -1.6, 0.45, 0.45, 1.35, 7)
    oval(sg, cream, 0.65, 2.5, -1.2, 0.4, 0.4, 1.2, 7)
    box(sg, wood, 0.05, 2.58, 0.5, 1.45, 0.65, 1.15)
    addPerson(sg, 0, 2.35, 3.15, { coat: [tile, copper, 0x3b6884][idx], hat: cream, scale: 1.22, yaw: PI })

    // Tall slightly raked wooden mast + angled diagonal Silk-Road lateen yardarm + rigging shrouds
    taperRod(sg, woodLight, 0.3, 0.18, [0, 2.2, -1.0], [0, 14.8, -0.2], 7)
    taperRod(sg, wood, 0.16, 0.1, [0, 4.4, -7.6], [0, 16.0, 5.2], 6) // sweeping lateen yardarm
    rod(sg, woodLight, 0.12, [0, 3.8, -0.8], [0, 4.1, 6.2]) // lower boom
    for (const s of [-3.0, 3.0]) rod(sg, cream, 0.055, [0, 13.8, -0.3], [s, 1.5, -2.5])
    rod(sg, cream, 0.055, [0, 14.4, -0.25], [0, 3.5, -10.1])

    // Gracefully billowing 3D curved lateen main sail (correctly spanning from bow yard to stern!)
    const strips = 5
    for (let k = 0; k < strips; k++) {
      const u0 = k / strips
      const u1 = (k + 1) / strips
      const um = (u0 + u1) * 0.5
      const z0 = -6.8 + u0 * 11.8
      const z1 = -6.8 + u1 * 11.8
      const zm = (z0 + z1) * 0.5
      const topY = 4.5 + um * 11.1
      const botY = 3.9 + um * 0.35
      const segH = Math.max(0.6, topY - botY)
      const belly = sin(um * PI) * 1.15
      const panelCol = k === 2 ? trimCol : sailCol
      const panel = box(sg, panelCol, belly, (topY + botY) * 0.5, zm, 0.14, segH, (z1 - z0) * 1.06)
      panel.rotation.y = -cos(um * PI) * 0.18
      // Horizontal dark-wood batten seam across lower sail
      if (k > 0 && k < strips - 1) {
        box(sg, wood, belly + 0.06, botY + segH * 0.35, zm, 0.1, 0.12, (z1 - z0) * 1.04).rotation.y = panel.rotation.y
      }
    }
    // Crisp triangular foresail jib between bowsprit (-Z) and mast (correctly oriented with -PI/2!)
    const jib = new T.Shape()
    jib.moveTo(-8.2, 0.5)
    jib.lineTo(-0.3, 0.8)
    jib.lineTo(0.2, 10.6)
    jib.quadraticCurveTo(-3.6, 5.2, -8.2, 0.5)
    const jm = extrude(sg, cream, jib, 0.12, 0.02, 0.25, 3.1, -0.8)
    jm.rotation.y = -PI / 2
    // Fluttering masthead desert pennant trailing cleanly aft (+Z!)
    box(sg, trimCol, 0.15, 14.9, 1.35, 0.08, 0.65, 3.0).rotation.y = 0.12

    const bakedSkiff = bake(sg)
    bakedSkiff.castShadow = bakedSkiff.receiveShadow = true
    return { g: sg, phase: idx * 0.52 }
  })
  const skiffFwd = new T.Vector3()
  const skiffBack = new T.Vector3()
  const skiffUp = new T.Vector3()
  const skiffRight = new T.Vector3()
  const skiffMat = new T.Matrix4()
  // Golden sand-dust wake puffs trailing behind the Sand Skiff caravan!
  const skiffDustCount = 18
  const skiffDust = new T.InstancedMesh(
    new T.IcosahedronGeometry(1.45, 0),
    new T.MeshBasicMaterial({ color: 0xf4d292, transparent: true, opacity: 0.34, depthWrite: false }),
    skiffDustCount,
  )
  skiffDust.frustumCulled = false
  root.add(skiffDust)
  const skiffItem = add(
    'sandskiff',
    '鎏金沙舟车队',
    '万物志',
    '在北境沙海西侧的金色沙丘间，寻找三艘扬起斜帆御风滑行的双橇沙舟。',
    '双橇斜帆沙舟借助沙海热风在沙脊间起伏穿梭，宛如航行在金色波涛上的丝路帆船。',
    -260,
    58,
    -1660,
  )

  // ==========================================================================
  // 6. East — Port Belfry (from chapter2_port.ts), Tuscan Flower Terraces &
  //    Secret Crimson Sea-Cave Flying Boat Cove
  // ==========================================================================
  add(
    'cliffport',
    '悬崖海港钟塔',
    '山河志',
    '飞向东境绯崖海湾，层叠的红瓦白墙小镇正依着红岩悬崖面朝碧蓝港湾。',
    '阳光洒在红瓦与白墙上，盐场的货车沿北岸进港，金色吊臂把盐包送入远洋货轮的船舱。',
    portTower.x,
    portTower.y + 23,
    portTower.z,
  )

  // Tuscan/Provence Stone Winery Villa + Wind-Swaying Sculpted Flower Sea (Lavender, Sunflowers, Wildflowers & Butterflies)
  const wineryCorners = [
    height(1172, -264),
    height(1198, -264),
    height(1172, -246),
    height(1198, -246),
    height(1185, -255),
  ]
  const ftY = Math.max(24, Math.max(...wineryCorners) - 0.1)
  const wineryMinY = Math.min(...wineryCorners)
  const wineryPlinthBottom = Math.min(-2.4, wineryMinY - ftY - 2.2)
  const wineryPlinthH = 1.6 - wineryPlinthBottom
  const winery = group(staticArch, 1185, ftY, -255)
  // L-shaped stone-and-stucco vineyard estate with deep grounded terrace foundation, terracotta roofs & grapevine arbor
  finish(box(winery, stone, 0, wineryPlinthBottom + wineryPlinthH * 0.5, 0, 24, wineryPlinthH, 16.5), 'stone')
  finish(box(winery, stoneLight, 0, 1.75, 0, 24.6, 0.36, 17.1), 'stone')
  finish(box(winery, plaster, 0, 6.2, 0, 18.5, 9.2, 12.2), 'plaster')
  for (const s of [-1, 1]) {
    finish(box(winery, tile, 0, 12.2, s * 3.2, 20.2, 0.95, 7.8), 'tile').rotation.x = s * 0.44
  }
  box(winery, tileDark, 0, 13.8, 0, 20.6, 0.8, 0.95)
  // Side tower wing + terracotta chimney with clay pots
  finish(box(winery, ochre, 11.4, 8.2, -2.5, 7.8, 14.4, 7.8), 'plaster')
  finish(tube(winery, tile, 11.4, 17.6, -2.5, 0.35, 6.0, 4.8, 4), 'tile').rotation.y = PI / 4
  oval(winery, gold, 11.4, 20.2, -2.5, 0.42, 0.65, 0.42, 6)
  finish(box(winery, stoneLight, -6.5, 13.8, -2.5, 1.8, 5.2, 1.8), 'stone')
  for (const cs of [-0.42, 0.42]) tube(winery, tile, -6.5 + cs, 16.75, -2.5, 0.2, 0.25, 0.72, 6)
  // Grapevine timber pergola arbor + stacked oak wine barrels + shuttered glowing windows + flower boxes
  finish(box(winery, wood, -13.4, 5.4, 0.5, 9.2, 0.42, 8.8), 'wood')
  for (const px of [-17.4, -13.4, -9.4])
    for (const pz of [-3.4, 4.4]) rod(winery, wood, 0.22, [px, -1.5, pz], [px, 5.4, pz])
  oval(winery, 0x4c8a4a, -13.4, 6.0, 0.5, 4.9, 0.85, 4.7, 7)
  oval(winery, 0x629e54, -11.8, 6.3, -1.2, 2.8, 0.65, 2.6, 6)
  for (let b = 0; b < 3; b++) {
    tube(winery, woodLight, -12.6 + b * 1.9, 2.4, -2.2, 0.85, 0.85, 1.65, 8).rotation.x = PI / 2
  }
  for (const wx of [-5.2, 0, 5.2]) {
    finish(box(winery, 0xffd068, wx, 6.4, 6.2, 2.0, 2.6, 0.25), 'lit')
    box(winery, copper, wx - 1.25, 6.4, 6.26, 0.42, 2.6, 0.18)
    box(winery, copper, wx + 1.25, 6.4, 6.26, 0.42, 2.6, 0.18)
    box(winery, tileDark, wx, 4.95, 6.45, 2.2, 0.42, 0.48)
    oval(winery, 0xe8647c, wx, 5.32, 6.5, 1.0, 0.34, 0.36, 6)
  }
  addWaver(root, 1185 - 12.8, ftY + 1.9, -255 + 2.8, { coat: 0x8b4c7a, hat: cream, scale: 1.4, yaw: 0.2 }, wavers)

  // Charming wooden vineyard wind-pump beside the winery courtyard
  const pumpX = 1206,
    pumpZ = -263,
    pumpY = height(pumpX, pumpZ)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      rod(staticArch, wood, 0.18, [pumpX + sx * 1.9, pumpY - 1.5, pumpZ + sz * 1.9], [pumpX + sx * 0.55, pumpY + 12.5, pumpZ + sz * 0.55])
    }
  }
  box(staticArch, woodLight, pumpX, pumpY + 6.0, pumpZ, 2.7, 0.28, 2.7)
  box(staticArch, woodLight, pumpX, pumpY + 12.6, pumpZ, 1.4, 0.5, 1.4)
  tube(staticArch, stone, pumpX, pumpY + 0.6, pumpZ, 2.4, 2.6, 2.6, 10)
  tube(staticArch, 0x58c4d0, pumpX, pumpY + 1.75, pumpZ, 2.0, 2.0, 0.28, 10)
  const wineryPump = group(root, pumpX, pumpY + 12.8, pumpZ + 1.15)
  for (let b = 0; b < 8; b++) {
    const blade = group(wineryPump)
    blade.rotation.z = (tau * b) / 8
    box(blade, cream, 0, 1.85, 0, 0.68, 2.85, 0.08).rotation.y = 0.28
    box(blade, tile, 0, 3.15, 0.03, 0.7, 0.42, 0.09).rotation.y = 0.28
  }
  oval(wineryPump, brass, 0, 0, 0.16, 0.48, 0.48, 0.38, 8)
  const bakedPump = bake(wineryPump)
  bakedPump.castShadow = bakedPump.receiveShadow = true

  // Terrace overlook gazebo on lower east brow + wooden flower harvest carts along the estate
  const gazX = 1246,
    gazZ = -226,
    gazY = height(gazX, gazZ)
  finish(tube(staticArch, stone, gazX, gazY - 0.8, gazZ, 4.2, 4.6, 2.6, 8), 'stone')
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6
    rod(staticArch, wood, 0.16, [gazX + cos(a) * 3.4, gazY + 0.4, gazZ + sin(a) * 3.4], [gazX + cos(a) * 3.4, gazY + 5.0, gazZ + sin(a) * 3.4])
  }
  finish(tube(staticArch, tile, gazX, gazY + 6.1, gazZ, 0.35, 4.5, 2.4, 6), 'tile')
  oval(staticArch, 0x508e4c, gazX + 2.8, gazY + 4.4, gazZ + 1.4, 1.8, 1.1, 1.8, 6)

  for (const [cx, cz, yaw, cargoCol] of [
    [1172, -206, 0.35, 0x8f5fd2],
    [1202, -226, -0.42, 0xf6c232],
    [1166, -246, 0.18, 0xa876e4],
  ]) {
    if (mirrorRoads.near(cx, cz, 6)) continue
    const cy = height(cx, cz)
    const cart = group(staticArch, cx, cy, cz)
    cart.rotation.y = yaw
    box(cart, wood, 0, 1.05, 0, 3.2, 0.9, 1.85)
    for (const s of [-0.95, 0.95]) tube(cart, woodLight, 0, 0.65, s, 0.65, 0.65, 0.18, 8).rotation.x = PI / 2
    for (const s of [-0.6, 0.6]) rod(cart, wood, 0.08, [1.5, 0.9, s], [2.7, 1.15, s])
    oval(cart, cargoCol, -0.2, 1.75, 0, 1.5, 0.72, 0.95, 7)
    oval(cart, 0x528848, 0.4, 1.55, 0.15, 0.85, 0.45, 0.8, 6)
  }

  // Frame the climbing drive with cypresses on the terrace lips.
  for (const [px, z] of [[1144,-190], [1170,-190], [1210,-188], [1164,-223], [1224,-262]]) {
    for (const s of [-1, 1]) {
      const cx = px + s * 5.2
      if (mirrorRoads.near(cx, z, 6)) continue
      const cy = height(cx, z)
      tube(staticArch, 0x5d3924, cx, cy + 1.0, z, 0.28, 0.4, 2.8, 5)
      tube(staticArch, 0x2e6b4f, cx, cy + 5.8, z, 0.22, 1.55, 8.8, 7)
      tube(staticArch, 0x3b7d5b, cx, cy + 8.6, z, 0.14, 1.05, 5.2, 7)
    }
  }

  // Build 3 high-craft wind-swaying botanical geometries for dense InstancedMesh flower terraces!
  const buildLavenderGeo = () => {
    const g = new T.Group()
    oval(g, 0x527d52, 0, 0.45, 0, 1.55, 0.58, 1.45, 6)
    oval(g, 0x679160, 0.35, 0.55, -0.25, 1.15, 0.48, 1.1, 6)
    const spikeCols = [0x6b3da6, 0x8d5ed2, 0xb287f0]
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9 + (i % 2) * 0.2
      const r = i === 0 ? 0.12 : 0.48 + (i % 3) * 0.34
      const h = 1.45 + (i % 3) * 0.34
      const sp = tube(g, spikeCols[i % 3], cos(a) * r, 0.52 + h * 0.48, sin(a) * r, 0.1, 0.34, h, 5)
      sp.rotation.z = -cos(a) * 0.24
      sp.rotation.x = sin(a) * 0.24
    }
    return bake(g).geometry
  }

  const buildSunflowerGeo = () => {
    const g = new T.Group()
    oval(g, 0x45793e, 0, 0.35, 0, 1.4, 0.48, 1.35, 6)
    const stalks = [
      [0, 2.45, 0, 0.92],
      [-0.78, 1.95, 0.48, 0.76],
      [0.82, 2.1, -0.42, 0.82],
    ]
    for (const [sx, sh, sz, headR] of stalks) {
      tube(g, 0x3e7439, sx, sh * 0.5, sz, 0.11, 0.15, sh, 5)
      oval(g, 0x558d46, sx + 0.36, sh * 0.46, sz + 0.18, 0.52, 0.14, 0.34, 5).rotation.z = -0.35
      oval(g, 0x558d46, sx - 0.34, sh * 0.62, sz - 0.14, 0.48, 0.14, 0.32, 5).rotation.z = 0.32
      // Tilted sun-facing golden petal crown + dark chocolate seed disc
      const head = group(g, sx, sh + 0.1, sz)
      head.rotation.x = 0.55
      tube(head, 0xf7c124, 0, 0, 0, headR, headR * 0.92, 0.22, 10)
      tube(head, 0xffdf58, 0, 0.08, 0, headR * 0.78, headR * 0.76, 0.16, 8)
      oval(head, 0x4a2912, 0, 0.16, 0, headR * 0.48, 0.16, headR * 0.48, 7)
    }
    return bake(g).geometry
  }

  const buildWildflowerGeo = () => {
    const g = new T.Group()
    oval(g, 0x588a4a, 0, 0.4, 0, 1.45, 0.46, 1.35, 6)
    const cols = [0xf07a8a, 0xffd166, 0xfff5dc, 0xc884e6, 0xff9874]
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + 0.35
      const r = 0.35 + (i % 3) * 0.42
      const bh = 0.75 + (i % 3) * 0.28
      oval(g, cols[i % cols.length], cos(a) * r, bh, sin(a) * r, 0.38, 0.28, 0.38, 5)
    }
    return bake(g).geometry
  }

  // Contour-hugging dry-stone terrace retaining walls + dense multi-row blooming InstancedMeshes!
  const lavTransforms: { x: number; y: number; z: number; rot: number; s: number }[] = []
  const sunTransforms: { x: number; y: number; z: number; rot: number; s: number }[] = []
  const wildTransforms: { x: number; y: number; z: number; rot: number; s: number }[] = []
  const fHash = (a: number, b: number) => {
    const v = sin(a * 12.9898 + b * 78.233) * 43758.5453
    return v - Math.floor(v)
  }

  for (let r = 0; r < 8; r++) {
    const lipZ = -180.4 - 20 * r
    // Short contour-hugging dry-stone retaining wall segments along each terrace lip
    for (let x = 1106; x <= 1264; x += 6.8) {
      const distWinery = Math.hypot(x - 1185, lipZ + 255)
      if (distWinery < 26) continue
      if (mirrorRoads.near(x, lipZ, 7.2)) continue
      const hL = height(x - 3.0, lipZ)
      const hR = height(x + 3.0, lipZ)
      const wy = Math.min(hL, hR)
      const wall = finish(box(staticArch, stone, x, wy - 0.85, lipZ, 6.95, 3.2, 1.25), 'stone')
      wall.rotation.z = Math.atan2(hR - hL, 6.0) * 0.7
      const cap = finish(box(staticArch, stoneLight, x, wy + 0.8, lipZ, 7.05, 0.34, 1.48), 'stone')
      cap.rotation.z = wall.rotation.z
    }

    // 4 dense staggered flower rows filling the FULL 13m flat bench width + wildflower edges on risers!
    const benchDepths = [-2.2, -5.2, -8.4, -11.6]
    for (let rowIdx = 0; rowIdx < benchDepths.length; rowIdx++) {
      const baseZ = -180 - 20 * r + benchDepths[rowIdx]
      const xStep = 4.4
      for (let x = 1105 + (rowIdx % 2) * 2.1; x <= 1265; x += xStep) {
        const jx = (fHash(x, baseZ) - 0.5) * 1.45
        const jz = (fHash(baseZ, x) - 0.5) * 1.15
        const fx = x + jx
        const fz = baseZ + jz
        if (Math.hypot(fx - 1185, fz + 255) < 27) continue
        if (Math.hypot(fx - gazX, fz - gazZ) < 6.8) continue
        if (mirrorRoads.near(fx, fz, 5.8)) continue
        const fy = height(fx, fz) - 0.18
        const s = 0.88 + fHash(fx * 1.7, fz * 1.3) * 0.52
        const rot = fHash(fz * 2.1, fx * 0.9) * tau

        const isSun = r === 0 || r === 6 || (r === 3 && fx < 1185)
        const isRose = r === 4 && fx >= 1185
        if (isRose) {
          wildTransforms.push({ x: fx, y: fy, z: fz, rot, s: s * 1.15 })
        } else if (isSun) {
          sunTransforms.push({ x: fx, y: fy, z: fz, rot: (fHash(fx, fz) - 0.5) * 0.65, s: s * 1.05 })
        } else {
          lavTransforms.push({ x: fx, y: fy, z: fz, rot, s: s * 1.18 })
        }
      }
    }

    // Soften terrace risers & path borders with colorful wildflower clusters!
    const riserZ = -180 - 20 * r - 15.8
    for (let x = 1108; x <= 1262; x += 9.5) {
      const fx = x + (fHash(x, riserZ) - 0.5) * 3.5
      const fz = riserZ + (fHash(riserZ, x) - 0.5) * 2.2
      if (Math.hypot(fx - 1185, fz + 255) < 28) continue
      if (mirrorRoads.near(fx, fz, 5.4)) continue
      wildTransforms.push({
        x: fx,
        y: height(fx, fz) - 0.22,
        z: fz,
        rot: fHash(fx, fz) * tau,
        s: 0.9 + fHash(fz, fx) * 0.55,
      })
    }
  }

  const populateFlowers = (geo: T.BufferGeometry, list: typeof lavTransforms) => {
    const mesh = new T.InstancedMesh(geo, foliage, Math.max(1, list.length))
    const d = new T.Object3D()
    for (let i = 0; i < list.length; i++) {
      const it = list[i]
      d.position.set(it.x, it.y, it.z)
      d.rotation.set(0, it.rot, 0)
      d.scale.setScalar(it.s)
      d.updateMatrix()
      mesh.setMatrixAt(i, d.matrix)
    }
    mesh.count = list.length
    mesh.receiveShadow = true
    root.add(mesh)
  }
  populateFlowers(buildLavenderGeo(), lavTransforms)
  populateFlowers(buildSunflowerGeo(), sunTransforms)
  populateFlowers(buildWildflowerGeo(), wildTransforms)

  // 32 delicate fluttering cream-gold butterflies dancing above the flower terraces!
  const bfGeo = (() => {
    const g = new T.Group()
    box(g, 0xfff3c4, -0.32, 0.1, 0, 0.55, 0.05, 0.42).rotation.z = 0.35
    box(g, 0xffe082, 0.32, 0.1, 0, 0.55, 0.05, 0.42).rotation.z = -0.35
    return bake(g).geometry
  })()
  const butterflyCount = 32
  const flowerButterflies = new T.InstancedMesh(
    bfGeo,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    butterflyCount,
  )
  flowerButterflies.frustumCulled = false
  root.add(flowerButterflies)
  const butterflyAnchors = Array.from({ length: butterflyCount }, (_, i) => {
    const bx = 1120 + fHash(i, 3.1) * 130
    const bz = -184 - fHash(7.4, i) * 136
    return { x: bx, y: height(bx, bz) + 3.2 + (i % 4) * 1.1, z: bz, ph: i * 1.37 }
  })

  add(
    'flowerterraces',
    '紫金梯田花海',
    '山河志',
    '在悬崖海港北侧的山坡上，紫色薰衣草与金色向日葵铺成层层波浪梯田。',
    '海风拂过紫色与金黄交织的花坡，石砌庄园与柏树小径间飘来阵阵花香。',
    1185,
    ftY + 14,
    -255,
  )

  // Secret Crimson Sea-Cave Arch, Pilot's Stilt Boathouse & Museum-Grade Crimson Flying Boat at (1385, 0, 245)
  const cove = group(staticArch, 1385, 0, 245)
  // Organic sculpted red-terracotta natural sea-cave arch (clear ~50m x 40m fly-through opening at z = 203!)
  const coveArch = new T.Shape()
  coveArch.moveTo(-46, -12)
  coveArch.bezierCurveTo(-45, 22, -34, 48, -12, 54)
  coveArch.bezierCurveTo(6, 57, 22, 52, 34, 38)
  coveArch.bezierCurveTo(44, 25, 46, 8, 46, -12)
  coveArch.lineTo(25, -12)
  coveArch.bezierCurveTo(25, 18, 18, 38, 0, 41)
  coveArch.bezierCurveTo(-19, 39, -25, 18, -26, -12)
  coveArch.closePath()
  extrude(cove, sandstone, coveArch, 11.5, 1.5, 0, 0, -42)
  extrude(cove, sandDark, coveArch, 5.2, 0.9, 0, -1.6, -35.5)
  extrude(cove, sandWarm, coveArch, 5.2, 0.9, 0, 1.5, -48.5)
  for (const s of [-1, 1]) {
    // Asymmetric coastal red-rock cliff shoulders blending into the headland + lush cliff foliage
    const oy = s > 0 ? 5 : -2
    oval(cove, sandDark, s * 39, -3 + oy * 0.4, -42, 13.5, 11.5, 14.5, 8).rotation.z = -s * 0.18
    oval(cove, sandstone, s * 43, 14 + oy, -44, 12.5, 16.5, 13.5, 8).rotation.z = -s * 0.12
    oval(cove, 0x3f7e44, s * 28, 36 + oy * 0.5, -42, 8.8, 3.6, 8.2, 8)
    oval(cove, 0x5d9a50, s * 19, 46, -40, 6.5, 2.9, 6.2, 7)
    oval(cove, 0x74ab56, s * 10, 52, -43, 5.4, 2.5, 5.4, 7)
  }
  oval(cove, 0x4b8749, 0, 54.5, -42, 9.5, 2.8, 6.8, 8)
  // Timber pilot's jetty + stilt repair boathouse with pitched roof, open slipway, fuel drums & striped umbrella
  finish(box(cove, wood, -18, 1.7, 12, 24, 0.75, 6.2), 'wood')
  for (const px of [-28, -20, -12, -6])
    for (const pz of [9.3, 14.7]) tube(cove, wood, px, -0.5, pz, 0.35, 0.4, 5.0, 6)
  finish(box(cove, plaster, -31, 5.4, 12, 9.5, 6.8, 8.4), 'plaster')
  for (const s of [-1, 1]) {
    finish(box(cove, tile, -31, 10.0, 12 + s * 2.3, 11.2, 0.85, 5.4), 'tile').rotation.x = s * 0.42
  }
  finish(box(cove, 0xffd066, -26.1, 5.4, 12, 0.22, 2.2, 2.4), 'lit')
  // Red aviation fuel drums & striped beach umbrella on the jetty
  for (let d = 0; d < 3; d++) tube(cove, d === 1 ? gold : tile, -23 + d * 1.4, 2.8, 10.2, 0.55, 0.55, 1.45, 8)
  rod(cove, wood, 0.1, [-11, 2.0, 13.5], [-11, 5.6, 13.5])
  tube(cove, tile, -11, 5.7, 13.5, 0.25, 2.6, 0.85, 8)
  tube(cove, cream, -11, 5.76, 13.5, 0.22, 2.1, 0.7, 4)
  addWaver(root, 1385 - 15, 2.1, 245 + 12, { coat: 0x3b6884, hat: cream, scale: 1.4, yaw: 0.4 }, wavers)

  // Museum-grade Crimson Vintage Monoplane Flying Boat moored in the secret cove!
  const seaplane = group(root, 1385, 1.05, 245 + 10)
  seaplane.rotation.y = 0.65
  oval(seaplane, tile, 0, 1.4, 0, 1.32, 1.18, 5.4, 14)
  oval(seaplane, cream, 0, 0.42, -0.2, 1.18, 0.65, 4.7, 12)
  oval(seaplane, iron, 0, 2.1, 0.8, 0.52, 0.25, 0.85, 8) // open cockpit rim
  // Tapered crimson parasol wing with subtle cream ribs & wingtip floats on N-struts
  const wingShape = new T.Shape()
  wingShape.moveTo(-6.2, -0.85).lineTo(6.2, -0.85).bezierCurveTo(6.9, -0.85, 6.9, 0.85, 6.2, 0.85)
    .lineTo(-6.2, 0.85).bezierCurveTo(-6.9, 0.85, -6.9, -0.85, -6.2, -0.85)
  const spWing = extrude(seaplane, tile, wingShape, 0.24, 0.06, 0, 3.25, -0.7)
  spWing.rotation.x = -PI / 2
  for (const s of [-1, 1]) {
    rod(seaplane, iron, 0.08, [s * 0.78, 1.85, -0.7], [s * 1.7, 3.25, -0.7])
    rod(seaplane, iron, 0.07, [s * 3.8, 3.2, -1.1], [s * 3.8, 0.65, -0.7])
    rod(seaplane, iron, 0.07, [s * 3.8, 3.2, -0.2], [s * 3.8, 0.65, -0.3])
    oval(seaplane, cream, s * 3.8, 0.3, -0.5, 0.48, 0.42, 2.9, 8)
    tube(seaplane, cream, s * 5.0, 3.44, -0.7, 0.58, 0.58, 0.06, 14)
    tube(seaplane, jade, s * 5.0, 3.47, -0.7, 0.36, 0.36, 0.06, 14)
    tube(seaplane, tile, s * 5.0, 3.5, -0.7, 0.18, 0.18, 0.06, 12)
  }
  rod(seaplane, iron, 0.12, [0, 3.25, -0.7], [0, 4.48, -1.1])
  tube(seaplane, iron, 0, 4.55, -1.25, 0.58, 0.62, 1.75, 12).rotation.x = PI / 2
  tube(seaplane, brass, 0, 4.55, -2.1, 0.55, 0.42, 0.28, 12).rotation.x = PI / 2
  oval(seaplane, brass, 0, 4.55, -2.3, 0.24, 0.24, 0.32, 8)
  oval(seaplane, tile, 0, 2.48, 4.6, 0.18, 1.7, 1.2, 10)
  box(seaplane, tile, 0, 2.55, 4.5, 3.8, 0.16, 0.98)
  const bakedSeaplane = bake(seaplane)
  bakedSeaplane.castShadow = bakedSeaplane.receiveShadow = true
  const coveProp = group(seaplane, 0, 4.55, -2.35)
  box(coveProp, woodLight, 0, 0, 0, 0.15, 1.85, 0.06)
  bake(coveProp).castShadow = true
  add(
    'secretcove',
    '红岩秘密海湾',
    '山河志',
    '从悬崖海港向南绕过红岩岬角，穿过海上红岩巨拱即可发现停着红水上机的隐秘海湾。',
    '红岩拱门隔绝了外海波涛，清澈海湾里静静停泊着一架老式红翼水上飞机。',
    1385,
    18,
    245,
  )

  // ==========================================================================
  // 7. South — Sakura Caldera: Monumental 5-Tier Waterside Grand Onsen Ryokan,
  //    178m Vermilion Lake Bridge to Central Islet with Mid-Lake Pavilion,
  //    Miyajima-Scale Grand Water Torii & Lake Sanctuary, and Cascading Hot Springs
  // ==========================================================================
  const siX = -234,
    siZ = 1780,
    siY = 0
  const innPlinthBottom = -8.5
  const innPlinthTop = 5.6
  const innPlinthH = innPlinthTop - innPlinthBottom

  const inn = group(staticArch, siX, siY, siZ)
  inn.rotation.y = PI / 2 // local +Z faces due East (+X) straight across the crater lake to the Central Islet!

  // Monumental battered waterside castle-wall foundation (ishigaki) rising directly out of the emerald lake!
  finish(box(inn, stone, 0, innPlinthBottom + innPlinthH * 0.5, 0, 56, innPlinthH, 44), 'stone')
  finish(box(inn, stoneLight, 0, innPlinthTop + 0.3, 0, 57.6, 0.65, 45.6), 'stone')
  // Low waterside cedar boat-landing veranda + 2 moored lantern-lit yakatabune pleasure boats!
  finish(box(inn, wood, 0, 1.5, 25.5, 42, 0.7, 7.2), 'wood')
  for (let i = -4; i <= 4; i++) tube(inn, wood, i * 4.8, -3.5, 28.4, 0.38, 0.46, 10.5, 6)
  for (const [bx, bz, yaw] of [
    [16, 33.5, 0.14],
    [-16, 33.5, -0.18],
  ]) {
    const boat = group(inn, bx, 0.35, bz)
    boat.rotation.y = yaw
    oval(boat, wood, 0, 0.15, 0, 5.2, 0.9, 1.9, 10)
    box(boat, woodLight, 0, 0.72, 0, 6.2, 0.25, 2.4)
    for (const sx of [-2.4, 2.4]) for (const sz of [-0.95, 0.95]) tube(boat, tile, sx, 1.7, sz, 0.12, 0.14, 1.9, 6)
    finish(box(boat, 0x2f4d52, 0, 2.8, 0, 6.4, 0.55, 2.9), 'tile')
    finish(box(boat, 0xffd066, 0, 1.85, 1.1, 0.68, 0.82, 0.68), 'lit')
    finish(box(boat, 0xffd066, 0, 1.85, -1.1, 0.68, 0.82, 0.68), 'lit')
  }

  // Helper to add a finely crafted Japanese tiered roof with upturned corner eaves, cedar rafters & hanging lanterns
  const addJapaneseRoof = (
    parent: T.Group,
    y: number,
    w: number,
    d: number,
    roofCol: number,
    withLanterns: boolean,
  ) => {
    finish(box(parent, roofCol, 0, y, 0, w, 2.3, d), 'tile')
    for (const side of [-1, 1]) {
      const eaveZ = finish(box(parent, roofCol, 0, y + 1.45, side * d * 0.3, w + 3.8, 0.78, d * 0.52), 'tile')
      eaveZ.rotation.x = side * 0.24
      const eaveX = finish(box(parent, roofCol, side * w * 0.3, y + 1.45, 0, w * 0.52, 0.78, d + 3.4), 'tile')
      eaveX.rotation.z = -side * 0.24
      // Exposed dark cedar eave beam & vermilion underside fascia
      box(parent, wood, 0, y - 0.9, side * d * 0.48, w + 2.0, 0.58, 0.82)
      box(parent, tile, 0, y - 0.42, side * d * 0.5, w + 2.4, 0.35, 0.45)
    }
    if (withLanterns) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          rod(parent, iron, 0.06, [sx * (w * 0.48), y - 0.4, sz * (d * 0.48)], [sx * (w * 0.48), y - 2.4, sz * (d * 0.48)])
          finish(box(parent, 0xffca62, sx * (w * 0.48), y - 2.9, sz * (d * 0.48), 1.15, 1.6, 1.15), 'lit')
          box(parent, tile, sx * (w * 0.48), y - 2.05, sz * (d * 0.48), 1.25, 0.24, 1.25)
        }
      }
    }
  }

  // Helper to add glowing warm shoji screen walls with crisp cedar lattice mullions & vermilion balcony railings
  const addShojiTier = (parent: T.Group, y: number, w: number, h: number, d: number, wallCol: number, balcony: boolean) => {
    finish(box(parent, wallCol, 0, y, 0, w, h, d), 'plaster')
    // Corner cedar posts
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(parent, wood, sx * (w * 0.5 + 0.06), y, sz * (d * 0.5 + 0.06), 0.72, h + 0.2, 0.72)
    }
    // Glowing shoji windows + vertical timber lattice bars on front/back (+/- Z) and sides (+/- X)
    const spanZ = w * 0.74
    const spanX = d * 0.7
    for (const s of [-1, 1]) {
      finish(box(parent, 0xffd26a, 0, y + 0.2, s * (d * 0.5 + 0.08), spanZ, h * 0.5, 0.22), 'lit')
      finish(box(parent, 0xffd26a, s * (w * 0.5 + 0.08), y + 0.2, 0, 0.22, h * 0.5, spanX), 'lit')
      const bars = Math.max(4, Math.round(spanZ / 3.4))
      for (let b = 0; b <= bars; b++) {
        const bx = -spanZ * 0.5 + (b * spanZ) / bars
        box(parent, wood, bx, y + 0.2, s * (d * 0.5 + 0.16), 0.2, h * 0.52, 0.18)
      }
    }
    if (balcony) {
      const by = y - h * 0.5 + 0.25
      finish(box(parent, woodLight, 0, by, 0, w + 4.2, 0.52, d + 4.2), 'wood')
      // Vermilion lacquered engawa balustrade around all 4 sides
      for (const s of [-1, 1]) {
        box(parent, tile, 0, by + 1.45, s * (d * 0.5 + 1.95), w + 4.0, 0.26, 0.26)
        box(parent, tile, s * (w * 0.5 + 1.95), by + 1.45, 0, 0.26, 0.26, d + 4.0)
        for (let k = -4; k <= 4; k++) {
          box(parent, tile, (k * (w + 2.8)) / 8, by + 0.76, s * (d * 0.5 + 1.95), 0.22, 1.3, 0.22)
          box(parent, tile, s * (w * 0.5 + 1.95), by + 0.76, (k * (d + 2.8)) / 8, 0.22, 1.3, 0.22)
        }
      }
    }
  }

  // 5 Grand Stacked Spirited-Away-Scale Bathhouse Tiers (soaring ~59m directly above the emerald water!)
  const slateRoof = 0x2f4d52
  const slateRoofDeep = 0x243b40
  addShojiTier(inn, 10.8, 48, 10.2, 34, wood, true)
  addJapaneseRoof(inn, 17.0, 56, 41, slateRoofDeep, true)

  addShojiTier(inn, 22.8, 39, 8.8, 27.5, plaster, true)
  addJapaneseRoof(inn, 28.4, 46.5, 34.0, slateRoof, true)

  addShojiTier(inn, 33.6, 30.5, 7.8, 21.5, plaster, true)
  addJapaneseRoof(inn, 38.6, 37.5, 27.5, slateRoofDeep, true)

  addShojiTier(inn, 43.2, 22.5, 6.8, 16.0, plaster, true)
  addJapaneseRoof(inn, 47.6, 28.5, 21.5, slateRoof, true)

  addShojiTier(inn, 51.4, 14.5, 5.4, 10.6, plaster, false)
  addJapaneseRoof(inn, 55.2, 19.8, 15.2, slateRoofDeep, false)
  // Golden ridge beam + curved golden shachihoko roof finials crowning the 59m summit!
  box(inn, gold, 0, 57.4, 0, 16.2, 0.95, 1.05)
  for (const s of [-8.2, 8.2]) {
    oval(inn, gold, s, 58.6, 0, 0.78, 1.65, 0.78, 8)
    oval(inn, gold, s * 1.04, 59.7, 0, 0.48, 0.82, 0.48, 6)
  }

  // Grand Karahafu gilded lakeside entrance porch gable (+Z = facing East directly onto the Red Lake Bridge!)
  finish(box(inn, woodLight, 0, 5.3, 24.5, 24, 1.0, 11.5), 'wood')
  for (let i = -3; i <= 3; i++) tube(inn, wood, i * 3.6, -1.5, 28.8, 0.52, 0.62, 13.8, 6)
  finish(box(inn, slateRoof, 0, 13.4, 24.8, 15.5, 2.0, 8.5), 'tile')
  oval(inn, gold, 0, 14.8, 29.0, 4.6, 1.7, 0.52, 10) // golden karahafu arch crest
  for (const s of [-5.6, 5.6]) {
    tube(inn, tile, s, 9.4, 28.2, 0.58, 0.65, 7.8, 8)
    finish(box(inn, stone, s * 1.65, 6.8, 27.2, 1.9, 3.6, 1.9), 'stone')
    finish(box(inn, 0xffd066, s * 1.65, 9.5, 27.2, 1.45, 1.75, 1.45), 'lit')
    finish(box(inn, stoneLight, s * 1.65, 10.9, 27.2, 2.6, 0.8, 2.6), 'stone')
  }

  // North Waterside Rotenburo Hot-Bath Pavilion (+X = North over the emerald lake!)
  const northWing = group(inn, 35.5, 0, 2.0)
  finish(box(northWing, stone, 0, -0.5, 0, 19.5, 15.5, 19.5), 'stone')
  finish(box(northWing, stoneLight, 0, 7.4, 0, 20.4, 0.5, 20.4), 'stone')
  box(northWing, 0x3ec4c6, 0, 7.65, 0, 15.6, 0.45, 15.6)
  for (const sx of [-8.2, 8.2]) for (const sz of [-8.2, 8.2]) tube(northWing, tile, sx, 11.8, sz, 0.42, 0.48, 8.6, 6)
  addJapaneseRoof(northWing, 16.4, 22.5, 22.5, slateRoofDeep, true)
  oval(northWing, stone, 5.4, 8.6, -4.8, 2.8, 1.8, 2.4, 7)
  box(northWing, 0x8ef5f2, 3.6, 8.4, -4.0, 1.1, 2.0, 1.5).rotation.z = 0.35

  // South Waterside Two-Story Banquet & Tea-House Pavilion (-X = South over the lake, linked by vermilion sky-corridor!)
  const southWing = group(inn, -36.0, 0, -1.5)
  finish(box(southWing, stone, 0, -0.5, 0, 19.0, 14.5, 17.0), 'stone')
  finish(box(southWing, stoneLight, 0, 6.8, 0, 19.8, 0.45, 17.8), 'stone')
  addShojiTier(southWing, 11.4, 16.5, 8.2, 14.2, wood, true)
  addJapaneseRoof(southWing, 16.4, 21.5, 18.8, slateRoof, true)
  addShojiTier(southWing, 20.6, 11.5, 6.0, 10.2, plaster, true)
  addJapaneseRoof(southWing, 24.4, 15.8, 14.2, slateRoofDeep, true)
  box(southWing, gold, 0, 26.2, 0, 11.5, 0.65, 0.72)
  // High vermilion & cedar covered sky-bridge corridor connecting main hall to south banquet wing
  finish(box(inn, wood, -25.2, 12.2, -1.5, 8.5, 4.8, 5.6), 'wood')
  finish(box(inn, 0xffd26a, -25.2, 12.4, 1.4, 7.0, 2.2, 0.22), 'lit')
  finish(box(inn, 0xffd26a, -25.2, 12.4, -4.4, 7.0, 2.2, 0.22), 'lit')
  finish(box(inn, slateRoofDeep, -25.2, 15.4, -1.5, 9.6, 1.4, 7.2), 'tile')

  // Twin Rear Bathhouse Steam Chimney Towers (Yuya)
  for (const cx of [-14.5, 14.5]) {
    finish(box(inn, stone, cx, 21.0, -21.5, 5.8, 36.0, 5.8), 'stone')
    finish(box(inn, copper, cx, 40.2, -21.5, 7.6, 2.2, 7.6), 'tile')
    box(inn, gold, cx, 42.0, -21.5, 1.35, 1.5, 1.35)
  }

  // ==========================================================================
  // GRAND 178m VERMILION TIMBER LAKE BRIDGE (绯红湖心长桥: Ryokan -> Central Islet!)
  // Runs straight east along z = 1780 from x = -205 (Ryokan porch) to x = -27 (Central Islet)!
  // ==========================================================================
  const brX0 = -205
  const brX1 = -27
  const brSpan = brX1 - brX0 // 178m
  const bridgeY = (u: number) => {
    const s = sin(u * PI)
    return 5.3 + 7.8 * s * s
  }
  const brSegs = 46
  const segW = brSpan / brSegs
  for (let i = 0; i < brSegs; i++) {
    const u0 = i / brSegs
    const u1 = (i + 1) / brSegs
    const um = (u0 + u1) * 0.5
    const x0 = brX0 + u0 * brSpan
    const x1 = brX0 + u1 * brSpan
    const xm = (x0 + x1) * 0.5
    const y0 = bridgeY(u0)
    const y1 = bridgeY(u1)
    const ym = (y0 + y1) * 0.5
    const pitch = Math.atan2(y1 - y0, x1 - x0)
    const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.25

    // Cedar deck planks + bold vermilion structural side stringers
    const deck = finish(box(staticArch, woodLight, xm, ym, 1780, segLen, 0.65, 7.4), 'wood')
    deck.rotation.z = pitch
    for (const sz of [-3.75, 3.75]) {
      const beam = finish(box(staticArch, tile, xm, ym - 0.15, 1780 + sz, segLen + 0.15, 1.25, 0.58), 'wood')
      beam.rotation.z = pitch
      // Continuous upper & mid vermilion lacquered railings (ran-kan)
      rod(staticArch, tile, 0.16, [x0, y0 + 2.05, 1780 + sz], [x1, y1 + 2.05, 1780 + sz])
      rod(staticArch, tile, 0.11, [x0, y0 + 1.15, 1780 + sz], [x1, y1 + 1.15, 1780 + sz])
    }
    // Ornamental vermilion railing posts with gilded giboshi onion caps + glowing bonbori lanterns!
    if (i % 2 === 0) {
      for (const sz of [-3.75, 3.75]) {
        box(staticArch, tile, x0, y0 + 1.1, 1780 + sz, 0.34, 2.25, 0.34)
        oval(staticArch, gold, x0, y0 + 2.38, 1780 + sz, 0.3, 0.38, 0.3, 6)
      }
    }
    if (i > 1 && i < brSegs - 1 && i % 4 === 0 && Math.abs(i - brSegs / 2) > 2) {
      for (const sz of [-3.85, 3.85]) {
        tube(staticArch, tile, x0, y0 + 3.1, 1780 + sz, 0.16, 0.22, 4.4, 6)
        finish(box(staticArch, 0xffd268, x0, y0 + 5.5, 1780 + sz, 0.95, 1.25, 0.95), 'lit')
        finish(box(staticArch, slateRoofDeep, x0, y0 + 6.4, 1780 + sz, 1.45, 0.42, 1.45), 'tile')
      }
    }
    // Heavy cedar & stone water pilings with cross-bracing plunging cleanly to the crater lakebed!
    if (i > 0 && i % 4 === 0) {
      const pileH = y0 + 8.5
      for (const sz of [-3.1, 3.1]) {
        tube(staticArch, wood, x0, y0 - pileH * 0.5, 1780 + sz, 0.45, 0.56, pileH, 7)
        tube(staticArch, stone, x0, -0.5, 1780 + sz, 0.85, 1.0, 4.5, 7)
      }
      box(staticArch, tileDark, x0, y0 - 1.1, 1780, 0.65, 0.72, 7.6)
      rod(staticArch, wood, 0.22, [x0, y0 - 1.2, 1780 - 3.0], [x0, Math.max(1.2, y0 - 6.2), 1780 + 3.0])
      rod(staticArch, wood, 0.22, [x0, y0 - 1.2, 1780 + 3.0], [x0, Math.max(1.2, y0 - 6.2), 1780 - 3.0])
    }
  }

  // Mid-Lake Covered Vermilion Pagoda Bridge Pavilion (湖心桥亭 at x = -116, y = 13.1, z = 1780!)
  const midBrX = (brX0 + brX1) * 0.5
  const midBrY = bridgeY(0.5)
  const midPav = group(staticArch, midBrX, midBrY, 1780)
  finish(box(midPav, woodLight, 0, 0.05, 0, 14.5, 0.85, 13.6), 'wood')
  for (const sx of [-5.8, 5.8]) {
    for (const sz of [-5.6, 5.6]) {
      tube(midPav, tile, sx, 4.4, sz, 0.48, 0.55, 8.6, 8)
      tube(midPav, wood, sx, -10.5, sz, 0.56, 0.68, 21.5, 7)
      tube(midPav, stone, sx, -13.5, sz, 1.0, 1.2, 5.2, 7)
    }
  }
  for (const sz of [-6.4, 6.4]) {
    box(midPav, tile, 0, 1.4, sz, 14.2, 0.28, 0.28)
    box(midPav, tile, 0, 0.8, sz, 14.2, 0.22, 0.22)
  }
  addJapaneseRoof(midPav, 9.2, 17.8, 16.8, slateRoofDeep, true)
  addJapaneseRoof(midPav, 12.6, 11.4, 10.6, slateRoof, false)
  box(midPav, gold, 0, 14.4, 0, 8.4, 0.65, 0.72)
  oval(midPav, gold, 0, 15.8, 0, 0.65, 1.45, 0.65, 8)

  // Ceremonial Kabukimon Bridgehead Gate at Ryokan side (x = -204) + Vermilion Torii Landing Gate at Islet side (x = -29)!
  for (const s of [-4.2, 4.2]) {
    tube(staticArch, tile, brX0 + 1, 9.5, 1780 + s, 0.52, 0.62, 10.2, 8)
    tube(staticArch, tile, brX1 - 2, 10.4, 1780 + s, 0.55, 0.68, 12.8, 8)
    finish(box(staticArch, stone, brX1 - 2, 2.2, 1780 + s, 2.0, 5.5, 2.0), 'stone')
  }
  finish(box(staticArch, slateRoofDeep, brX0 + 1, 15.0, 1780, 4.6, 1.7, 12.8), 'tile')
  box(staticArch, gold, brX0 + 1, 16.2, 1780, 0.65, 0.5, 11.2)
  // West Islet Landing Torii welcoming bridge visitors straight to the Lake Shrine!
  box(staticArch, tile, brX1 - 2, 15.6, 1780, 1.5, 1.4, 13.8)
  box(staticArch, iron, brX1 - 2, 16.5, 1780, 1.8, 0.75, 15.2)
  box(staticArch, tile, brX1 - 2, 13.2, 1780, 1.1, 0.95, 11.6)
  box(staticArch, gold, brX1 - 2, 14.4, 1780, 1.15, 1.85, 1.4)
  // Stone ramp & flagstone walkway linking the Red Bridge landing (-27, 1780) seamlessly up to the Shrine courtyard!
  for (let s = 0; s < 5; s++) {
    const wx = brX1 + 1.5 + s * 3.4
    const wy = Math.max(5.0, height(wx, 1780) + 0.35)
    finish(box(staticArch, stoneLight, wx, wy - 1.5, 1780 + s * 0.7, 3.6, 3.8, 6.8), 'stone')
  }

  addWaver(root, brX0 + 12, bridgeY(0.06) + 0.4, 1780 - 2.2, { coat: 0xc8405a, hat: cream, scale: 1.6, yaw: 1.5 }, wavers)

  // Monumental Miyajima-Style Grand Water Torii (Ōtorii) + Grand Lake Shrine Sanctuary on Central Islet (0, y, 1780)
  const isletH = Math.max(2.0, height(0, 1780))
  const shrine = group(staticArch, 0, 0, 1780)

  // 1. Towering 28m Vermilion Four-Legged Water Torii (Ryōbu-Torii) greeting pilots from the northern water approach!
  const toriiZ = -28
  for (const s of [-1, 1]) {
    // Main colossal vermilion pillars standing down into the emerald water
    tube(shrine, tile, s * 10.2, 13.5, toriiZ, 1.25, 1.55, 29, 10)
    tube(shrine, iron, s * 10.2, 1.2, toriiZ, 1.75, 2.05, 4.8, 10) // dark water-line stone base (nemaki)
    // Flanking paired support buttress legs (Ryōbu-Torii signature!)
    for (const bz of [-4.6, 4.6]) {
      tube(shrine, tile, s * 10.2, 5.2, toriiZ + bz, 0.65, 0.85, 12.5, 8)
      finish(box(shrine, tileDark, s * 10.2, 11.8, toriiZ + bz, 1.9, 1.1, 2.1), 'tile')
    }
    box(shrine, tile, s * 10.2, 7.6, toriiZ, 0.95, 0.95, 10.8)
    box(shrine, tile, s * 10.2, 4.2, toriiZ, 0.85, 0.85, 10.6)
  }
  // Sweeping upturned Kasagi top beam + lower Nuki tie-beam + gilded calligraphy plaque (Gakuzuka)
  box(shrine, tile, 0, 26.2, toriiZ, 30.5, 2.2, 2.4)
  box(shrine, iron, 0, 27.6, toriiZ, 33.4, 1.05, 2.8)
  for (const s of [-1, 1]) {
    box(shrine, iron, s * 15.8, 28.4, toriiZ, 4.2, 1.1, 2.85).rotation.z = s * 0.34
    box(shrine, tile, s * 14.5, 26.9, toriiZ, 3.8, 1.6, 2.3).rotation.z = s * 0.28
  }
  box(shrine, tile, 0, 21.4, toriiZ, 25.4, 1.45, 1.65)
  box(shrine, gold, 0, 23.8, toriiZ, 2.4, 3.4, 1.8)
  box(shrine, iron, 0, 23.8, toriiZ - 0.95, 1.7, 2.6, 0.16)

  // 2. Flagstone Approach Walk + 6 Glowing Stone Tōrō Lanterns ascending from the Water Torii to the sanctuary
  for (let i = 0; i < 6; i++) {
    const lz = -19 + i * 3.6
    const ly = Math.max(0.8, height(0, 1780 + lz))
    finish(box(shrine, stoneLight, 0, ly + 0.2, lz, 5.2, 0.65, 3.4), 'stone')
    if (i % 2 === 0) {
      for (const s of [-5.2, 5.2]) {
        const sy = Math.max(0.5, height(s, 1780 + lz))
        finish(box(shrine, stone, s, sy + 1.8, lz, 1.5, 4.0, 1.5), 'stone')
        finish(box(shrine, 0xffd268, s, sy + 4.4, lz, 1.15, 1.35, 1.15), 'lit')
        finish(box(shrine, stoneLight, s, sy + 5.5, lz, 2.2, 0.7, 2.2), 'stone')
      }
    }
  }

  // 3. Grand Lake Shrine Sanctuary (Haiden + Honden) crowning the central crater islet!
  const sanc = group(shrine, 0, isletH, 5)
  finish(box(sanc, stone, 0, -1.2, 0, 22, 6.2, 18), 'stone')
  finish(box(sanc, stoneLight, 0, 2.0, 0, 23, 0.45, 19), 'stone')
  // Main Vermilion & Cedar Sanctuary Hall
  finish(box(sanc, plaster, 0, 5.6, 0, 16.5, 6.8, 12.6), 'plaster')
  for (const sx of [-7.6, -2.8, 2.8, 7.6]) {
    tube(sanc, tile, sx, 5.6, -6.6, 0.42, 0.48, 6.8, 8)
  }
  finish(box(sanc, 0xffd268, 0, 5.8, -6.4, 8.8, 3.6, 0.24), 'lit')
  finish(box(sanc, 0xffd268, 0, 5.8, 6.4, 8.8, 3.6, 0.24), 'lit')
  // Sweeping double-tiered shrine roof (bronze-slate tile with vermilion underside & golden Chigi/Katsuogi!)
  addJapaneseRoof(sanc, 10.2, 22.5, 17.5, slateRoofDeep, true)
  addJapaneseRoof(sanc, 13.8, 15.2, 11.4, slateRoof, false)
  box(sanc, gold, 0, 15.6, 0, 13.8, 0.78, 0.85)
  for (const s of [-5.8, 5.8]) {
    rod(sanc, gold, 0.28, [s, 14.4, -2.2], [s, 18.6, 2.2])
    rod(sanc, gold, 0.28, [s, 14.4, 2.2], [s, 18.6, -2.2])
  }
  for (let k = -2; k <= 2; k++) {
    tube(sanc, gold, k * 2.2, 16.2, 0, 0.34, 0.34, 2.4, 8).rotation.x = PI / 2
  }
  // Vermilion perimeter Tamagaki shrine fence & lakeside wooden boat landing
  for (const s of [-10.5, 10.5]) {
    box(sanc, tile, s, 3.4, 0, 0.35, 2.2, 16.8)
  }
  finish(box(shrine, wood, 16, 1.6, -8, 14, 0.6, 4.4), 'wood')
  for (const px of [11, 16, 21]) for (const pz of [-9.8, -6.2]) tube(shrine, wood, px, -0.8, pz, 0.3, 0.34, 5.2, 6)

  add(
    'sakurainn',
    '绯樱温泉旅馆',
    '山河志',
    '向南飞入绯樱火口湖西岸水畔，五层青黛朱檐的临水汤屋以朱红长桥直通湖心社殿。',
    '满山樱瓣随火山口微风飘过五层朱红回廊与湖心红桥，入夜时整座临水汤屋与长桥在碧波间倒映出万点灯火。',
    siX,
    siY + 32,
    siZ,
  )

  // ==========================================================================
  // Grand Expanded Cascading Travertine Hot Springs Resort (9-Pool Amphitheater +
  // Animated Geothermal Water Shader + 3-Wing Traditional Onsen Bathhouse!)
  // ==========================================================================
  const hotSpringTime = { value: 0 }
  const hotSpringWaterMat = new T.ShaderMaterial({
    uniforms: {
      uTime: hotSpringTime,
      uSunDir: { value: new T.Vector3(0.55, 0.72, 0.42).normalize() },
    },
    transparent: true,
    depthWrite: true,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        // Gentle concentric geothermal spring ripples + cross-breeze wavelets
        float w1 = sin(r * 13.0 - uTime * 2.2);
        float w2 = sin(vWorldPos.x * 0.52 + vWorldPos.z * 0.44 + uTime * 1.45);
        float w3 = cos(vWorldPos.x * 0.36 - vWorldPos.z * 0.62 - uTime * 1.15);
        float ripple = (w1 * 0.42 + w2 * 0.32 + w3 * 0.26);
        vec3 N = normalize(vec3(
          (cos(r * 13.0 - uTime * 2.2) * p.x * 0.08 + cos(vWorldPos.x * 0.52 + uTime * 1.45) * 0.055),
          1.0,
          (cos(r * 13.0 - uTime * 2.2) * p.y * 0.08 - sin(vWorldPos.z * 0.62 + uTime * 1.15) * 0.055)
        ));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        // Luminous milky-jade travertine shallow edge -> rich translucent mineral turquoise center
        vec3 deepJade = vec3(0.055, 0.38, 0.43);
        vec3 midTurq = vec3(0.22, 0.70, 0.65);
        vec3 rimMilky = vec3(0.68, 0.96, 0.94);
        float edgeMask = smoothstep(0.62, 0.99, r);
        vec3 col = mix(deepJade, midTurq, smoothstep(0.05, 0.72, r) + ripple * 0.09);
        col = mix(col, rimMilky, edgeMask * 0.74);
        // Shimmering animated underwater caustic veins
        float caustic = pow(max(0.0, 0.5 + 0.5 * sin(vWorldPos.x * 0.85 + w2 * 1.6 + uTime) * cos(vWorldPos.z * 0.85 + w3 * 1.5 - uTime * 0.85)), 3.0);
        col += vec3(0.13, 0.23, 0.19) * caustic * (1.0 - edgeMask * 0.4);
        // Crisp Fresnel sky reflection & sun specular glints
        vec3 skyTint = vec3(0.84, 0.95, 0.99);
        col = mix(col, skyTint, fresnel * 0.35);
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 54.0);
        col += vec3(1.0, 0.97, 0.88) * spec * 0.88;
        // Delicate mineral foam ring kissing the travertine rim
        float foam = smoothstep(0.89, 0.985, r + ripple * 0.025);
        col = mix(col, vec3(0.95, 0.99, 0.99), foam * 0.62);
        gl_FragColor = vec4(col, 0.92);
      }
    `,
  })

  const cascadeWaterMat = new T.ShaderMaterial({
    uniforms: { uTime: hotSpringTime },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float flow = vUv.y * 5.0 + uTime * 2.6;
        float streak1 = 0.5 + 0.5 * sin(vUv.x * 18.0 + sin(flow) * 1.2);
        float streak2 = 0.5 + 0.5 * sin(flow * 2.4 + vUv.x * 9.0);
        float foam = smoothstep(0.35, 0.9, streak1 * 0.55 + streak2 * 0.45);
        vec3 col = mix(vec3(0.36, 0.86, 0.88), vec3(0.95, 0.99, 1.0), foam * 0.78);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float alpha = (0.58 + 0.34 * foam) * edgeFade;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  })

  const hsX = 250,
    hsZ = 1758,
    hsY = Math.max(10, height(hsX, hsZ))
  const springOrigins = buildSprings(staticArch, root, hotSpringWaterMat, cascadeWaterMat)
  // Add twin Ryokan bathhouse steam chimneys into the gentle rising geothermal steam plumes!
  springOrigins.push(new T.Vector3(siX - 21.5, siY + 42.5, siZ - 14.5))
  springOrigins.push(new T.Vector3(siX - 21.5, siY + 42.5, siZ + 14.5))

  // Grand 3-Tier Expanded Onsen Main Bathhouse Complex crowning the upper amphitheater (bhX = 338, bhZ = 1758!)
  const bhX = 338,
    bhZ = 1758
  const bhY = Math.max(22, height(bhX, bhZ))
  const bathhouse = group(staticArch, bhX, bhY, bhZ)
  bathhouse.rotation.y = -0.14

  // Monumental battered stone foundation + wide cantilevered cedar viewing terrace overlooking all 9 pools!
  finish(box(bathhouse, stone, 0, -2.2, 0, 38, 12.6, 28), 'stone')
  finish(box(bathhouse, stoneLight, 0, 4.25, 0, 39.2, 0.55, 29.2), 'stone')
  finish(box(bathhouse, woodLight, -22.5, 4.5, 0, 8.8, 0.65, 27.6), 'wood')
  for (const sz of [-12, -6, 0, 6, 12]) {
    tube(bathhouse, wood, -26.2, -1.8, sz, 0.42, 0.5, 12.8, 6)
    box(bathhouse, tile, -26.5, 5.4, sz, 0.28, 1.8, 0.28)
  }
  for (const side of [-1, 1]) box(bathhouse, tile, -26.5, 6.2, side*8, 0.28, 0.28, 11.6)

  // Grand 3-Tier Kyoto Onsen Hall (~35m tall!)
  addShojiTier(bathhouse, 9.6, 32.0, 9.8, 22.8, wood, true)
  addJapaneseRoof(bathhouse, 15.6, 38.8, 29.2, slateRoofDeep, true)
  addShojiTier(bathhouse, 21.2, 23.6, 8.2, 16.8, plaster, true)
  addJapaneseRoof(bathhouse, 26.4, 29.8, 22.4, slateRoof, true)
  addShojiTier(bathhouse, 30.8, 15.2, 6.2, 11.2, plaster, false)
  addJapaneseRoof(bathhouse, 34.8, 20.6, 15.8, slateRoofDeep, false)
  box(bathhouse, gold, 0, 36.8, 0, 15.4, 0.85, 0.92)
  for (const s of [-7.6, 7.6]) oval(bathhouse, gold, s, 38.0, 0, 0.65, 1.45, 0.65, 8)
  // Karahafu entrance porch & indigo/vermilion noren bath curtains facing the steaming terraces (-X)
  finish(box(bathhouse, slateRoof, -18.5, 11.6, 0, 6.8, 1.6, 11.5), 'tile')
  oval(bathhouse, gold, -21.9, 12.6, 0, 0.45, 1.25, 3.6, 10)
  for (const nz of [-3.4, -1.1, 1.1, 3.4]) {
    box(bathhouse, nz < 0 ? 0x24557a : tile, -19.2, 8.6, nz, 0.16, 2.4, 1.8)
  }

  // North Covered Open-Air Cedar Rotenburo Pavilion Wing (z = -24, with live animated geothermal pool!)
  const bhNorth = group(bathhouse, -2, 0, -24.5)
  finish(box(bhNorth, stone, 0, -2.5, 0, 21, 13.0, 18.5), 'stone')
  finish(box(bhNorth, stoneLight, 0, 4.2, 0, 21.8, 0.48, 19.3), 'stone')
  for (const sx of [-8.8, 8.8]) for (const sz of [-7.8, 7.8]) tube(bhNorth, tile, sx, 9.2, sz, 0.42, 0.48, 10.2, 6)
  addJapaneseRoof(bhNorth, 14.6, 24.5, 21.8, slateRoof, true)
  // Live animated water inside the upper covered cedar rotenburo bath!
  const northPoolWorld = new T.Vector3(-2, 4.55, -24.5)
  northPoolWorld.applyAxisAngle(new T.Vector3(0, 1, 0), -0.14).add(new T.Vector3(bhX, bhY, bhZ))
  const northPoolDisc = new T.Mesh(new T.CircleGeometry(7.2, 24), hotSpringWaterMat)
  northPoolDisc.rotation.x = -PI / 2
  northPoolDisc.position.copy(northPoolWorld)
  root.add(northPoolDisc)

  // South Two-Story Tea & Rest Lounge Wing (z = +24, linked by a covered cedar sky-gallery!)
  const bhSouth = group(bathhouse, 1, 0, 24.0)
  finish(box(bhSouth, stone, 0, -2.5, 0, 20, 13.0, 16.5), 'stone')
  finish(box(bhSouth, stoneLight, 0, 4.2, 0, 20.8, 0.48, 17.3), 'stone')
  addShojiTier(bhSouth, 8.8, 17.5, 8.4, 14.2, wood, true)
  addJapaneseRoof(bhSouth, 13.8, 22.4, 18.6, slateRoofDeep, true)
  addShojiTier(bhSouth, 18.2, 11.8, 6.0, 9.8, plaster, true)
  addJapaneseRoof(bhSouth, 22.0, 16.0, 13.8, slateRoof, false)
  box(bhSouth, gold, 0, 23.8, 0, 11.2, 0.65, 0.7)
  // Covered cedar connecting bridge between main bathhouse and south lounge
  finish(box(bathhouse, wood, 0, 9.6, 14.8, 6.2, 4.8, 6.6), 'wood')
  finish(box(bathhouse, 0xffd268, -3.2, 9.8, 14.8, 0.2, 2.2, 5.0), 'lit')
  finish(box(bathhouse, slateRoofDeep, 0, 12.6, 14.8, 7.6, 1.3, 7.2), 'tile')

  // Rear Bathhouse Steam Chimney Tower
  finish(box(bathhouse, stone, 14.5, 16.0, -8.5, 4.8, 28.0, 4.8), 'stone')
  finish(box(bathhouse, copper, 14.5, 30.8, -8.5, 6.2, 1.8, 6.2), 'tile')
  springOrigins.push(new T.Vector3(bhX + 14.5, bhY + 32, bhZ - 8.5))

  addWaver(root, bhX - 24, bhY + 4.9, bhZ + 2, { coat: 0xc8405a, hat: cream, scale: 1.6, yaw: -1.6 }, wavers)

  // Softer, lighter rising steam wisps so the shimmering turquoise water & grand bathhouse shine cleanly!
  const springSteamCount = 38
  const springSteam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1.55, 1),
    new T.MeshBasicMaterial({ color: 0xfffef9, transparent: true, opacity: 0.2, depthWrite: false }),
    springSteamCount,
  )
  springSteam.frustumCulled = false
  root.add(springSteam)
  add(
    'hotsprings',
    '翠玉温泉梯池',
    '山河志',
    '在绯樱火口湖东岸坡地上，九座扇形石灰华泉池蓄满波光潋滟的翠玉温泉，顶峰矗立着三翼温泉大浴场。',
    '火山地热温暖了层层叠叠的翠玉泉池与飞瀑，微风拂过时涟漪与轻雾在三层朱栏汤屋前闪烁。',
    hsX + 42,
    hsY + 22,
    hsZ,
  )

  // ==========================================================================
  // 8. West — Basalt Wind Plateau: Grand Highland Airship Port Base +
  //    Museum-Grade Expedition Zeppelin & Giant Lattice Sail Wind Towers + Kites
  // ==========================================================================
  const adX = -1760,
    adZ = -65,
    adY = Math.max(82, height(adX, adZ))
  const dock = group(staticArch, adX, adY, adZ)
  const basaltStone = 0x545e69
  const basaltLight = 0x848e98
  const dockApron = 0x69737d

  // 8a. Monumental Stepped Basalt Fortress Terrace & Airfield Apron (104m x 82m, deeply rooted into mesa!)
  finish(box(dock, basaltStone, 0, -2.5, 0, 104, 16.0, 82), 'stone')
  finish(box(dock, basaltLight, 0, 5.65, 0, 105.6, 0.55, 83.6), 'stone')
  box(dock, dockApron, 0, 5.98, 2, 98, 0.16, 76)
  // Painted compass-rose landing pad markings & runway guide stripes on the basalt apron
  ring(dock, gold, 0, 6.12, 22, 11.5, 0.35, 4, 24).rotation.x = PI / 2
  box(dock, cream, 0, 6.12, 22, 18.0, 0.08, 0.7)
  box(dock, cream, 0, 6.12, 22, 0.7, 0.08, 18.0)
  for (let i = -3; i <= 3; i++) {
    box(dock, gold, i * 12, 6.12, -26, 5.5, 0.08, 0.55)
  }
  // Low stone safety parapet bollards + 8 warm amber apron floodlight masts encircling the airfield
  for (const sx of [-50, -25, 0, 25, 50]) {
    for (const sz of [-39, 39]) {
      box(dock, basaltLight, sx, 6.45, sz, 1.3, 1.2, 1.3)
      if (Math.abs(sx) === 50 || Math.abs(sx) === 25) {
        tube(dock, iron, sx, 11.8, sz, 0.16, 0.24, 11.2, 6)
        box(dock, iron, sx, 17.5, sz, 1.4, 0.45, 0.8)
        finish(box(dock, 0xffd878, sx, 17.1, sz, 1.15, 0.55, 0.65), 'lit')
      }
    }
  }
  // Grand eastern basalt entrance ramp descending seamlessly toward the plateau supply road (+X)
  for (let st = 0; st < 6; st++) {
    finish(box(dock, basaltLight, 53.5 + st * 2.2, 5.2 - st * 0.9, 2, 2.6, 1.2, 14), 'stone')
  }

  // 8b. Grand Barrel-Vaulted Airship Maintenance Hangar (West Apron: x = -34, z = -14)
  const hangar = group(dock, -34, 6.0, -14)
  finish(box(hangar, basaltStone, 0, 4.8, 0, 24, 9.6, 30), 'stone')
  finish(box(hangar, plaster, 0, 5.2, 0, 22.8, 8.2, 28.8), 'plaster')
  // Curved arched corrugated copper-teal barrel hangar roof with steel truss ribs
  finish(tube(hangar, copper, 0, 9.6, 0, 12.2, 12.2, 31.4, 14), 'tile').rotation.x = PI / 2
  for (const rz of [-14, -7, 0, 7, 14]) {
    ring(hangar, iron, 0, 9.6, rz, 12.35, 0.32, 6, 20)
  }
  // Huge open south hangar bay doorway glowing warmly inside + sliding steel door panels
  box(hangar, iron, 0, 4.8, 15.1, 14.5, 9.2, 0.35)
  finish(box(hangar, 0xffcf6a, 0, 4.6, 15.22, 11.2, 7.6, 0.18), 'lit')
  for (const s of [-1, 1]) {
    box(hangar, 0x3b5868, s * 9.5, 4.8, 15.35, 4.8, 9.0, 0.35)
    for (const wz of [-9, 0, 9]) {
      finish(box(hangar, 0xffd26a, s * 11.5, 5.4, wz, 0.24, 3.0, 4.6), 'lit')
    }
  }
  // Brick workshop boiler chimney beside the hangar
  finish(tube(hangar, tileDark, -13.5, 11.5, -10, 0.85, 1.45, 23, 8), 'stone')
  ring(hangar, iron, -13.5, 22.2, -10, 1.0, 0.22, 6, 10).rotation.x = PI / 2

  // 8c. Twin Riveted Hydrogen Gasometer Storage Tanks & Copper Supply Piping (East Apron: x = +35, z = -16)
  for (const gz of [-24, -7]) {
    const gas = group(dock, 35, 6.0, gz)
    finish(tube(gas, basaltLight, 0, 0.8, 0, 7.4, 7.8, 1.6, 14), 'stone')
    finish(tube(gas, 0xd8dfd8, 0, 6.2, 0, 6.6, 6.6, 9.8, 16), 'plaster')
    oval(gas, copper, 0, 11.0, 0, 6.7, 2.4, 6.7, 14)
    for (const ry of [3.5, 7.5, 10.8]) {
      ring(gas, iron, 0, ry, 0, 7.1, 0.2, 6, 18).rotation.x = PI / 2
    }
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6
      tube(gas, iron, cos(a) * 7.1, 6.6, sin(a) * 7.1, 0.18, 0.22, 12.2, 5)
    }
  }
  // Overhead brass gas-transfer pipeline connecting gasometers to the mooring tower!
  rod(dock, brass, 0.36, [28, 14.5, -14], [15, 14.5, -2])
  rod(dock, brass, 0.32, [28, 14.5, -22], [28, 14.5, -8])

  // 8d. Two-Story Terminal & Weather Station Lodge + Cargo Yard + Parked Supply Truck (SW Apron: x = -33, z = +23)
  const lodge = group(dock, -33, 6.0, 23)
  finish(box(lodge, basaltStone, 0, 1.4, 0, 22, 2.8, 15), 'stone')
  finish(box(lodge, plaster, 0, 7.4, 0, 20.5, 9.4, 13.6), 'plaster')
  finish(box(lodge, wood, 0, 7.4, 0, 21.0, 0.45, 14.1), 'wood')
  for (const s of [-1, 1]) {
    finish(box(lodge, copper, 0, 13.8, s * 3.8, 22.6, 0.9, 8.8), 'tile').rotation.x = s * 0.42
  }
  box(lodge, brass, 0, 15.6, 0, 23.0, 0.65, 0.8)
  for (const wx of [-6.5, -2.2, 2.2, 6.5]) {
    for (const wy of [5.2, 9.6]) {
      finish(box(lodge, 0xffd268, wx, wy, 6.9, 2.0, 2.3, 0.2), 'lit')
      finish(box(lodge, 0xffd268, wx, wy, -6.9, 2.0, 2.3, 0.2), 'lit')
    }
  }
  // Cargo crates, aviation fuel barrels & vintage supply truck parked beside the terminal
  for (let c = 0; c < 4; c++) {
    box(dock, c % 2 ? wood : woodLight, -16 + c * 2.4, 7.1, 24, 2.0, 2.1, 2.0)
    tube(dock, c % 2 ? tile : gold, -18 + c * 1.4, 7.0, 18.5, 0.58, 0.58, 1.6, 8)
  }
  const truck = group(dock, 28, 6.08, 24)
  truck.rotation.y = -0.6
  box(truck, iron, 0, 0.7, 0, 2.3, 0.42, 6.8)
  box(truck, tile, 0, 1.5, 2.0, 2.4, 1.5, 2.2)
  box(truck, 0xffe490, 0, 1.85, 2.2, 2.45, 0.65, 1.5)
  box(truck, wood, 0, 1.35, -1.2, 2.5, 1.1, 4.1)
  box(truck, cream, 0, 2.25, -1.2, 2.25, 1.1, 3.6)
  for (const wz of [-2.2, 2.2]) for (const sx of [-1.2, 1.2]) tube(truck, 0x22262c, sx, 0.55, wz, 0.55, 0.55, 0.36, 8).rotation.z = PI / 2

  // Twin tall striped windsock masts on the east edge of the apron
  for (const wz of [12, 32]) {
    tube(dock, iron, 44, 14.5, wz, 0.18, 0.28, 17, 6)
    tube(dock, tile, 46.8, 22.0, wz, 0.45, 1.05, 5.2, 8).rotation.z = -PI / 2.2
    tube(dock, cream, 45.8, 22.1, wz, 0.75, 0.92, 1.6, 8).rotation.z = -PI / 2.2
  }

  // 8e. Iconic Twin-Tower Riveted Basalt & Steel Mooring Gantry + Glazed Dispatch Dome (~52m tall!)
  for (const s of [-1, 1]) {
    finish(tube(dock, 0x333c46, s * 15, 25, -4, 2.4, 5.2, 42, 8), 'stone')
    for (const ry of [13, 25, 37]) ring(dock, brass, s * 15, ry, -4, 4.7 - ry * 0.04, 0.42, 6, 16).rotation.x = PI / 2
    finish(box(dock, 0xffd166, s * 15, 47.4, -4, 2.1, 2.6, 2.1), 'lit')
    tube(dock, brass, s * 15, 50.6, -4, 0.12, 0.24, 4.2, 6)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = -15 + i * 7.5
      rod(dock, iron, 0.38, [x, 30, -4 + sign * 2.6], [x + 3.75, 24.5, -4 + sign * 2.6])
      rod(dock, iron, 0.38, [x + 3.75, 24.5, -4 + sign * 2.6], [x + 7.5, 30, -4 + sign * 2.6])
    }
    box(dock, iron, 0, 24.5, -4 + sign * 2.6, 30, 0.75, 0.75)
    box(dock, brass, 0, 33.4, -4 + sign * 3.0, 30, 0.34, 0.34)
  }
  finish(box(dock, wood, 0, 30.8, -4, 30, 2.2, 6.2), 'wood')
  // Elevated covered steel passenger boarding gangway reaching south toward the moored Zeppelin gondola!
  finish(box(dock, iron, 0, 33.2, 10.5, 4.2, 0.65, 22.5), 'wood')
  for (const s of [-2.0, 2.0]) {
    box(dock, brass, s, 34.4, 10.5, 0.16, 1.5, 22.2)
    for (const gz of [2, 8, 14, 20]) tube(dock, iron, s, 35.6, gz, 0.12, 0.14, 3.6, 5)
  }
  finish(box(dock, copper, 0, 37.5, 10.5, 4.6, 0.45, 22.6), 'tile')
  // Central Panoramic Dispatch Control Cabin + Copper Observatory Dome & Weather Mast!
  finish(box(dock, plaster, 0, 35.8, -4, 9.2, 7.2, 8.2), 'plaster')
  finish(box(dock, 0xffd46e, 0, 36.0, 0.22, 6.8, 2.8, 0.25), 'lit')
  finish(box(dock, 0xffd46e, 0, 36.0, -8.22, 6.8, 2.8, 0.25), 'lit')
  finish(tube(dock, copper, 0, 41.8, -4, 0.5, 5.8, 4.8, 10), 'tile')
  oval(dock, brass, 0, 44.8, -4, 0.7, 1.1, 0.7, 8)
  rod(dock, brass, 0.12, [0, 45.2, -4], [0, 50.5, -4])
  addWaver(root, adX + 8, adY + 6.4, adZ + 18, { coat: 0x265c78, hat: 0xf4c862, scale: 1.55, yaw: 0.4 }, wavers)
  addPerson(dock, -6, 6.2, 18, { coat: 0xc33d24, hat: cream, scale: 1.45, yaw: -0.6 })

  // 8f. Museum-Grade Grand Meteorological Expedition Zeppelin (Sculpted Lathe Hull + 2-Deck Glass Gondola + 4 Props!)
  const mooredShip = group(root, adX, adY + 50, adZ + 38)
  // True aerodynamic teardrop Zeppelin hull profile (fuller bow at -Z, graceful tapered tail at +Z!)
  const zepProfile: [number, number][] = [
    [0.01, -43.5],
    [3.8, -40.5],
    [7.8, -34.0],
    [10.8, -24.5],
    [12.5, -13.0],
    [12.9, -2.0],
    [12.3, 9.5],
    [10.5, 20.5],
    [7.6, 30.5],
    [3.8, 38.5],
    [0.01, 43.0],
  ]
  const zepRadiusAt = (z: number) => {
    for (let k = 0; k < zepProfile.length - 1; k++) {
      const [r0, z0] = zepProfile[k]
      const [r1, z1] = zepProfile[k + 1]
      if (z >= z0 && z <= z1) {
        const u = (z - z0) / (z1 - z0)
        return r0 + (r1 - r0) * u
      }
    }
    return 1
  }
  const hullMesh = lathe(mooredShip, 0xf4efe3, zepProfile, 0, 0, 0, 28)
  hullMesh.rotation.x = PI / 2
  // Lower slate-navy aerodynamic keel belly fairing + 6 gilded circumferential structural ribs!
  oval(mooredShip, 0x355066, 0, -9.2, -3, 6.8, 3.8, 28, 16)
  for (const bz of [-30, -18, -6, 6, 18, 29]) {
    const r = zepRadiusAt(bz)
    ring(mooredShip, Math.abs(bz) < 10 ? gold : brass, 0, 0, bz, r + 0.16, 0.34, 8, 28)
  }
  // Crisp curve-hugging crimson & gold equatorial expedition stripes following the exact hull profile!
  const stripeZs = [-22, -12, -2, 8, 18]
  for (const s of [-1, 1]) {
    for (let k = 0; k < stripeZs.length - 1; k++) {
      const z0 = stripeZs[k],
        z1 = stripeZs[k + 1]
      const r0 = zepRadiusAt(z0) + 0.18
      const r1 = zepRadiusAt(z1) + 0.18
      taperRod(mooredShip, tile, 0.56, 0.56, [s * r0, 0.1, z0], [s * r1, 0.1, z1], 7)
      taperRod(mooredShip, gold, 0.22, 0.22, [s * (r0 + 0.05), 1.05, z0], [s * (r1 + 0.05), 1.05, z1], 6)
      taperRod(mooredShip, gold, 0.22, 0.22, [s * (r0 + 0.05), -0.85, z0], [s * (r1 + 0.05), -0.85, z1], 6)
    }
  }
  // Dorsal observation spine walkway + glazed brass top astrodome cupola on the Zeppelin's back!
  box(mooredShip, brass, 0, 12.9, -4, 1.6, 0.55, 22)
  tube(mooredShip, copper, 0, 13.7, -8, 1.8, 2.2, 1.6, 10)
  oval(mooredShip, 0xffe488, 0, 14.8, -8, 1.75, 1.35, 1.75, 10)
  oval(mooredShip, brass, 0, 16.2, -8, 0.35, 0.55, 0.35, 6)
  // Riveted copper-brass bow mooring cap + taut steel hawser cable linking cleanly to the mooring tower!
  oval(mooredShip, copper, 0, 0, -42.2, 3.6, 3.6, 3.8, 14)
  oval(mooredShip, brass, 0, 0, -44.6, 1.35, 1.35, 1.6, 10)
  rod(mooredShip, iron, 0.2, [0, 0, -44.8], [0, -6.5, -49.5])

  // Grand Two-Deck Streamlined Glass & Brass Expedition Passenger Gondola (~26m long!)
  oval(mooredShip, 0x263a49, 0, -14.2, -4, 3.8, 3.1, 14.5, 16)
  box(mooredShip, cream, 0, -13.2, -4, 6.2, 1.15, 16.5)
  box(mooredShip, 0xffd874, 0, -14.2, -4, 6.6, 1.8, 17.5)
  box(mooredShip, brass, 0, -15.4, -4, 6.0, 0.36, 18.8)
  // Forward panoramic bridge nose + stern observation deck railing
  oval(mooredShip, 0xffe692, 0, -13.8, -14.2, 2.7, 1.6, 3.4, 10)
  box(mooredShip, wood, 0, -15.2, 9.6, 4.4, 0.38, 4.4)
  for (const sx of [-2.1, 2.1]) rod(mooredShip, brass, 0.1, [sx, -14.0, 7.6], [sx, -14.0, 11.6])
  // Diagonal suspension cables tying gondola & outriggers cleanly into hull frame ribs
  for (const s of [-1, 1]) {
    for (const cz of [-14, -6, 2, 10]) {
      rod(mooredShip, iron, 0.1, [s * 2.8, -12.6, cz], [s * 8.6, -8.5, cz])
    }
  }
  // Sculpted Swept Cruciform Tail Stabilizers with Cream/Gold Trim & Diagonal Guy Wires!
  const finShape = new T.Shape()
  finShape.moveTo(0, 0).lineTo(15.5, 0).lineTo(17.5, 9.2).lineTo(6.8, 9.4).closePath()
  for (let fi = 0; fi < 4; fi++) {
    const finHolder = group(mooredShip, 0, 0, 18.0)
    finHolder.rotation.z = (fi * PI) / 2
    const finMesh = extrude(finHolder, tile, finShape, 0.48, 0.08, 0, 6.8, 0)
    finMesh.rotation.y = -PI / 2
    // Gilded rudder trailing edge stripe
    box(finHolder, gold, 0, 11.6, 16.8, 0.56, 8.4, 1.15)
  }
  // 4 Streamlined Brass-and-Crimson Engine Nacelles on Winglet Outriggers + Exhaust Pipes!
  for (const s of [-1, 1]) {
    for (const ez of [-9.5, 3.5]) {
      rod(mooredShip, iron, 0.32, [s * 3.0, -13.4, ez], [s * 9.4, -10.8, ez])
      rod(mooredShip, brass, 0.16, [s * 5.8, -9.2, ez], [s * 9.4, -10.8, ez])
      oval(mooredShip, tile, s * 9.6, -10.8, ez, 1.4, 1.35, 3.8, 12)
      oval(mooredShip, brass, s * 9.6, -10.8, ez - 3.2, 1.1, 1.1, 1.2, 10)
      box(mooredShip, iron, s * 10.8, -10.5, ez + 0.6, 0.24, 0.24, 2.8)
    }
  }
  const bakedShip = bake(mooredShip)
  bakedShip.castShadow = bakedShip.receiveShadow = true
  const airshipProps: T.Group[] = []
  for (const s of [-1, 1]) {
    for (const ez of [-9.5, 3.5]) {
      const pr = group(mooredShip, s * 9.6, -10.8, ez - 4.0)
      for (let b = 0; b < 3; b++) {
        const bl = box(pr, woodLight, 0, 0, 0, 0.3, 3.8, 0.12)
        bl.rotation.z = (b * PI) / 3
      }
      oval(pr, brass, 0, 0, -0.1, 0.42, 0.42, 0.32, 8)
      bake(pr).castShadow = true
      airshipProps.push(pr)
    }
  }
  add(
    'airshipdock',
    '玄武飞艇系留港',
    '山河志',
    '从玄武风原向西攀升至百米平顶台地，双铁塔空港与拱顶机库上方停泊着银金气象巨艇。',
    '西风长年吹拂玄武台地，高空系留双塔、储气罐与银金巨艇构成了壮观的高原航空补给港。',
    adX,
    adY + 48,
    adZ + 12,
  )

  // Three Giant Lattice Sail Wind Towers + Keeper Cottages + 9 Handcrafted Plateau Kites
  const sailRotors: T.Group[] = []
  for (let i = 0; i < 3; i++) {
    const sx = -1540 + (i - 1) * 72
    const sz = 340 + (i % 2) * 40
    const sy = Math.max(45, height(sx, sz))
    finish(tube(staticArch, stone, sx, sy + 15, sz, 2.7, 5.4, 32, 8), 'stone')
    ring(staticArch, iron, sx, sy + 24, sz, 3.6, 0.35, 6, 12)
    finish(tube(staticArch, wood, sx, sy + 27.5, sz, 3.2, 3.2, 2.4, 8), 'wood')
    finish(box(staticArch, plaster, sx + 7.5, sy + 3.6, sz, 7.2, 5.8, 6.2), 'plaster')
    finish(box(staticArch, tile, sx + 7.5, sy + 7.4, sz, 8.4, 2.0, 7.2), 'tile')
    finish(box(staticArch, 0xffd066, sx + 7.5, sy + 3.8, sz + 3.2, 1.8, 2.0, 0.22), 'lit')
    const rotor = group(root, sx, sy + 29.5, sz)
    for (let b = 0; b < 5; b++) {
      const arm = group(rotor)
      arm.rotation.y = (tau * b) / 5
      rod(arm, wood, 0.26, [0, 0, 0], [13.2, 0, 0])
      rod(arm, woodLight, 0.16, [5.5, 3.8, 0.3], [12.8, 3.8, 0.3])
      rod(arm, woodLight, 0.16, [5.5, -3.8, 0.3], [12.8, -3.8, 0.3])
      box(arm, b % 2 ? cream : gold, 9.0, 0, 0.42, 6.2, 8.2, 0.16).rotation.y = 0.28
      box(arm, tile, 11.7, 0, 0.46, 0.9, 8.2, 0.18).rotation.y = 0.28
    }
    oval(rotor, brass, 0, 0, 0, 1.5, 1.5, 1.5, 9)
    const bakedRotor = bake(rotor)
    bakedRotor.castShadow = bakedRotor.receiveShadow = true
    sailRotors.push(rotor)
  }
  const kites = Array.from({ length: 9 }, (_, i) => {
    const kg = group(root)
    const kx = -1650 + i * 28
    const kz = 290 + (i % 3) * 42
    const groundY = Math.max(52, height(kx, kz))
    const ky = groundY + 34 + (i % 3) * 12
    const kCol = [tile, gold, copper, coral, 0x62a8e5, 0xa878d8, cream, gold, tile][i]
    if (i % 3 === 1) {
      // Vintage box-kite silhouette
      box(kg, kCol, 0, 0, -2.2, 3.2, 3.2, 2.8)
      box(kg, cream, 0, 0, 2.2, 3.2, 3.2, 2.8)
    } else {
      const diamond = new T.Mesh(new T.OctahedronGeometry(4.8, 0), new T.MeshLambertMaterial({ color: kCol }))
      diamond.scale.set(0.92, 0.16, 1.42)
      kg.add(diamond)
    }
    const tail = new T.Mesh(new T.CylinderGeometry(0.18, 0.06, 10.5, 5), new T.MeshBasicMaterial({ color: cream }))
    tail.position.set(0, -1.2, 6.6)
    tail.rotation.x = PI / 2.2
    kg.add(tail)
    for (let bow = 0; bow < 3; bow++) {
      box(kg, kCol, 0, -0.5 - bow * 0.4, 4.2 + bow * 2.2, 1.2, 0.12, 0.4)
    }
    rod(staticArch, 0xd8cdb8, 0.08, [kx, groundY, kz], [kx, ky, kz])
    return { g: kg, base: [kx, ky, kz], ph: i * 1.05 }
  })
  add(
    'sailtowers',
    '风原巨帆塔阵',
    '山河志',
    '在玄武风原南侧台地上，三座巨型水平风帆塔与彩绘风筝阵正迎着强风起舞。',
    '高原常年吹拂稳定的西风，人们在崖边架起巨帆塔阵，也放飞彩筝测算高空风速。',
    -1540,
    Math.max(45, height(-1540, 340)) + 34,
    340,
  )

  // ==========================================================================
  // 9. High-Altitude Astral Cloud Sea (y = 240..278m):
  //    Ornate Astral Clockwork Floating City & 10-Segment Celestial Cloud Dragon
  // ==========================================================================
  const acX = -320,
    acY = 248,
    acZ = -310
  const astral = group(staticArch, acX, acY, acZ)
  lathe(
    astral,
    0x66707f,
    [
      [0.01, -42],
      [8.5, -31],
      [20.5, -16],
      [33.5, -4.5],
      [38.5, 0.5],
      [35.5, 2.2],
      [0.01, 2.9],
    ],
    0,
    0,
    0,
    14,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + 0.3
    const r = 13 + (i % 3) * 6.5
    tube(astral, 0x4f5966, cos(a) * r, -18 - (i % 2) * 6, sin(a) * r, 3.8, 0.25, 18 + (i % 3) * 5, 6)
  }
  // Lush Laputa-style mossy cliff rim & glowing cyan-gold astral crystal core beneath the floating island!
  tube(astral, 0x6f9856, 0, 2.4, 0, 36.2, 37.8, 1.6, 16)
  oval(astral, 0x7ef2f6, 0, -45.5, 0, 3.2, 7.2, 3.2, 8)
  ring(astral, gold, 0, -45.5, 0, 5.2, 0.36, 6, 18)
  finish(tube(astral, stone, 0, 3.4, 0, 32.5, 34.5, 1.9, 14), 'stone')
  finish(tube(astral, stoneLight, 0, 4.6, 0, 22.5, 24.5, 1.2, 14), 'stone')
  ring(astral, brass, 0, 5.28, 0, 22.2, 0.32, 6, 28)
  finish(tube(astral, plaster, 0, 9.6, 0, 14.5, 17.5, 10.2, 12), 'plaster')
  finish(tube(astral, copper, 0, 19.0, 0, 1.6, 13.0, 10.0, 12), 'tile')
  finish(tube(astral, stone, 0, 28.5, 0, 3.6, 4.8, 15, 8), 'stone')
  finish(tube(astral, copper, 0, 38.6, 0, 0.35, 4.6, 6.6, 8), 'tile')
  oval(astral, gold, 0, 42.6, 0, 0.72, 1.4, 0.72, 8)
  // Detailed celestial clock faces (with 12 gold hour ticks & dark ornate clock hands!) + 4 flying sky-bridges
  for (let k = 0; k < 4; k++) {
    const a = (k * tau) / 4
    const cf = group(astral, 0, 29.5, 0)
    cf.rotation.y = a
    tube(cf, brass, 0, 0, 4.35, 2.85, 2.85, 0.3, 20).rotation.x = PI / 2
    tube(cf, 0xfff3c8, 0, 0, 4.5, 2.4, 2.4, 0.16, 20).rotation.x = PI / 2
    for (let h = 0; h < 12; h++) {
      const ha = (h * tau) / 12
      box(cf, brass, sin(ha) * 1.95, cos(ha) * 1.95, 4.62, 0.18, 0.32, 0.1).rotation.z = -ha
    }
    box(cf, iron, 0.35, 0.55, 4.66, 0.18, 1.45, 0.1).rotation.z = -0.58
    box(cf, tile, -0.45, 0.25, 4.68, 0.22, 1.05, 0.1).rotation.z = 1.05
    // Flying stone arch bridge with brass railings linking central citadel to corner celestial turrets
    finish(box(cf, stoneLight, 0, -17.3, 20.2, 3.0, 1.35, 13.0), 'stone')
    for (const s of [-1.35, 1.35]) {
      box(cf, brass, s, -16.1, 20.2, 0.18, 0.85, 12.6)
    }
  }
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8
    const isCorner = k % 2 === 0
    const ph = isCorner ? 16.5 : 11.5
    finish(box(astral, stone, cos(a) * 26.5, 4.5 + ph * 0.5, sin(a) * 26.5, 3.0, ph, 3.0), 'stone').rotation.y = a
    if (isCorner) {
      finish(tube(astral, copper, cos(a) * 26.5, 4.5 + ph + 2.5, sin(a) * 26.5, 0.3, 2.4, 4.5, 6), 'tile')
    }
    finish(
      box(astral, 0xffd46e, cos(a) * 26.5, 4.5 + ph + (isCorner ? 5.2 : 1.2), sin(a) * 26.5, 1.3, 1.7, 1.3),
      'lit',
    )
  }
  const makeGear = (r: number, teeth: number, hex: number) => {
    const g = group(root)
    ring(g, hex, 0, 0, 0, r, 1.15, 8, 32)
    ring(g, hex, 0, 0, 0, r * 0.42, 0.7, 6, 20)
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6
      rod(g, hex, 0.58, [0, 0, 0], [cos(a) * r, sin(a) * r, 0])
    }
    for (let k = 0; k < teeth; k++) {
      const a = (k * tau) / teeth
      box(g, hex, cos(a) * (r + 1.55), sin(a) * (r + 1.55), 0, 2.2, 1.45, 1.45).rotation.z = a
    }
    const bakedGear = bake(g)
    bakedGear.castShadow = bakedGear.receiveShadow = true
    return g
  }
  const gearMain = makeGear(18.5, 16, brass)
  gearMain.position.set(acX, acY + 23.5, acZ)
  gearMain.rotation.x = PI / 2
  const gearSideA = makeGear(11.5, 12, gold)
  gearSideA.position.set(acX + 23, acY + 13, acZ + 12)
  gearSideA.rotation.y = 0.6
  const gearSideB = makeGear(10, 10, copper)
  gearSideB.position.set(acX - 21, acY + 16, acZ - 14)
  gearSideB.rotation.y = -0.5
  const astralShards = [
    [acX + 34, acY - 12, acZ + 22, 2.4, 0.6],
    [acX - 30, acY - 16, acZ + 26, 2.1, 2.1],
    [acX - 28, acY - 14, acZ - 32, 2.3, 3.8],
    [acX + 30, acY - 10, acZ - 28, 1.9, 5.2],
  ].map(([x, y, z, s, ph]) => {
    const g = group(root, x, y, z)
    box(g, stone, 0, 0, 0, s * 1.4, s * 2.2, s * 1.2)
    ring(g, brass, 0, 0, 0, s * 1.6, 0.22, 6, 14)
    const bakedShard = bake(g)
    bakedShard.castShadow = bakedShard.receiveShadow = true
    return { g, baseY: y, ph }
  })
  add(
    'astralcity',
    '星象钟楼浮城',
    '山河志',
    '借热气流爬升至西北方 240 米高空云海，寻找巨型黄铜齿轮缓缓咬合旋转的悬浮钟楼城。',
    '三座巨大黄铜齿轮在云海之上无声啮合，青铜圆顶钟楼如同一座飘浮在天际的古天文仪。',
    acX,
    acY + 23,
    acZ,
  )

  // Sculpted 10-Segment Articulated Celestial Golden Cloud Dragon + Golden Sparkle Trail!
  const dragonRoot = group(root)
  const dGold = 0xf2be4b,
    dJade = 0x2c8c84,
    dCream = 0xfff2cf,
    dCrimson = 0xc93b26,
    dGlow = 0xfff6b8
  const dragonHead = group(dragonRoot)
  oval(dragonHead, dGold, 0, 0.35, -1.7, 2.45, 2.0, 4.1, 12)
  oval(dragonHead, dJade, 0, 1.35, -0.8, 1.95, 1.2, 3.3, 10)
  oval(dragonHead, dCream, 0, -0.68, -2.3, 1.9, 0.88, 3.4, 10)
  oval(dragonHead, dGold, 0, 0.52, -4.6, 1.35, 0.85, 1.5, 10)
  for (const s of [-1, 1]) {
    taperRod(dragonHead, dCream, 0.4, 0.14, [s * 1.15, 1.75, 0.4], [s * 2.6, 4.9, 4.0], 6)
    taperRod(dragonHead, dCream, 0.24, 0.08, [s * 1.95, 3.4, 2.3], [s * 3.3, 5.2, 1.9], 5)
    taperRod(dragonHead, dCream, 0.2, 0.07, [s * 2.25, 4.1, 3.1], [s * 1.5, 5.6, 3.6], 5)
    taperRod(dragonHead, dGlow, 0.17, 0.06, [s * 1.38, -0.05, -4.8], [s * 4.5, -0.85, -1.8], 6)
    taperRod(dragonHead, dGlow, 0.1, 0.03, [s * 4.5, -0.85, -1.8], [s * 6.2, 0.55, 2.6], 5)
    oval(dragonHead, 0xfff2a0, s * 1.9, 0.78, -2.6, 0.44, 0.4, 0.48, 8)
    oval(dragonHead, 0x1b1d24, s * 2.22, 0.78, -2.7, 0.19, 0.25, 0.25, 6)
    oval(dragonHead, dCrimson, s * 1.85, 1.25, 1.8, 1.35, 1.55, 2.1, 8)
  }
  const bakedDragonHead = bake(dragonHead)
  bakedDragonHead.castShadow = bakedDragonHead.receiveShadow = true

  const dragonSegs: T.Group[] = []
  const segCount = 10
  for (let i = 0; i < segCount; i++) {
    const sg = group(dragonRoot)
    const u = i / (segCount - 1)
    const rad = 2.15 * (1 - u * 0.62)
    oval(sg, i % 2 === 0 ? dGold : dJade, 0, 0, 0, rad, rad * 0.94, 3.95, 12)
    oval(sg, dCream, 0, -rad * 0.58, 0, rad * 0.8, rad * 0.46, 3.6, 9)
    box(sg, dCrimson, 0, rad * 1.05, 0, 0.28, rad * 1.0, 3.0)
    box(sg, dGlow, 0, rad * 1.52, 0, 0.16, rad * 0.34, 2.5)
    if (i === 2 || i === 6) {
      for (const s of [-1, 1]) {
        taperRod(sg, dGold, 0.54, 0.28, [s * rad * 0.82, -0.4, 0], [s * (rad + 2.3), -2.5, 1.7], 6)
        oval(sg, dCream, s * (rad + 2.45), -2.6, 2.0, 0.82, 0.45, 1.05, 6)
        ring(sg, dGlow, s * (rad + 1.8), -1.8, 1.2, 1.15, 0.18, 6, 12)
      }
    }
    if (i === segCount - 1) {
      oval(sg, dCrimson, 0, 0.2, 4.4, 2.6, 0.58, 5.4, 9)
      oval(sg, dGold, -1.5, 0.3, 4.9, 1.3, 0.36, 4.2, 7)
      oval(sg, dGold, 1.5, 0.3, 4.9, 1.3, 0.36, 4.2, 7)
      oval(sg, dGlow, 0, 0.48, 5.8, 1.45, 0.34, 3.9, 7)
    }
    const bakedSeg = bake(sg)
    bakedSeg.castShadow = bakedSeg.receiveShadow = true
    dragonSegs.push(sg)
  }
  const dragonMoteCount = 16
  const dragonMotes = new T.InstancedMesh(
    new T.OctahedronGeometry(0.65, 0),
    new T.MeshBasicMaterial({
      color: 0xfff2a8,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    dragonMoteCount,
  )
  dragonMotes.frustumCulled = false
  root.add(dragonMotes)
  const dragonItem = add(
    'clouddragon',
    '鎏金云龙',
    '万物志',
    '在 250 米高空云海盘旋，寻找金玉鳞甲、踏云蜿蜒游弋的修长云龙。',
    '鎏金与翠玉相间的云龙随高空长风起舞，龙须与鬃毛在阳光下泛起温暖流金。',
    210,
    262,
    180,
  )

  // ==========================================================================
  // 10. Wilderness Dirt & Gravel Road Network (connecting all countryside landmarks!)
  // ==========================================================================
  for (const road of mirrorRoads.roads) addTerrainTrail(staticArch, height, road)

  const bakedArch = bake(staticArch, arch)
  bakedArch.castShadow = bakedArch.receiveShadow = true

  const dynamicMailTargets = new Map<string, T.Vector3>([['ch2_mirror_train', trainItem.point]])

  function dragonPoint(s: number, out: T.Vector3) {
    const x = 390 * sin(s) + 85 * sin(s * 2)
    const z = 360 * cos(s)
    const y = 264 + 13.5 * sin(s * 3.0)
    return out.set(x, y, z)
  }
  const dTmpA = new T.Vector3()
  const dTmpB = new T.Vector3()

  return {
    items,
    dynamicMailTargets,
    animate(t: number) {
      clockMinute.rotation.z = -t * 0.32
      clockHour.rotation.z = -t * 0.04
      saltBlades.rotation.z = t * 0.48
      saltVane.rotation.y = t * 2.2
      wineryPump.rotation.z = -t * 1.45
      for (let i = 0; i < butterflyCount; i++) {
        const b = butterflyAnchors[i]
        const a = t * 0.9 + b.ph
        trainDummy.position.set(
          b.x + sin(a) * 5.2 + cos(a * 0.6) * 2.2,
          b.y + sin(t * 3.4 + b.ph) * 0.95,
          b.z + cos(a * 0.85) * 4.4,
        )
        trainDummy.rotation.set(0.15 * sin(t * 9 + b.ph), Math.atan2(cos(a) * 5.2, -sin(a * 0.85) * 4.4), 0.35 * sin(t * 14 + b.ph))
        trainDummy.scale.setScalar(0.85 + 0.3 * sin(i))
        trainDummy.updateMatrix()
        flowerButterflies.setMatrixAt(i, trainDummy.matrix)
      }
      flowerButterflies.instanceMatrix.needsUpdate = true
      for (let i = 0; i < sailRotors.length; i++) sailRotors[i].rotation.y = t * (0.55 + i * 0.12)
      mooredShip.position.y = adY + 48 + 1.8 * sin(t * 0.75)
      mooredShip.rotation.y = 0.08 * sin(t * 0.4)
      for (let i = 0; i < airshipProps.length; i++) airshipProps[i].rotation.z = t * 8.5 * (i % 2 ? 1 : -1)
      seaplane.position.y = 1.05 + 0.18 * sin(t * 1.9)
      seaplane.rotation.z = 0.04 * sin(t * 1.5)
      coveProp.rotation.z = t * 4.5
      animatePort(t)

      gearMain.rotation.z = t * 0.18
      gearSideA.rotation.z = -t * 0.27
      gearSideB.rotation.z = t * 0.31
      for (const s of astralShards) {
        s.g.position.y = s.baseY + 1.45 * sin(t * 0.72 + s.ph)
        s.g.rotation.y = t * 0.12 + s.ph
      }

      for (const k of kites) {
        k.g.position.set(
          k.base[0] + 3.2 * sin(t * 1.1 + k.ph),
          k.base[1] + 2.4 * cos(t * 0.9 + k.ph),
          k.base[2] + 2.6 * sin(t * 0.8 + k.ph),
        )
        k.g.rotation.set(0.32 + 0.14 * sin(t * 1.4 + k.ph), 0.25 * cos(t * 0.9 + k.ph), 0.2 * sin(t * 1.2 + k.ph))
      }

      const distance = trainDistance(t, false)
      const centre = railPoint(distance, false)
      trainItem.point.set(centre.x, railY + 4.5, centre.z)
      passengerCars.forEach(({ pivot, offset }) => placeCar(pivot, distance + offset, false))
      driveWheels(distance)
      animateFreight(t)
      const drift = (distance - trainDistance(t - 0.5, false)) * 1.5
      for (let i = 0; i < steamCount; i++) {
        const u = (t * 0.5 + i / steamCount) % 1
        trainDummy.position.set(sin(u * 5 + i) * 0.8, 7.6 + u * 12, -3.7 + u * drift)
        trainDummy.scale.setScalar(0.5 + 2.2 * sin(u * PI))
        trainDummy.rotation.set(u * 2, i, u)
        trainDummy.updateMatrix()
        trainSteam.setMatrixAt(i, trainDummy.matrix)
      }
      trainSteam.instanceMatrix.needsUpdate = true

      // Flamingo V-flock over Mirror Salt Flats
      const fa = t * 0.165 + 0.15
      flamingos.forEach(({ g, wings }, i) => {
        const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2)
        g.position.set(
          -12 + 78 * sin(fa - 0.15) + side * 7.2,
          56 + 3.5 * sin(t * 0.85 + i),
          245 + 58 * cos(fa) + Math.abs(side) * 5.2,
        )
        g.rotation.y = fa - PI / 2
        if (i === 0) flamingoItem.point.copy(g.position)
        wings.forEach((w, j) => {
          w.rotation.z = (j ? 1 : -1) * (0.14 + 0.44 * sin(t * 4.8 + i * 0.9))
        })
      })

      // Golden Sand Skiff caravan carving smoothly along 3D dune slopes + trailing golden dust wakes!
      skiffs.forEach(({ g, phase }, i) => {
        const sa = t * 0.068 + phase
        const sx = -260 + 230 * sin(sa)
        const sz = -1660 + 155 * cos(sa)
        const vx = 230 * cos(sa),
          vz = -155 * sin(sa)
        const vLen = Math.hypot(vx, vz) || 1
        const fx = vx / vLen,
          fz = vz / vLen
        // Sample dune surface around the skiff's runner footprint for true pitch & roll alignment!
        const rx = -fz,
          rz = fx
        const hC = height(sx, sz)
        const hF = height(sx + fx * 4.5, sz + fz * 4.5)
        const hB = height(sx - fx * 4.5, sz - fz * 4.5)
        const hR = height(sx + rx * 3.0, sz + rz * 3.0)
        const hL = height(sx - rx * 3.0, sz - rz * 3.0)
        const sy = Math.max(8, (hC * 2 + hF + hB + hR + hL) / 6) - 0.12
        skiffFwd.set(fx * 9.0, hF - hB, fz * 9.0).normalize()
        skiffRight.set(rx * 6.0, hR - hL, rz * 6.0).normalize()
        skiffUp.crossVectors(skiffRight, skiffFwd).normalize()
        if (skiffUp.y < 0) skiffUp.negate()
        skiffBack.copy(skiffFwd).negate()
        skiffRight.crossVectors(skiffUp, skiffBack).normalize()
        skiffUp.crossVectors(skiffBack, skiffRight).normalize()
        skiffMat.makeBasis(skiffRight, skiffUp, skiffBack)
        g.position.set(sx, sy, sz)
        g.quaternion.setFromRotationMatrix(skiffMat)
        if (i === 0) skiffItem.point.set(sx, sy + 7, sz)
        for (let d = 0; d < 6; d++) {
          const idx = i * 6 + d
          const u = (t * 0.8 + d / 6) % 1
          const back = sa - u * 0.07
          const bx = -260 + 230 * sin(back) + sin(d * 2.1 + t) * 2.2
          const bz = -1660 + 155 * cos(back) + cos(d * 1.7 + t) * 2.2
          trainDummy.position.set(bx, Math.max(8, height(bx, bz)) + 1.1 + u * 4.5, bz)
          trainDummy.scale.setScalar(0.5 + 1.6 * sin(u * PI))
          trainDummy.rotation.set(u * 2, d, u)
          trainDummy.updateMatrix()
          skiffDust.setMatrixAt(idx, trainDummy.matrix)
        }
      })
      skiffDust.instanceMatrix.needsUpdate = true

      // Update animated geothermal water ripples & cascading waterfalls + soft rising steam wisps!
      hotSpringTime.value = t
      for (let i = 0; i < springSteamCount; i++) {
        const orig = springOrigins[i % springOrigins.length]
        const u = (t * 0.14 + i / springSteamCount) % 1
        trainDummy.position.set(
          orig.x + sin(u * 3.8 + i) * 3.2,
          orig.y + u * 18,
          orig.z + cos(u * 3.4 + i) * 3.2,
        )
        trainDummy.scale.setScalar(0.42 + 1.25 * sin(u * PI))
        trainDummy.rotation.set(u, i * 0.6, u * 0.8)
        trainDummy.updateMatrix()
        springSteam.setMatrixAt(i, trainDummy.matrix)
      }
      springSteam.instanceMatrix.needsUpdate = true

      // Majestic 10-segment sinusoidal Golden Cloud Dragon + shimmering golden sparkle trail!
      const dHeadT = t * 0.068 + 0.45
      dragonPoint(dHeadT, dTmpA)
      dragonPoint(dHeadT + 0.015, dTmpB)
      dragonHead.position.copy(dTmpA)
      dragonHead.lookAt(dTmpB)
      dragonHead.rotateY(PI)
      dragonItem.point.copy(dTmpA)
      for (let i = 0; i < dragonSegs.length; i++) {
        const segT = dHeadT - (i + 1) * 0.026
        dragonPoint(segT, dTmpA)
        dragonPoint(segT + 0.014, dTmpB)
        dTmpA.y += 1.35 * sin(t * 2.5 - i * 0.62)
        dragonSegs[i].position.copy(dTmpA)
        dragonSegs[i].lookAt(dTmpB)
        dragonSegs[i].rotateY(PI)
      }
      for (let i = 0; i < dragonMoteCount; i++) {
        const u = (t * 0.55 + i / dragonMoteCount) % 1
        const mt = dHeadT - 0.04 - u * 0.34
        dragonPoint(mt, dTmpA)
        trainDummy.position.set(
          dTmpA.x + sin(i * 3.1 + t * 2) * 3.5,
          dTmpA.y + cos(i * 2.4 + t * 1.8) * 3.2,
          dTmpA.z + sin(i * 1.9 - t * 2.1) * 3.5,
        )
        trainDummy.scale.setScalar(0.4 + 1.15 * sin(u * PI))
        trainDummy.rotation.set(t + i, t * 0.8, i)
        trainDummy.updateMatrix()
        dragonMotes.setMatrixAt(i, trainDummy.matrix)
      }
      dragonMotes.instanceMatrix.needsUpdate = true
    },
  }
}
