import * as T from 'three'
import { group, box, oval, tube, rod, taperRod, ring, lathe, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'
import { addPerson, addWaver, type Waver } from './people'
import { addPalmTree } from './trees'
import { junction, islandZ, railY, railPoint, trainDistance } from './chapter2_line'
import { buildRailway, placeCar, saltFreight } from './chapter2_rail'
import { buildPort, portTower, saltworks } from './chapter2_port'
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
  // 1. Clocktower Water Station (钟楼水站) at (junction, railY, islandZ)
  // ==========================================================================
  const stX = junction,
    stZ = islandZ
  const station = group(staticArch, stX, railY, stZ)
  station.rotation.y = -PI / 2
  finish(box(station, stone, 7.6, 0, 0, 9, 2.35, 86), 'stone')
  finish(box(station, stone, -9.3, -0.5, 0, 12.4, 2.8, 40), 'stone')
  finish(box(station, stoneLight, -9.3, 1.0, 0, 12.8, 0.36, 40.8), 'stone')
  // Station waiting hall with stone plinth, timber pilasters, pitched gable eaves & luggage cart
  finish(box(station, plaster, -11.4, 4.5, 0, 7.2, 6.8, 30), 'plaster')
  finish(box(station, tile, -11.4, 9.3, 0, 8.8, 2.4, 32), 'tile')
  finish(box(station, wood, -11.4, 8.0, 0, 8.2, 0.4, 31), 'wood')
  finish(box(station, stoneLight, -11.4, 1.4, 0, 7.6, 1.2, 30.6), 'stone')
  // Vintage wooden luggage trolley with brass handle & stacked suitcases on platform
  box(station, wood, -4.6, 1.75, 11.5, 1.4, 0.25, 2.6)
  box(station, tile, -4.6, 2.3, 11.1, 1.0, 0.8, 1.1)
  box(station, 0x3b6884, -4.55, 2.25, 12.15, 0.9, 0.7, 0.85)
  for (let k = -2; k <= 2; k++) {
    finish(box(station, 0xffd068, -7.75, 4.7, k * 5.4, 0.24, 2.7, 1.9), 'lit')
    finish(box(station, 0xffd068, -15.05, 4.7, k * 5.4, 0.24, 2.7, 1.9), 'lit')
    box(station, copper, -7.65, 4.7, k * 5.4 - 1.15, 0.16, 2.7, 0.35)
    box(station, copper, -7.65, 4.7, k * 5.4 + 1.15, 0.16, 2.7, 0.35)
    box(station, wood, -6.0, 1.5, k * 6.2, 1.1, 0.55, 2.6)
    tube(station, iron, -7.4, 5.2, k * 6.2, 0.18, 0.22, 8.2, 6)
  }
  for (const bz of [-16, 0, 16]) tube(station, iron, -15.2, 1.5, bz, 0.42, 0.48, 1.1, 8)
  for (const side of [-1, 1]) {
    finish(box(station, copper, side * 4.2, 12.4, 0, 9.1, 0.75, 38), 'tile').rotation.z = -side * 0.3
    for (const k of [-17, -8, 0, 8, 17]) {
      tube(station, iron, side * 6.2, 6.3, k, 0.18, 0.28, 10.5, 6)
      rod(station, brass, 0.17, [side * 6.2, 10, k], [0, 13.3, k])
    }
  }
  box(station, brass, 0, 13.8, 0, 0.5, 0.5, 38.4)
  // Verdigris Copper-Domed Clocktower with corner quoins, arched belfry & ornate cornice
  finish(box(station, stone, -13.6, 4.8, -6, 10.2, 9.2, 10.2), 'stone')
  finish(box(station, plaster, -13.6, 16.8, -6, 9.0, 22, 9.0), 'plaster')
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      finish(box(station, stoneLight, -13.6 + sx * 4.5, 16.8, -6 + sz * 4.5, 1.1, 22.5, 1.1), 'stone')
    }
  }
  finish(box(station, stoneLight, -13.6, 28.0, -6, 10.6, 1.3, 10.6), 'stone')
  // Open belfry lantern level beneath the copper spire
  for (const sx of [-3.4, 3.4]) for (const sz of [-3.4, 3.4])
    finish(box(station, stoneLight, -13.6 + sx, 30.8, -6 + sz, 1.1, 4.4, 1.1), 'stone')
  tube(station, brass, -13.6, 30.6, -6, 1.4, 2.2, 2.6, 10)
  finish(tube(station, copper, -13.6, 37.6, -6, 0.55, 6.4, 9.8, 8), 'tile')
  oval(station, brass, -13.6, 43.2, -6, 0.72, 1.45, 0.72, 10)
  for (let k = 0; k < 4; k++) {
    const face = group(station, -13.6, 22.8, -6)
    face.rotation.y = (k * PI) / 2
    tube(face, brass, 0, 0, 4.58, 3.05, 3.05, 0.28, 20).rotation.x = PI / 2
    tube(face, cream, 0, 0, 4.7, 2.65, 2.65, 0.16, 20).rotation.x = PI / 2
    for (let h = 0; h < 12; h++) {
      const ha = (h * tau) / 12
      box(face, iron, sin(ha) * 2.15, cos(ha) * 2.15, 4.82, 0.22, 0.34, 0.1).rotation.z = -ha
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
    return group(pivot, 0, 0, offset)
  }
  const trainShell = vehicle(22.5)
  box(trainShell, iron, 0, 1.35, -22, 3.7, 1.3, 12.4)
  const plow = tube(trainShell, iron, 0, 1.15, -28.8, 0.2, 1.85, 2.2, 3)
  plow.rotation.x = -PI / 2
  tube(trainShell, tile, 0, 3.65, -23.6, 1.62, 1.72, 8.2, 14).rotation.x = PI / 2
  tube(trainShell, brass, 0, 3.65, -27.8, 1.56, 1.56, 0.6, 14).rotation.x = PI / 2
  for (const bz of [-26.2, -23.6, -21.0]) {
    tube(trainShell, brass, 0, 3.65, bz, 1.74, 1.74, 0.22, 14).rotation.x = PI / 2
  }
  oval(trainShell, brass, 0, 5.45, -22.2, 0.78, 0.95, 0.78, 10)
  tube(trainShell, tileDark, 0, 5.3, -24.2, 0.68, 0.74, 1.1, 10)
  tube(trainShell, iron, 0, 5.95, -26.2, 0.76, 0.48, 2.8, 10)
  tube(trainShell, brass, 0, 7.25, -26.2, 0.86, 0.72, 0.35, 10)
  oval(trainShell, 0xffe896, 0, 4.75, -28.2, 0.56, 0.56, 0.36, 8)
  box(trainShell, tile, 0, 4.35, -18.0, 4.0, 4.0, 4.2)
  box(trainShell, 0xffd572, 0, 4.85, -18.0, 4.12, 1.55, 2.4)
  box(trainShell, iron, 0, 6.55, -18.0, 4.5, 0.5, 4.9)
  for (const wz of [-26.2, -23.2, -20.2]) {
    for (const s of [-1.6, 1.6]) {
      tube(trainShell, tileDark, s, 1.05, wz, 1.05, 1.05, 0.28, 12).rotation.z = PI / 2
      tube(trainShell, brass, s + (s > 0 ? 0.14 : -0.14), 1.05, wz, 0.38, 0.38, 0.12, 8).rotation.z = PI / 2
    }
  }
  for (const s of [-2.08, 2.08]) box(trainShell, brass, s, 0.85, -23.2, 0.12, 0.22, 6.5)
  box(trainShell, iron, 0, 1.3, -15.8, 0.6, 0.48, 2.8)
  bake(trainShell).castShadow = true

  const tender = vehicle(13)
  box(tender, iron, 0, 2.65, -13, 3.55, 2.65, 5.4)
  oval(tender, 0x1b1e24, 0, 4.1, -13, 1.45, 0.68, 2.2, 8)
  for (const z of [-14.6, -11.4])
    for (const s of [-1.55, 1.55]) tube(tender, iron, s, 0.75, z, 0.7, 0.7, 0.38, 10).rotation.z = PI / 2
  bake(tender).castShadow = true

  for (let c = 0; c < 3; c++) {
    const cz = -3.4 + c * 13.6
    const car = vehicle(-cz)
    box(car, iron, 0, 1.25, cz, 0.56, 0.5, 13.8)
    box(car, iron, 0, 1.25, cz, 3.65, 1.15, 12.0)
    box(car, tile, 0, 2.75, cz, 3.85, 2.05, 11.8)
    box(car, brass, 0, 3.68, cz, 3.92, 0.22, 11.85)
    box(car, cream, 0, 4.35, cz, 3.8, 1.4, 11.6)
    box(car, iron, 0, 5.3, cz, 4.15, 0.55, 12.2)
    box(car, copper, 0, 5.78, cz, 2.4, 0.48, 10.6)
    for (const wz of [-4.2, 4.2]) {
      for (const s of [-1.55, 1.55]) tube(car, iron, s, 0.72, cz + wz, 0.65, 0.65, 0.26, 8).rotation.z = PI / 2
    }
    for (let w = -2; w <= 2; w++) {
      for (const s of [-1.94, 1.94]) box(car, 0xffe484, s, 4.32, cz + w * 2.15, 0.12, 0.98, 1.4)
    }
    if (c === 2) {
      box(car, wood, 0, 2, 30.8, 3.6, 0.4, 2.4)
      box(car, tile, 0, 2.9, 31.65, 3.6, 1.6, 0.4)
      box(car, iron, 0, 5.4, 30.7, 4, 0.44, 2.6)
      for (const x of [-1.65, 0, 1.65]) box(car, cream, x, 4.4, 31.75, 0.18, 1.9, 0.18)
      for (const x of [-1.2, 1.2]) oval(car, 0xffde85, x, 3.1, 31.92, 0.28, 0.28, 0.18, 6)
      for (const s of [-1.65, 1.65]) box(car, brass, s, 3, 31.8, 0.16, 1.8, 0.16)
      box(car, brass, 0, 3.8, 31.8, 3.4, 0.16, 0.16)
      addPerson(car, 0, 2.2, 31, { coat: 0x244c6b, hat: 0xf4c862, scale: 1.35, yaw: 0 })
    }
    bake(car).castShadow = true
  }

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
  bake(saltBlades)
  const saltVane = group(root, 0, smY + 33.4, 0)
  for (let k = 0; k < 4; k++) {
    const a = (k * tau) / 4
    rod(saltVane, brass, 0.08, [0, 0, 0], [cos(a) * 2.4, 0, sin(a) * 2.4])
    oval(saltVane, tile, cos(a) * 2.5, 0, sin(a) * 2.5, 0.42, 0.42, 0.42, 6)
  }
  bake(saltVane)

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
  const daBase = Math.max(24, height(0, -1040))
  const duneArch = group(staticArch, 0, daBase, -1040)
  // Sculpted stratified natural sandstone arch built from stepped sedimentary rock courses
  // (clear fly-through window: ~68m wide x 48m tall!)
  for (const s of [-1, 1]) {
    // Broad weathered talus & eroded sedimentary rock piers
    for (let layer = 0; layer < 6; layer++) {
      const ly = -8 + layer * 8.2
      const lx = s * (48 - layer * 2.8)
      const w = 22 - layer * 1.3 + (layer % 2 ? 3.2 : -1.4)
      const d = 24 - layer * 1.6 + (layer % 2 ? -1.8 : 2.6)
      const col = [sandDark, sandstone, sandWarm][layer % 3]
      box(duneArch, col, lx, ly, (layer % 2 ? 1.5 : -1.5), w, 8.6, d).rotation.y = s * (0.12 - layer * 0.03)
    }
    // Sweeping haunch stones arching inward toward crown
    taperRod(duneArch, sandstone, 11.2, 8.6, [s * 34, 34, 0], [s * 16, 52, 0], 8)
    taperRod(duneArch, sandWarm, 8.5, 6.2, [s * 38, 38, -4], [s * 18, 55, -2], 7)
    // Carved Silk-Road milestone cairns & desert fire braziers framing the wadi floor
    finish(box(duneArch, stone, s * 28, 3.0, 18, 2.8, 6.2, 2.8), 'stone')
    finish(box(duneArch, 0xffd066, s * 28, 6.8, 18, 1.35, 1.55, 1.35), 'lit')
    finish(box(duneArch, stone, s * 28, 2.4, -18, 2.4, 5.0, 2.4), 'stone')
    finish(box(duneArch, 0xffd066, s * 28, 5.6, -18, 1.2, 1.4, 1.2), 'lit')
  }
  // Stratified crown bridge stones
  box(duneArch, sandstone, 0, 52.5, 0, 38, 8.2, 15.5)
  box(duneArch, sandWarm, 0, 57.5, -1.2, 46, 4.6, 13.5)
  box(duneArch, sandDark, 0, 48.2, 1.5, 28, 3.8, 12.2)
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
    -1040,
  )

  // Silk-Road Multi-Dome Courtyard Oasis Caravanserai at (110, oaY, -1360)
  const oaX = 40,
    oaZ = -1340
  const oaY = Math.max(0.5, height(oaX + 70, oaZ - 20))
  const oasis = group(staticArch, oaX + 70, oaY, oaZ - 20)
  // Stepped stone foundation + hollow 4-sided courtyard walls with battlements + central turquoise fountain
  finish(box(oasis, stone, 0, 0.2, 0, 40, 3.4, 34), 'stone')
  // Courtyard perimeter halls (North, South, East, West wings enclosing an open central court!)
  finish(box(oasis, plaster, 0, 5.5, -12.5, 34, 8.5, 7.5), 'plaster')
  finish(box(oasis, plaster, 0, 5.5, 12.5, 34, 8.5, 7.5), 'plaster')
  finish(box(oasis, plaster, 13.5, 5.5, 0, 7.5, 8.5, 19), 'plaster')
  finish(box(oasis, plaster, -13.5, 5.5, 0, 7.5, 8.5, 19), 'plaster')
  // Ornate octagonal dome drum & ribbed turquoise-cream grand dome + 2 smaller flank domes
  finish(tube(oasis, stoneLight, 0, 11.4, -12.5, 7.4, 7.8, 3.6, 8), 'stone')
  oval(oasis, cream, 0, 14.8, -12.5, 7.6, 6.8, 7.6, 16)
  oval(oasis, copper, 0, 16.5, -12.5, 6.2, 5.6, 6.2, 14)
  oval(oasis, brass, 0, 22.8, -12.5, 0.72, 1.65, 0.72, 8)
  for (const sx of [-11.5, 11.5]) {
    oval(oasis, cream, sx, 11.8, -12.5, 4.2, 3.6, 4.2, 12)
    oval(oasis, brass, sx, 15.8, -12.5, 0.42, 0.85, 0.42, 8)
  }
  // Open courtyard turquoise tiled pool & central fountain column
  box(oasis, stoneLight, 0, 2.0, 0, 12.5, 0.6, 10.5)
  box(oasis, 0x3ec2c8, 0, 2.32, 0, 10.6, 0.28, 8.6)
  tube(oasis, stoneLight, 0, 3.4, 0, 0.9, 1.4, 2.4, 8)
  oval(oasis, 0xbef9ff, 0, 4.9, 0, 1.4, 0.65, 1.4, 8)
  // 4 Tall Persian-style windcatcher towers (badgir) at corners with glowing arched upper windows
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      finish(box(oasis, plaster, sx * 16.8, 9.6, sz * 13.8, 5.0, 16.5, 5.0), 'plaster')
      finish(box(oasis, ochre, sx * 16.8, 17.8, sz * 13.8, 5.5, 1.2, 5.5), 'stone')
      oval(oasis, copper, sx * 16.8, 19.2, sz * 13.8, 2.5, 2.2, 2.5, 10)
      finish(box(oasis, 0xffd066, sx * 16.8, 13.8, sz * 16.4, 1.5, 2.2, 0.22), 'lit')
      finish(box(oasis, 0xffd066, sx * 19.4, 13.8, sz * 13.8, 0.22, 2.2, 1.5), 'lit')
    }
  }
  // Vibrant Silk-Road bazaar market tents, clay amphorae, rug stalls & lakeside wooden jetty
  for (const [ax, az, col] of [
    [-23, 6, tile],
    [-23, -6, copper],
    [23, 5, gold],
    [23, -6, 0x9b4b6a],
  ]) {
    box(oasis, col, ax, 5.2, az, 7.2, 0.35, 7.2).rotation.z = ax < 0 ? 0.22 : -0.22
    box(oasis, cream, ax, 5.38, az, 7.2, 0.14, 2.4).rotation.z = ax < 0 ? 0.22 : -0.22
    for (const ps of [-2.9, 2.9]) rod(oasis, wood, 0.16, [ax + ps, 0.5, az], [ax + ps, 4.9, az])
    finish(box(oasis, 0xffd066, ax, 2.5, az, 1.15, 1.45, 1.15), 'lit')
    oval(oasis, sandDark, ax + 1.4, 1.4, az + 1.8, 0.65, 0.95, 0.65, 7)
  }
  // Stepped wooden oasis jetty descending from the terrace down to the emerald water with pilings
  const dockY = 1.6 - oaY
  finish(box(oasis, wood, -36, dockY, 4, 24, 0.65, 5.2), 'wood')
  for (let step = 0; step < 4; step++) {
    const u = step / 3
    finish(box(oasis, woodLight, -20.5 - step * 1.4, -0.2 + u * (dockY + 0.2), 4, 1.6, 0.55, 4.4), 'wood')
  }
  for (const px of [-26, -33, -40, -47])
    for (const pz of [2.0, 6.0]) tube(oasis, wood, px, dockY - 2.6, pz, 0.34, 0.4, 5.6, 6)
  for (let k = 0; k < 16; k++) {
    const a = (k * tau) / 16
    const r = 64 + (k % 3) * 14
    const px = oaX + cos(a) * r
    const pz = oaZ + sin(a) * r * 0.9
    const py = height(px, pz)
    if (py > 0.2 && Math.hypot(px - 110, pz + 1360) > 30) addPalmTree(staticArch, px, py - 0.8, pz, 0.9 + (k % 3) * 0.24, a)
  }
  addWaver(root, oaX + 48, oaY + 1.8, oaZ - 20, { coat: 0xc33d24, hat: 0xfff0d4, scale: 1.45, yaw: -1.5 }, wavers)
  add(
    'oasis',
    '绿洲圆顶驿站',
    '山河志',
    '越过沙海巨拱继续向北，碧绿棕榈环抱的泉水旁藏着白墙圆顶商队驿站。',
    '穿越沙海的旅人与邮机都会在这里歇脚，圆顶下的集市挂满彩色风帆布棚。',
    oaX + 70,
    oaY + 15,
    oaZ - 20,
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

    bake(sg)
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
    -175,
    54,
    -1180,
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
  bake(wineryPump)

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
    const cy = height(cx, cz)
    const cart = group(staticArch, cx, cy, cz)
    cart.rotation.y = yaw
    box(cart, wood, 0, 1.05, 0, 3.2, 0.9, 1.85)
    for (const s of [-0.95, 0.95]) tube(cart, woodLight, 0, 0.65, s, 0.65, 0.65, 0.18, 8).rotation.x = PI / 2
    for (const s of [-0.6, 0.6]) rod(cart, wood, 0.08, [1.5, 0.9, s], [2.7, 1.15, s])
    oval(cart, cargoCol, -0.2, 1.75, 0, 1.5, 0.72, 0.95, 7)
    oval(cart, 0x528848, 0.4, 1.55, 0.15, 0.85, 0.45, 0.8, 6)
  }

  // Winding S-curve Tuscan cypress-lined stone driveway climbing from z = -176 up to the winery!
  const estatePathX = (z: number) => 1185 + 15 * sin((z + 255) * 0.048)
  for (let z = -176; z >= -236; z -= 4.2) {
    const px = estatePathX(z)
    const py = height(px, z)
    finish(box(staticArch, stoneLight, px, py - 0.12, z, 4.6, 0.55, 3.5), 'stone').rotation.y =
      -0.6 * cos((z + 255) * 0.048)
  }
  for (let i = 0; i < 6; i++) {
    const z = -182 - i * 11
    const px = estatePathX(z)
    for (const s of [-1, 1]) {
      const cx = px + s * 5.2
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
      if (lipZ > -240 && Math.abs(x - estatePathX(lipZ)) < 6.4) continue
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
        if (fz > -242 && Math.abs(fx - estatePathX(fz)) < 6.8) continue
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
      if (fz > -242 && Math.abs(fx - estatePathX(fz)) < 6.5) continue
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
  // Stratified red-terracotta sea-cave arch (clear ~50m x 40m fly-through opening at z = 203!)
  for (const s of [-1, 1]) {
    for (let layer = 0; layer < 5; layer++) {
      const ly = -4 + layer * 7.8
      const lx = s * (35 - layer * 2.2)
      const col = [sandDark, sandstone, sandWarm][layer % 3]
      box(cove, col, lx, ly, -42 + (layer % 2 ? 1.4 : -1.4), 17 - layer * 1.1, 8.2, 18 - layer * 1.1).rotation.y =
        s * 0.1
    }
    taperRod(cove, sandstone, 10.8, 8.2, [s * 26, 29, -42], [s * 11, 45, -42], 8)
    oval(cove, 0x4b8749, s * 25, 36, -42, 7.2, 2.8, 6.8, 7)
    oval(cove, 0x629e52, s * 18, 43, -40, 4.5, 2.0, 4.5, 6)
  }
  box(cove, sandstone, 0, 45.5, -42, 28, 7.5, 14)
  box(cove, sandWarm, 0, 50.0, -42, 34, 4.2, 12.2)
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
  bake(seaplane)
  const coveProp = group(seaplane, 0, 4.55, -2.35)
  box(coveProp, woodLight, 0, 0, 0, 0.15, 1.85, 0.06)
  bake(coveProp)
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
  // 7. South — Sakura Caldera: Monumental 4-Tier Grand Onsen Ryokan,
  //    Miyajima-Scale Grand Water Torii & Lake Sanctuary, and Expanded
  //    Cascading Travertine Hot Springs + Two-Story Bathhouse Pavilion
  // ==========================================================================
  const siX = -195,
    siZ = 1250
  const innCorners = [
    height(siX - 24, siZ - 24),
    height(siX + 24, siZ - 24),
    height(siX - 24, siZ + 24),
    height(siX + 24, siZ + 24),
    height(siX, siZ),
  ]
  const siY = Math.max(18, Math.max(...innCorners))
  const innMinY = Math.min(...innCorners)
  const innPlinthBottom = Math.min(-4.5, innMinY - siY - 4.0)
  const innPlinthTop = 4.6
  const innPlinthH = innPlinthTop - innPlinthBottom

  const inn = group(staticArch, siX, siY, siZ)
  inn.rotation.y = 1.15

  // Monumental battered stone castle-wall foundation (ishigaki) deeply rooted into the caldera slope
  finish(box(inn, stone, 0, innPlinthBottom + innPlinthH * 0.5, 0, 44, innPlinthH, 34), 'stone')
  finish(box(inn, stoneLight, 0, innPlinthTop + 0.25, 0, 45.2, 0.55, 35.2), 'stone')

  // Helper to add a finely crafted Japanese tiered roof with upturned corner eaves, cedar rafters & hanging lanterns
  const addJapaneseRoof = (
    parent: T.Group,
    y: number,
    w: number,
    d: number,
    roofCol: number,
    withLanterns: boolean,
  ) => {
    finish(box(parent, roofCol, 0, y, 0, w, 2.2, d), 'tile')
    for (const side of [-1, 1]) {
      const eaveZ = finish(box(parent, roofCol, 0, y + 1.35, side * d * 0.3, w + 3.2, 0.72, d * 0.52), 'tile')
      eaveZ.rotation.x = side * 0.24
      const eaveX = finish(box(parent, roofCol, side * w * 0.3, y + 1.35, 0, w * 0.52, 0.72, d + 2.8), 'tile')
      eaveX.rotation.z = -side * 0.24
      // Exposed dark cedar eave beam & vermilion underside fascia
      box(parent, wood, 0, y - 0.85, side * d * 0.48, w + 1.8, 0.55, 0.78)
      box(parent, tile, 0, y - 0.4, side * d * 0.5, w + 2.2, 0.32, 0.42)
    }
    if (withLanterns) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          rod(parent, iron, 0.06, [sx * (w * 0.48), y - 0.4, sz * (d * 0.48)], [sx * (w * 0.48), y - 2.3, sz * (d * 0.48)])
          finish(box(parent, 0xffca62, sx * (w * 0.48), y - 2.7, sz * (d * 0.48), 1.05, 1.45, 1.05), 'lit')
          box(parent, tile, sx * (w * 0.48), y - 1.95, sz * (d * 0.48), 1.15, 0.22, 1.15)
        }
      }
    }
  }

  // Helper to add glowing warm shoji screen walls with crisp cedar lattice mullions & vermilion balcony railings
  const addShojiTier = (parent: T.Group, y: number, w: number, h: number, d: number, wallCol: number, balcony: boolean) => {
    finish(box(parent, wallCol, 0, y, 0, w, h, d), 'plaster')
    // Corner cedar posts
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(parent, wood, sx * (w * 0.5 + 0.06), y, sz * (d * 0.5 + 0.06), 0.65, h + 0.2, 0.65)
    }
    // Glowing shoji windows + vertical timber lattice bars on front/back (+/- Z) and sides (+/- X)
    const spanZ = w * 0.72
    const spanX = d * 0.68
    for (const s of [-1, 1]) {
      finish(box(parent, 0xffd26a, 0, y + 0.2, s * (d * 0.5 + 0.08), spanZ, h * 0.48, 0.2), 'lit')
      finish(box(parent, 0xffd26a, s * (w * 0.5 + 0.08), y + 0.2, 0, 0.2, h * 0.48, spanX), 'lit')
      const bars = Math.max(3, Math.round(spanZ / 3.4))
      for (let b = 0; b <= bars; b++) {
        const bx = -spanZ * 0.5 + (b * spanZ) / bars
        box(parent, wood, bx, y + 0.2, s * (d * 0.5 + 0.16), 0.18, h * 0.5, 0.16)
      }
    }
    if (balcony) {
      const by = y - h * 0.5 + 0.25
      finish(box(parent, woodLight, 0, by, 0, w + 3.6, 0.48, d + 3.6), 'wood')
      // Vermilion lacquered engawa balustrade around all 4 sides
      for (const s of [-1, 1]) {
        box(parent, tile, 0, by + 1.35, s * (d * 0.5 + 1.65), w + 3.5, 0.24, 0.24)
        box(parent, tile, s * (w * 0.5 + 1.65), by + 1.35, 0, 0.24, 0.24, d + 3.5)
        for (let k = -3; k <= 3; k++) {
          box(parent, tile, (k * (w + 2.4)) / 6, by + 0.72, s * (d * 0.5 + 1.65), 0.2, 1.2, 0.2)
          box(parent, tile, s * (w * 0.5 + 1.65), by + 0.72, (k * (d + 2.4)) / 6, 0.2, 1.2, 0.2)
        }
      }
    }
  }

  // 4 Grand Stacked Ryokan Tiers (inspired by Aburaya / Dogo Onsen — ~45m tall landmark!)
  addShojiTier(inn, 9.2, 36, 9.0, 26, wood, true)
  addJapaneseRoof(inn, 14.8, 43, 32, tileDark, true)

  addShojiTier(inn, 20.0, 28, 7.6, 20.5, plaster, true)
  addJapaneseRoof(inn, 25.0, 34.5, 25.8, tileDark, true)

  addShojiTier(inn, 29.6, 20.5, 6.6, 15.2, plaster, true)
  addJapaneseRoof(inn, 34.0, 26.2, 20.0, tile, true)

  addShojiTier(inn, 37.8, 12.6, 5.2, 9.8, plaster, false)
  addJapaneseRoof(inn, 41.4, 17.5, 13.8, tile, false)
  // Golden ridge beam + curved golden shachihoko roof finials at the summit!
  box(inn, gold, 0, 43.4, 0, 14.2, 0.85, 0.95)
  for (const s of [-7.2, 7.2]) {
    oval(inn, gold, s, 44.5, 0, 0.68, 1.45, 0.68, 8)
    oval(inn, gold, s * 1.04, 45.4, 0, 0.42, 0.7, 0.42, 6)
  }

  // Grand Karahafu gilded entrance porch gable facing the drum bridge (+Z)
  finish(box(inn, woodLight, 0, 5.0, 17.5, 28, 0.9, 9.5), 'wood')
  for (let i = -3; i <= 3; i++) tube(inn, wood, i * 4.2, 1.2, 20.8, 0.48, 0.58, 7.6, 6)
  finish(box(inn, tile, 0, 11.4, 17.8, 12.5, 1.8, 7.2), 'tile')
  oval(inn, gold, 0, 12.6, 21.4, 3.8, 1.4, 0.45, 10) // golden karahafu arch crest
  for (const s of [-4.8, 4.8]) tube(inn, tile, s, 8.0, 20.6, 0.52, 0.58, 6.2, 8)

  // East Open-Air Cedar Hot-Bath Pavilion (Rotenburo) with steaming rock-rimmed pool & wooden waterfall
  const eastWing = group(inn, 25.5, 0, 2)
  finish(box(eastWing, stone, 0, 3.0, 0, 14.5, 8.2, 14.5), 'stone')
  box(eastWing, 0x5fe2de, 0, 7.2, 0, 11.4, 0.4, 11.4)
  for (const sx of [-6.1, 6.1]) for (const sz of [-6.0, 6.0]) tube(eastWing, wood, sx, 10.6, sz, 0.34, 0.38, 7.2, 6)
  addJapaneseRoof(eastWing, 14.6, 16.5, 16.5, tileDark, true)
  oval(eastWing, stone, 4.3, 8.0, -3.8, 2.2, 1.4, 2.0, 7) // hot-spring rock boulder spout
  box(eastWing, 0x8ef5f2, 2.9, 7.8, -3.2, 0.9, 1.6, 1.2).rotation.z = 0.35

  // West Tea-House Wing (Chashitsu) linked by an elevated covered cedar sky-gallery!
  const westWing = group(inn, -26.0, 0, -2.5)
  finish(box(westWing, stone, 0, 2.6, 0, 14.0, 8.2, 12.5), 'stone')
  addShojiTier(westWing, 10.2, 12.5, 7.2, 10.8, plaster, true)
  addJapaneseRoof(westWing, 14.8, 16.2, 14.2, tile, true)
  // Covered elevated sky-corridor connecting main hall to tea-house wing
  finish(box(inn, wood, -19.2, 10.0, -2.5, 5.5, 4.2, 4.6), 'wood')
  finish(box(inn, 0xffd26a, -19.2, 10.2, -0.1, 4.4, 1.8, 0.2), 'lit')
  finish(box(inn, tileDark, -19.2, 12.8, -2.5, 6.4, 1.3, 6.2), 'tile')

  // Rear Bathhouse Steam Chimney Tower (Yuya)
  finish(box(inn, stone, -11.5, 18.0, -15.5, 5.2, 28.0, 5.2), 'stone')
  finish(box(inn, copper, -11.5, 33.2, -15.5, 6.8, 2.0, 6.8), 'tile')
  box(inn, gold, -11.5, 34.8, -15.5, 1.2, 1.4, 1.2)

  // Grand Sweeping Vermilion Curved Drum Bridge (Taikobashi) + Kabukimon Entrance Gate + Stone Tōrō Lanterns
  for (let b = -5; b <= 5; b++) {
    const u = b / 5
    const by = 4.6 + 3.4 * (1 - u * u)
    const bz = 30.5 + b * 2.15
    finish(box(inn, tile, 0, by, bz, 6.4, 0.52, 2.3), 'wood')
    for (const s of [-3.0, 3.0]) {
      box(inn, tile, s, by + 1.25, bz, 0.28, 2.0, 0.28)
      oval(inn, brass, s, by + 2.35, bz, 0.26, 0.32, 0.26, 6)
    }
  }
  // Traditional tiled entrance gate (Kabukimon) at foot of bridge + grand stone lanterns
  for (const s of [-3.8, 3.8]) {
    tube(inn, tile, s, 7.6, 42.5, 0.45, 0.55, 7.6, 8)
    finish(box(inn, stone, s * 2.1, 6.6, 22.8, 1.8, 4.8, 1.8), 'stone')
    finish(box(inn, 0xffd066, s * 2.1, 9.8, 22.8, 1.35, 1.65, 1.35), 'lit')
    finish(box(inn, stoneLight, s * 2.1, 11.1, 22.8, 2.5, 0.75, 2.5), 'stone')
  }
  finish(box(inn, tileDark, 0, 11.8, 42.5, 11.2, 1.6, 4.2), 'tile')
  box(inn, gold, 0, 12.9, 42.5, 9.6, 0.45, 0.55)

  addWaver(root, siX + 18, siY + 5.6, siZ + 10, { coat: 0xc8405a, hat: cream, scale: 1.55, yaw: -1.4 }, wavers)

  // Monumental Miyajima-Style Grand Water Torii (Ōtorii) + Grand Lake Shrine Sanctuary on Central Islet (0, y, 1265)
  const isletH = Math.max(2.0, height(0, 1265))
  const shrine = group(staticArch, 0, 0, 1265)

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
    const ly = Math.max(0.8, height(0, 1265 + lz))
    finish(box(shrine, stoneLight, 0, ly + 0.2, lz, 5.2, 0.65, 3.4), 'stone')
    if (i % 2 === 0) {
      for (const s of [-5.2, 5.2]) {
        const sy = Math.max(0.5, height(s, 1265 + lz))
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
  // Sweeping double-tiered shrine roof with golden Chigi cross-finials & Katsuogi logs!
  addJapaneseRoof(sanc, 10.2, 22.5, 17.5, tileDark, true)
  addJapaneseRoof(sanc, 13.8, 15.2, 11.4, tile, false)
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
    '向南飞入绯樱火口湖西岸山腰，层叠朱檐的温泉旅馆掩映在繁茂樱林之间。',
    '满山樱瓣随火山口微风飘过四层朱红回廊与湖心大鸟居，入夜时整座汤屋亮起暖橘灯火。',
    siX,
    siY + 28,
    siZ,
  )

  // Expanded Cascading Travertine Hot-Spring Terraces (7 wider pools!) + Two-Story Traditional Onsen Bathhouse
  const hsX = 192,
    hsZ = 1245,
    hsY = Math.max(12, height(hsX, hsZ))
  const springOrigins: T.Vector3[] = []
  for (let tier = 0; tier < 7; tier++) {
    const tx = hsX + tier * 9.8
    const tz = hsZ + (tier % 2 ? 10 : -10)
    const ty = Math.max(4, height(tx, tz)) + 1.6
    const rad = 18.2 - tier * 1.35
    tube(staticArch, 0xf3ead8, tx, ty - 3.6, tz, rad, rad + 2.5, 11.4, 16)
    tube(staticArch, 0x5fe2de, tx, ty + 2.05, tz, rad - 1.5, rad - 1.5, 0.48, 16)
    // Wide shimmering turquoise overflow waterfall spilling over the travertine lip toward the lower pool!
    if (tier > 0) {
      box(staticArch, 0x7ef0ec, tx - rad + 0.3, ty - 0.8, tz, 1.4, 5.6, 6.4).rotation.z = 0.24
    }
    if (tier % 2 === 0) {
      finish(box(staticArch, stone, tx - rad - 1.8, ty + 2.8, tz, 1.6, 3.8, 1.6), 'stone')
      finish(box(staticArch, 0xffd066, tx - rad - 1.8, ty + 5.2, tz, 1.15, 1.35, 1.15), 'lit')
      box(staticArch, woodLight, tx, ty + 2.9, tz + rad + 1.4, rad * 1.15, 2.6, 0.4) // bamboo privacy fence
    }
    springOrigins.push(new T.Vector3(tx, ty + 2.8, tz))
  }
  // Add Ryokan steam chimney origin into the gentle rising hot-spring steam plumes!
  springOrigins.push(new T.Vector3(siX - 6, siY + 35, siZ - 14))

  // Grand Two-Story Traditional Onsen Bathhouse & Viewing Pavilion crowning the upper terrace!
  const bhX = hsX + 64,
    bhZ = hsZ + 10
  const bhY = Math.max(12, height(bhX, bhZ))
  const bathhouse = group(staticArch, bhX, bhY, bhZ)
  bathhouse.rotation.y = -0.22
  finish(box(bathhouse, stone, 0, -0.6, 0, 21, 7.6, 16.5), 'stone')
  finish(box(bathhouse, stoneLight, 0, 3.3, 0, 21.8, 0.42, 17.3), 'stone')
  // Cantilevered cedar viewing deck overlooking the steaming turquoise pools (-X side)
  finish(box(bathhouse, woodLight, -13.2, 3.5, 0, 6.4, 0.55, 15.6), 'wood')
  for (const sz of [-6.8, -2.2, 2.2, 6.8]) tube(bathhouse, wood, -15.8, -0.5, sz, 0.34, 0.4, 8.2, 6)
  box(bathhouse, tile, -16.2, 4.8, 0, 0.24, 0.24, 15.6)
  addShojiTier(bathhouse, 7.4, 18.2, 7.4, 14.0, wood, false)
  addJapaneseRoof(bathhouse, 12.0, 23.2, 18.5, tileDark, true)
  addShojiTier(bathhouse, 16.2, 12.4, 5.4, 9.6, plaster, true)
  addJapaneseRoof(bathhouse, 19.8, 16.5, 13.0, tile, false)
  box(bathhouse, gold, 0, 21.6, 0, 12.6, 0.65, 0.72)

  const springSteamCount = 34
  const springSteam = new T.InstancedMesh(
    new T.IcosahedronGeometry(2.5, 1),
    new T.MeshBasicMaterial({ color: 0xfffdf9, transparent: true, opacity: 0.34, depthWrite: false }),
    springSteamCount,
  )
  springSteam.frustumCulled = false
  root.add(springSteam)
  add(
    'hotsprings',
    '翠玉温泉梯池',
    '山河志',
    '在绯樱火口湖东岸坡地上，层叠洁白石灰华池蓄满蒸腾着白雾的翠玉温泉。',
    '火山地热温暖了层层叠叠的泉池，清晨与黄昏时水汽会在樱花林间织出轻纱。',
    hsX + 14,
    hsY + 12,
    hsZ,
  )

  // ==========================================================================
  // 8. West — Basalt Wind Plateau: Riveted Airship Mooring Spire + 4-Prop
  //    Meteorological Airship & Giant Lattice Sail Wind Towers + Kites
  // ==========================================================================
  const adX = -1265,
    adZ = -45,
    adY = Math.max(82, height(adX, adZ))
  const dock = group(staticArch, adX, adY, adZ)
  finish(box(dock, stone, 0, -1.4, 0, 52, 14.0, 42), 'stone')
  finish(box(dock, stoneLight, 0, 5.75, 0, 52.8, 0.42, 42.8), 'stone')
  // Supply hangar shed with arched roof & wind-sock mast on the basalt deck
  finish(box(dock, plaster, -16, 8.2, -13, 14, 6.8, 10), 'plaster')
  finish(tube(dock, copper, -16, 11.6, -13, 5.2, 5.2, 14.4, 10), 'tile').rotation.z = PI / 2
  finish(box(dock, 0xffd268, -16, 8.2, -7.9, 5.5, 2.4, 0.22), 'lit')
  tube(dock, iron, 20, 12, 14, 0.22, 0.3, 15, 6)
  tube(dock, tile, 22.8, 18.5, 14, 0.45, 0.95, 4.8, 8).rotation.z = -PI / 2.2
  for (const s of [-1, 1]) {
    finish(tube(dock, iron, s * 14, 23, 0, 2.3, 4.8, 42, 8), 'stone')
    for (const ry of [12, 24, 36]) ring(dock, brass, s * 14, ry, 0, 4.4 - ry * 0.04, 0.42, 6, 14)
    finish(box(dock, 0xffd166, s * 14, 45.2, 0, 2.0, 2.5, 2.0), 'lit')
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = -14 + i * 7
      rod(dock, iron, 0.36, [x, 28, sign * 2.4], [x + 3.5, 23, sign * 2.4])
      rod(dock, iron, 0.36, [x + 3.5, 23, sign * 2.4], [x + 7, 28, sign * 2.4])
    }
    box(dock, iron, 0, 23, sign * 2.4, 28, 0.7, 0.7)
    box(dock, brass, 0, 31.5, sign * 2.8, 28, 0.32, 0.32)
  }
  finish(box(dock, wood, 0, 29, 0, 28, 2.2, 5.8), 'wood')
  finish(box(dock, plaster, 0, 33.5, 0, 7.5, 6.2, 6.2), 'plaster')
  finish(box(dock, 0xffd46e, 0, 33.6, 3.2, 5.2, 2.4, 0.25), 'lit')
  finish(tube(dock, copper, 0, 38.6, 0, 0.4, 5.0, 4.2, 8), 'tile')

  // Detailed Moored Grand Silver-Gold Meteorological Airship with 4 Spinning Outrigger Props!
  const mooredShip = group(root, adX, adY + 48, adZ + 32)
  oval(mooredShip, 0xe8edf2, 0, 0, 0, 12.2, 11.8, 36, 18)
  oval(mooredShip, gold, 0, 0, 0, 12.5, 2.8, 33, 16)
  oval(mooredShip, tile, 0, 0, 0, 12.35, 0.9, 34, 16)
  oval(mooredShip, copper, 0, 0, -34, 3.6, 3.6, 4.2, 12)
  // Physical bow mooring cable linking nose cone to mooring tower!
  rod(mooredShip, brass, 0.2, [0, 0, -36.5], [0, -5.5, -39.5])
  box(mooredShip, iron, 0, -13.2, -3, 4.8, 4.2, 15.5)
  box(mooredShip, 0xffd670, 0, -13.0, -3, 5.0, 1.55, 12.2)
  for (const s of [-1, 1]) {
    box(mooredShip, tile, s * 12.2, 0, 23, 8.4, 0.48, 12.6)
    box(mooredShip, gold, s * 14.8, 0, 23, 1.5, 0.56, 11.6)
    box(mooredShip, tile, 0, s * 12.2, 23, 0.48, 8.4, 12.6)
    for (const ez of [-6, 6]) {
      rod(mooredShip, iron, 0.26, [s * 2.2, -12.6, ez], [s * 7.6, -10.4, ez])
      oval(mooredShip, brass, s * 7.8, -10.4, ez, 1.15, 1.15, 3.2, 10)
    }
  }
  bake(mooredShip)
  const airshipProps: T.Group[] = []
  for (const s of [-1, 1]) {
    for (const ez of [-6, 6]) {
      const pr = group(mooredShip, s * 7.8, -10.4, ez - 3.35)
      box(pr, woodLight, 0, 0, 0, 0.28, 3.4, 0.12)
      box(pr, woodLight, 0, 0, 0, 3.4, 0.28, 0.12)
      bake(pr)
      airshipProps.push(pr)
    }
  }
  add(
    'airshipdock',
    '玄武飞艇系留港',
    '山河志',
    '从玄武风原向西攀升至百米平顶台地，双铁塔上方停泊着银金涂装的巨型气象飞艇。',
    '西风长年吹拂玄武台地，系留港的高塔与巨艇是远航航线的空中补给站。',
    adX,
    adY + 46,
    adZ + 12,
  )

  // Three Giant Lattice Sail Wind Towers + Keeper Cottages + 7 Handcrafted Plateau Kites
  const sailRotors: T.Group[] = []
  for (let i = 0; i < 3; i++) {
    const sx = -1095 + (i - 1) * 58
    const sz = 225 + (i % 2) * 34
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
    bake(rotor)
    sailRotors.push(rotor)
  }
  const kites = Array.from({ length: 7 }, (_, i) => {
    const kg = group(root)
    const kx = -1170 + i * 28
    const kz = 185 + (i % 3) * 36
    const groundY = Math.max(52, height(kx, kz))
    const ky = groundY + 34 + (i % 3) * 12
    const kCol = [tile, gold, copper, coral, 0x62a8e5, 0xa878d8, cream][i]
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
    '在玄武风原南侧台地上，三座巨型水平风帆塔与七只彩绘风筝正迎着强风起舞。',
    '高原常年吹拂稳定的西风，人们在崖边架起巨帆塔阵，也放飞彩筝测算高空风速。',
    -1095,
    Math.max(45, height(-1095, 225)) + 34,
    225,
  )

  // ==========================================================================
  // 9. High-Altitude Astral Cloud Sea (y = 240..278m):
  //    Ornate Astral Clockwork Floating City & 10-Segment Celestial Cloud Dragon
  // ==========================================================================
  const acX = -225,
    acY = 246,
    acZ = -215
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
  finish(tube(astral, stone, 0, 3.3, 0, 32.5, 34.5, 1.9, 14), 'stone')
  finish(tube(astral, stoneLight, 0, 4.6, 0, 22.5, 24.5, 1.2, 14), 'stone')
  ring(astral, brass, 0, 5.28, 0, 22.2, 0.32, 6, 28)
  finish(tube(astral, plaster, 0, 9.6, 0, 14.5, 17.5, 10.2, 12), 'plaster')
  finish(tube(astral, copper, 0, 19.0, 0, 1.6, 13.0, 10.0, 12), 'tile')
  finish(tube(astral, stone, 0, 28.5, 0, 3.6, 4.8, 15, 8), 'stone')
  finish(tube(astral, copper, 0, 38.6, 0, 0.35, 4.6, 6.6, 8), 'tile')
  oval(astral, gold, 0, 42.6, 0, 0.72, 1.4, 0.72, 8)
  // Illuminated celestial clock face mounted on the central spire + 4 flying sky-bridge buttresses
  for (let k = 0; k < 4; k++) {
    const a = (k * tau) / 4
    const cf = group(astral, 0, 29.5, 0)
    cf.rotation.y = a
    tube(cf, brass, 0, 0, 4.35, 2.8, 2.8, 0.3, 18).rotation.x = PI / 2
    tube(cf, 0xfff3c8, 0, 0, 4.5, 2.35, 2.35, 0.16, 18).rotation.x = PI / 2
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
    bake(g)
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
    bake(g)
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
  bake(dragonHead)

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
    bake(sg)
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

  const bakedArch = bake(staticArch, arch)
  bakedArch.castShadow = bakedArch.receiveShadow = true

  const dynamicMailTargets = new Map<string, T.Vector3>([['ch2_mirror_train', trainItem.point]])

  function dragonPoint(s: number, out: T.Vector3) {
    const x = 265 * sin(s) + 55 * sin(s * 2)
    const z = 250 * cos(s)
    const y = 262 + 12.5 * sin(s * 3.0)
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
      animateFreight(t)
      const drift = (distance - trainDistance(t - 0.5, false)) * 1.5
      for (let i = 0; i < steamCount; i++) {
        const u = (t * 0.5 + i / steamCount) % 1
        trainDummy.position.set(sin(u * 5 + i) * 0.8, 7.6 + u * 12, -26.2 + u * drift)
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
        const sa = t * 0.082 + phase
        const sx = -185 + 145 * sin(sa)
        const sz = -1175 + 105 * cos(sa)
        const vx = 145 * cos(sa),
          vz = -105 * sin(sa)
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
          const back = sa - u * 0.09
          const bx = -185 + 145 * sin(back) + sin(d * 2.1 + t) * 2.2
          const bz = -1175 + 105 * cos(back) + cos(d * 1.7 + t) * 2.2
          trainDummy.position.set(bx, Math.max(8, height(bx, bz)) + 1.1 + u * 4.5, bz)
          trainDummy.scale.setScalar(0.5 + 1.6 * sin(u * PI))
          trainDummy.rotation.set(u * 2, d, u)
          trainDummy.updateMatrix()
          skiffDust.setMatrixAt(idx, trainDummy.matrix)
        }
      })
      skiffDust.instanceMatrix.needsUpdate = true

      // Rising milky steam wisps above the Hot Spring Terraces
      for (let i = 0; i < springSteamCount; i++) {
        const orig = springOrigins[i % springOrigins.length]
        const u = (t * 0.16 + i / springSteamCount) % 1
        trainDummy.position.set(
          orig.x + sin(u * 4 + i) * 3.8,
          orig.y + u * 23,
          orig.z + cos(u * 3.5 + i) * 3.8,
        )
        trainDummy.scale.setScalar(0.6 + 2.3 * sin(u * PI))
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
