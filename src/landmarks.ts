import * as T from 'three'
import { group, box, oval, tube, rod, taperRod, ring, lathe, bake, tau } from './shapes'
import { finish } from './surfaces'
import { addPerson, addWaver, type Waver } from './people'

const { sin, cos, PI } = Math
type Height = (x: number, z: number) => number

const plaster = 0xffe0aa,
  tile = 0xb6361c,
  wood = 0x653820,
  lightWood = 0x9c6236,
  stone = 0xb89678,
  stoneLight = 0xd9be9a,
  glass = 0x234458,
  jade = 0x196665,
  amber = 0xffbe49,
  brass = 0xe3a547,
  iron = 0x26323a,
  ivory = 0xfff1cc

// ============================================================================
// 1. 风车牧场 (Hillside Windmill & Harvest Vignette)
// ============================================================================
export function buildWindmill(fixed: T.Group, scene: T.Scene, ground: Height, wavers: Waver[] = []) {
  const millY = ground(119, 105)
  const mill = group(fixed, 119, millY, 105)
  mill.rotation.y = -0.43

  // Stepped stone foundation & tapered plastered tower
  finish(tube(mill, stone, 0, -1.5, 0, 8.75, 9.75, 8, 16), 'stone')
  tube(mill, stoneLight, 0, 2.55, 0, 8.85, 8.95, 0.72, 16)
  finish(tube(mill, plaster, 0, 11.2, 0, 5.65, 8.65, 17.5, 16), 'plaster')
  // Conical red-tile rotating cap + flared wood eaves collar + brass finial
  tube(mill, wood, 0, 19.9, 0, 6.25, 6.45, 1.15, 16)
  finish(tube(mill, tile, 0, 24.3, 0, 0.35, 7.55, 8.2, 16), 'tile')
  tube(mill, brass, 0, 28.65, 0, 0.16, 0.55, 1.2, 10)
  oval(mill, brass, 0, 29.45, 0, 0.52, 0.52, 0.52, 8)
  // Rear cap tail-pole & triangular wind-turning brace (opposite blades, -Z)
  taperRod(mill, wood, 0.32, 0.2, [0, 21.6, -5.8], [0, 7.5, -13.5], 7)
  rod(mill, wood, 0.2, [-3.4, 20.5, -5.0], [0, 11.5, -11.4])
  rod(mill, wood, 0.2, [3.4, 20.5, -5.0], [0, 11.5, -11.4])
  ring(mill, wood, 0, 7.6, -13.6, 1.45, 0.16, 6, 12).rotation.x = 0.45

  // Wrap-around wooden gallery deck & railing + glowing recessed windows
  tube(mill, wood, 0, 11.0, 0, 7.9, 7.9, 0.9, 16)
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12
    const frame = group(mill)
    frame.rotation.y = a
    // Gallery knee braces underneath the deck
    rod(frame, wood, 0.18, [0, 8.6, 7.35], [0, 10.8, 7.85])
    if (j % 2 === 1) {
      box(frame, wood, 0, 15.1, 6.38, 1.9, 3.2, 0.48)
      finish(box(frame, glass, 0, 15.1, 6.62, 1.44, 2.75, 0.16), 'lit')
      box(frame, plaster, 0, 15.1, 6.72, 0.14, 2.75, 0.12)
      box(frame, plaster, 0, 15.3, 6.72, 1.54, 0.14, 0.12)
      box(frame, wood, 0, 13.55, 6.78, 2.32, 0.24, 0.85)
      // Teal wooden shutters flanking each window
      for (const s of [-1, 1]) box(frame, jade, s * 1.18, 15.1, 6.58, 0.48, 2.85, 0.14)
    }
    box(frame, wood, 0, 12.1, 7.62, 0.2, 2.3, 0.2)
    box(frame, wood, 0, 13.08, 7.45, 4.15, 0.22, 0.24)
    box(frame, wood, 0, 20.1, 6.25, 3.55, 0.52, 0.62)
  }

  // Timber entry porch with tiled awning, arched door & stone steps (+Z)
  finish(box(mill, stone, 0, -0.4, 9.8, 5.2, 1.6, 3.4), 'stone')
  finish(box(mill, stoneLight, 0, 0.55, 10.6, 4.6, 0.55, 1.6), 'stone')
  finish(box(mill, wood, 0, 3.4, 8.55, 3.1, 6.2, 0.72), 'wood')
  box(mill, brass, 0.95, 3.2, 8.98, 0.24, 0.55, 0.22)
  for (const s of [-1, 1]) box(mill, wood, s * 2.15, 3.8, 10.4, 0.38, 6.2, 0.38)
  finish(box(mill, tile, 0, 7.2, 9.7, 5.2, 0.45, 3.4), 'tile').rotation.x = 0.34
  // Porch lantern
  finish(box(mill, amber, 0, 6.3, 10.65, 0.58, 0.82, 0.58), 'lit')
  // Rustic grain sacks & flour barrels stacked near the entrance
  for (const [sx, sy, sz, rot] of [
    [3.8, 1.1, 8.9, 0.2],
    [4.8, 0.95, 9.3, -0.15],
    [4.2, 2.15, 8.95, 0.4],
  ]) {
    const sack = oval(mill, ivory, sx, sy, sz, 0.82, 0.98, 0.65, 8)
    sack.rotation.z = rot
  }
  tube(mill, lightWood, -3.9, 1.25, 9.1, 0.78, 0.84, 2.1, 9)
  tube(mill, lightWood, -5.2, 1.15, 8.6, 0.72, 0.78, 1.85, 9)
  // Reactive miller standing outside the porch greeting low-flying planes
  const millerPos = new T.Vector3(2.6, 0.35, 11.1).applyAxisAngle(new T.Vector3(0, 1, 0), -0.43)
  addWaver(
    scene,
    119 + millerPos.x,
    millY + millerPos.y,
    105 + millerPos.z,
    {
      coat: 0xd98c32,
      hat: 0xf4dca0,
      scarf: tile,
      scale: 1.45,
      yaw: -0.13,
    },
    wavers,
  )

  // Split-rail fences following the sampled hillside
  for (const z of [89, 133]) {
    for (let i = 0; i <= 12; i++) {
      const x = 101 + i * 5,
        h = ground(x, z)
      tube(fixed, wood, x, h + 0.66, z, 0.19, 0.26, 3.7, 6)
      if (i)
        for (const y of [0.82, 1.88])
          rod(fixed, 0xa76b3d, 0.16, [x - 5, ground(x - 5, z) + y, z], [x, h + y, z])
    }
  }

  // Animated windmill sail blades
  const sail = group(scene, 119, millY + 18, 105)
  sail.rotation.y = -0.43
  // Windshaft protruding from tower cap
  tube(mill, wood, 0, 18.0, 6.9, 0.95, 1.15, 3.6, 10).rotation.x = PI / 2
  const blades = group(sail, 0, 0, 8.6)
  for (let j = 0; j < 4; j++) {
    const arm = group(blades)
    arm.rotation.z = (tau * j) / 4
    // Tapered wooden stock spar + trailing edge rail + angled cream canvas sail + lattice battens
    taperRod(arm, wood, 0.44, 0.24, [0, 0.8, 0], [0, 17.6, 0], 7)
    box(arm, wood, 3.25, 10.6, 0.24, 0.2, 13.4, 0.2)
    const cloth = box(arm, 0xffefbf, 1.72, 10.65, 0.1, 2.95, 13.0, 0.18)
    cloth.rotation.y = 0.14
    for (let k = 0; k < 7; k++) {
      box(arm, wood, 1.72, 4.1 + k * 2.15, 0.22, 3.28, 0.18, 0.18).rotation.y = 0.14
    }
    rod(arm, wood, 0.12, [0.15, 4.1, 0.15], [3.2, 16.9, 0.25])
  }
  tube(blades, tile, 0, 0, 0.1, 1.35, 1.75, 1.8, 12).rotation.x = PI / 2
  oval(blades, brass, 0, 0, 1.15, 0.95, 0.95, 0.95, 10)
  const bakedBlades = bake(blades)
  bakedBlades.castShadow = bakedBlades.receiveShadow = true
  return { millY, blades }
}

// ============================================================================
// 2. 七孔石桥 (Seven-Arch Stone Masonry Bridge)
// ============================================================================
export function buildBridge(fixed: T.Group) {
  const bridge = group(fixed, -36, 0, -90)
  // Main stone roadway deck, decorative cornice & low parapet walls
  finish(box(bridge, 0xad8360, 0, 23, 0, 306, 3.5, 11), 'stone')
  for (const s of [-1, 1]) {
    finish(box(bridge, 0xe4ba85, 0, 25, s * 5, 306, 1.68, 1), 'stone')
    box(bridge, 0x926749, 0, 21.8, s * 5.65, 307, 0.65, 0.95)
    box(bridge, 0xf2cfa0, 0, 25.95, s * 5.05, 306.5, 0.32, 1.28)
    for (let i = -14; i <= 14; i++) {
      const px = i * 11
      box(bridge, 0xc6986c, px, 25.7, s * 5, 1.56, 2.55, 1.56)
      box(bridge, 0xffdc9e, px, 27.08, s * 5, 2.04, 0.46, 2.04)
      // Wrought-iron bridge lanterns on major pier bollards (every 4th post)
      if (i % 4 === 2 || i % 4 === -2) {
        tube(bridge, iron, px, 29.1, s * 5, 0.14, 0.2, 3.6, 6)
        finish(box(bridge, amber, px, 31.35, s * 5, 0.95, 1.35, 0.95), 'lit')
        tube(bridge, iron, px, 32.3, s * 5, 0.14, 0.82, 0.62, 6)
      }
    }
  }
  // 7 stone masonry arches, carved keystones & triangular pier cutwaters
  for (let i = -3; i <= 3; i++) {
    const x = i * 44
    // Pier shaft + triangular upstream/downstream cutwaters (分水尖)
    finish(box(bridge, 0xb6906f, x - 22, 8, 0, 6.2, 28, 11.2), 'stone')
    for (const s of [-1, 1]) {
      const cut = tube(bridge, stone, x - 22, 4.5, s * 6.8, 3.4, 4.2, 21, 3)
      cut.rotation.y = s > 0 ? 0 : PI
      tube(bridge, stoneLight, x - 22, 15.6, s * 6.8, 0.15, 3.65, 2.4, 3).rotation.y = s > 0 ? 0 : PI
    }
    // Arch voussoirs & highlighted central keystone
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) * PI) / 12
      finish(
        box(bridge, j % 2 ? 0xe4bd90 : 0xd7af81, x + 19 * cos(a), 3 + 18 * sin(a), 0, 5.9, 4.6, 11.4),
        'stone',
      ).rotation.z = a - PI / 2
    }
    // Carved keystone block at arch crown
    box(bridge, 0xf7dbb0, x, 21.1, 0, 2.4, 3.6, 12.1)
  }
  // Right-end final pier cutwater
  finish(box(bridge, 0xb6906f, 3 * 44 + 22, 8, 0, 6.2, 28, 11.2), 'stone')
}

// ============================================================================
// 3. 白帆灯塔 (Coastal Lighthouse & Keeper's Cottage)
// ============================================================================
export function buildLighthouse(fixed: T.Group, scene: T.Scene, ground: Height, wavers: Waver[] = []) {
  const towerY = ground(-70, -285)
  const tower = group(fixed, -70, towerY, -285)

  // Heavy octagonal stone foundation plinth extending below grade
  finish(tube(tower, stone, 0, -2.5, 0, 8.6, 9.6, 9.2, 8), 'stone')
  tube(tower, stoneLight, 0, 2.35, 0, 8.75, 8.85, 0.72, 8)

  // Crisp red-and-white striped tapered masonry tower (5 bands)
  for (let j = 0; j < 5; j++) {
    finish(
      tube(tower, j % 2 ? tile : plaster, 0, 2.4 + j * 5.9, 0, 7.15 - j * 0.62, 7.77 - j * 0.62, 6.0, 16),
      'plaster',
    )
  }

  // Arched heavy timber entrance doorway facing south (+Z)
  finish(box(tower, stoneLight, 0, 4.8, 7.35, 4.2, 6.2, 1.6), 'stone')
  finish(box(tower, wood, 0, 4.4, 7.95, 2.55, 5.1, 0.55), 'wood')
  finish(box(tower, stone, 0, 1.5, 8.8, 4.8, 1.2, 2.4), 'stone')

  // Corbeled gallery deck, wrought-iron balustrade & stairwell windows
  tube(tower, stoneLight, 0, 31.6, 0, 6.35, 5.15, 1.6, 16)
  tube(tower, iron, 0, 32.5, 0, 6.45, 6.45, 0.45, 16)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const frame = group(tower)
    frame.rotation.y = a
    // Corbel bracket under gallery
    box(frame, stone, 0, 30.2, 5.1, 0.52, 2.1, 1.6).rotation.x = 0.45
    // Iron gallery railing post + top rail segment
    box(frame, iron, 0, 33.9, 6.15, 0.16, 2.5, 0.16)
    box(frame, iron, 0, 35.05, 6.02, 2.45, 0.16, 0.18)
    // Recessed framed lit stairwell windows spiraling up the tower
    if (i % 4 === 0) {
      for (let j = 0; j < 3; j++) {
        const wy = 9.2 + j * 6.8
        const wr = 7.05 - j * 0.68
        box(frame, stoneLight, 0, wy, wr, 1.95, 3.05, 0.72)
        finish(box(frame, glass, 0, wy, wr + 0.25, 1.35, 2.45, 0.26), 'lit')
      }
    }
  }

  // Glazed octagonal lantern room + brass mullions + glowing Fresnel lens core
  finish(tube(tower, amber, 0, 35.4, 0, 3.65, 3.65, 5.6, 12), 'lit')
  for (let k = 0; k < 3; k++) {
    ring(tower, brass, 0, 33.9 + k * 1.45, 0, 3.82, 0.12, 6, 16).rotation.x = PI / 2
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    box(tower, iron, 4.15 * sin(a), 35.4, 4.15 * cos(a), 0.24, 5.8, 0.24)
  }
  // Domed red cupola roof (LatheGeometry), brass ventilation ball & weathervane finial
  const cupola: [number, number][] = [
    [4.95, 38.2],
    [4.65, 39.2],
    [3.85, 40.8],
    [2.4, 42.3],
    [0.9, 43.3],
    [0.01, 43.7],
  ]
  lathe(tower, tile, cupola, 0, 0, 0, 14)
  ring(tower, brass, 0, 38.3, 0, 4.95, 0.22, 6, 16).rotation.x = PI / 2
  oval(tower, brass, 0, 44.3, 0, 0.78, 0.78, 0.78, 10)
  taperRod(tower, brass, 0.16, 0.05, [0, 44.9, 0], [0, 48.2, 0], 6)
  box(tower, brass, 0.7, 46.8, 0, 2.4, 0.35, 0.12)

  // Attached cozy lighthouse keeper's cottage nestled against the east base
  const cottage = group(tower, 10.6, 0.4, 2.2)
  cottage.rotation.y = -0.32
  finish(box(cottage, stone, 0, -2.0, 0, 10.8, 5.4, 8.6), 'stone')
  finish(box(cottage, plaster, 0, 3.6, 0, 10.4, 6.2, 8.2), 'plaster')
  for (const s of [-1, 1]) {
    finish(box(cottage, tile, 0, 8.3, s * 2.4, 11.8, 0.65, 6.1), 'tile').rotation.x = s * 0.56
    finish(box(cottage, glass, s * 2.5, 4.1, 4.16, 1.85, 2.1, 0.18), 'lit')
    box(cottage, wood, s * 2.5, 2.95, 4.25, 2.2, 0.22, 0.42)
    finish(box(cottage, glass, 5.26, 4.1, s * 1.8, 0.18, 2.0, 1.75), 'lit')
  }
  finish(box(cottage, wood, 0, 2.4, 4.15, 1.85, 4.1, 0.24), 'wood')
  finish(box(cottage, plaster, 3.2, 10.2, -1.5, 1.3, 4.6, 1.3), 'plaster')
  // Lighthouse keeper on the upper gallery & reactive waving visitor near the cottage door
  addPerson(tower, 4.8, 32.7, 2.4, {
    coat: 0x26577d,
    hat: 0x22303c,
    scarf: amber,
    scale: 1.35,
    yaw: 1.1,
    spyglass: true,
  })
  addWaver(
    scene,
    -70 + 7.4,
    towerY + 0.9,
    -285 + 8.3,
    {
      coat: 0xc94d2c,
      hat: 0xf4dca0,
      scale: 1.4,
      yaw: 0.1,
    },
    wavers,
  )

  return towerY
}

// ============================================================================
// 4. 星落天文台 (Starfall Ridge Observatory)
// ============================================================================
export function buildObservatory(fixed: T.Group, scene: T.Scene, ground: Height, wavers: Waver[] = []) {
  const obsY = ground(594, 54)
  const obs = group(fixed, 594, obsY, 54)

  // Deep stepped circular stone terrace plinth (prevents slope gaps on ridge)
  finish(tube(obs, stone, 0, -8.5, 0, 32.5, 35.5, 19, 20), 'stone')
  finish(tube(obs, stoneLight, 0, 1.4, 0, 31.2, 32.0, 1.4, 20), 'stone')

  // Main cylindrical masonry drum with stone pilasters & warm glowing arched windows
  finish(tube(obs, plaster, 0, 11.2, 0, 22.8, 24.4, 20.5, 20), 'plaster')
  finish(tube(obs, stone, 0, 2.8, 0, 24.4, 25.6, 4.8, 20), 'stone')
  // Decorative jade cornice drum & cantilevered wrap-around observation gallery
  tube(obs, jade, 0, 21.6, 0, 24.6, 23.2, 3.2, 24)
  tube(obs, stoneLight, 0, 22.8, 0, 26.8, 25.4, 1.1, 24)
  ring(obs, brass, 0, 23.4, 0, 26.7, 0.22, 6, 28).rotation.x = PI / 2

  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    const p = group(obs)
    p.rotation.y = a
    // Vertical stone buttress pilaster between windows
    box(p, stoneLight, 0, 11.6, 23.6, 1.65, 17.5, 1.5)
    // Glowing mullioned window bays
    const midA = a + tau / 32
    const w = group(obs)
    w.rotation.y = midA
    box(w, stoneLight, 0, 12.6, 23.2, 4.6, 8.6, 1.4)
    finish(box(w, glass, 0, 12.6, 23.75, 3.6, 7.6, 0.36), 'panes')
    box(w, stone, 0, 8.35, 23.85, 5.1, 0.55, 1.6)
    // Gallery railing posts & handrails
    box(p, iron, 0, 24.6, 26.3, 0.22, 2.5, 0.22)
    box(p, iron, 0, 25.75, 26.1, 10.4, 0.2, 0.22)
    // Four stargazer lamps at cardinal balcony posts
    if (i % 4 === 0) {
      tube(p, iron, 0, 26.8, 26.3, 0.16, 0.2, 2.2, 6)
      finish(box(p, amber, 0, 28.25, 26.3, 1.05, 1.4, 1.05), 'lit')
      tube(p, brass, 0, 29.2, 26.3, 0.16, 0.85, 0.55, 6)
    }
  }

  // Valley-facing grand entrance portico & stone stairs (-X direction)
  const entry = group(obs, -24.5, 1.5, 0)
  finish(box(entry, stone, -2.5, -3.5, 0, 10.5, 8.5, 13.5), 'stone')
  finish(box(entry, plaster, 0, 5.2, 0, 7.5, 10.5, 11.2), 'plaster')
  finish(box(entry, jade, 0, 11.4, 0, 8.8, 1.8, 12.8), 'tile')
  finish(box(entry, wood, -3.85, 4.0, 0, 0.5, 7.4, 4.6), 'wood')
  for (const s of [-1, 1]) {
    tube(entry, stoneLight, -4.6, 5.2, s * 4.4, 0.72, 0.86, 10.4, 8)
    finish(box(entry, amber, -4.4, 7.2, s * 3.1, 0.72, 1.15, 0.72), 'lit')
  }
  for (let st = 0; st < 4; st++) {
    finish(box(entry, stoneLight, -5.8 - st * 1.4, 0.6 - st * 0.65, 0, 1.5, 0.7, 9.6), 'stone')
  }

  // Ribbed cerulean hemispherical dome with open shutter slit & sliding doors
  const domeColor = 0x4d84a8,
    domeDark = 0x2f5a78,
    domeInterior = 0x162433
  oval(obs, domeColor, 0, 23.4, 0, 21.2, 20.6, 21.2, 20)
  // Brass dome rotation track & meridian structural ribs
  ring(obs, brass, 0, 23.6, 0, 21.5, 0.52, 8, 28).rotation.x = PI / 2
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const rib = group(obs, 0, 23.4, 0)
    rib.rotation.y = a
    const arc = ring(rib, brass, 0, 0, 0, 21.1, 0.24, 5, 18)
    arc.scale.set(1, 0.97, 1)
  }
  // Open shutter slit aligned with telescope azimuth (-31.8, 48.3, +9.2)
  const slit = group(obs, 0, 23.4, 0)
  slit.rotation.y = Math.atan2(9.2, 31.8)
  // Recessed dark slit band & twin raised sliding shutter tracks
  box(slit, domeInterior, -10.5, 12.2, 0, 22.5, 15.5, 8.2).rotation.z = -0.58
  for (const s of [-1, 1]) {
    box(slit, domeDark, -10.2, 13.0, s * 5.2, 22.8, 16.0, 1.55).rotation.z = -0.58
    box(slit, brass, -10.2, 13.2, s * 4.35, 22.8, 16.2, 0.36).rotation.z = -0.58
  }
  // Dome crown cupola vent
  tube(obs, brass, 0, 44.0, 0, 2.2, 3.2, 1.8, 12)
  taperRod(obs, brass, 0.22, 0.06, [0, 44.8, 0], [0, 49.5, 0], 6)

  // Multi-stage brass & midnight-blue refractor telescope emerging from the shutter slit
  const scopeBase = [0, 29.5, 0]
  const scopeMid = [-21.5, 42.2, 6.2]
  const scopeTip = [-31.8, 48.3, 9.2]
  const dewTip = [-35.2, 50.3, 10.2]
  taperRod(obs, glass, 5.1, 4.3, scopeBase, scopeMid, 16)
  taperRod(obs, domeDark, 4.3, 3.9, scopeMid, scopeTip, 16)
  taperRod(obs, brass, 4.5, 4.95, scopeTip, dewTip, 16)
  // Dark recessed lens bezel & reflective sapphire objective glass sitting cleanly at the front of the dew shield
  taperRod(obs, domeInterior, 4.35, 4.35, [-35.15, 50.27, 10.18], [-35.42, 50.43, 10.26], 16)
  taperRod(obs, 0x6ecae8, 3.85, 3.85, [-35.38, 50.41, 10.25], [-35.62, 50.55, 10.32], 16)
  taperRod(obs, 0xc9f2ff, 1.65, 1.65, [-35.6, 50.54, 10.31], [-35.7, 50.6, 10.34], 10)
  // Brass reinforcing bands along the telescope barrel
  for (const u of [0.35, 0.65, 0.92]) {
    const px = scopeBase[0] + (scopeTip[0] - scopeBase[0]) * u
    const py = scopeBase[1] + (scopeTip[1] - scopeBase[1]) * u
    const pz = scopeBase[2] + (scopeTip[2] - scopeBase[2]) * u
    taperRod(obs, brass, 4.65 - u * 0.5, 4.65 - u * 0.5, [px - 0.5, py + 0.3, pz + 0.14], [px + 0.5, py - 0.3, pz - 0.14], 16)
  }
  // Parallel brass finder scope mounted atop the main barrel
  taperRod(obs, brass, 0.95, 0.82, [-14.0, 42.5, 4.0], [-28.5, 51.1, 8.2], 10)
  rod(obs, iron, 0.25, [-17.5, 40.4, 5.0], [-17.5, 44.4, 5.0])
  rod(obs, iron, 0.25, [-26.0, 45.2, 7.5], [-26.0, 49.4, 7.5])

  // Brass armillary sphere sculpture on outer terrace (-X, -Z)
  const arm = group(obs, -24.5, 2.2, -16.5)
  finish(tube(arm, stone, 0, 1.8, 0, 2.4, 3.0, 3.6, 8), 'stone')
  tube(arm, brass, 0, 4.2, 0, 0.45, 0.95, 1.4, 10)
  ring(arm, brass, 0, 7.8, 0, 3.1, 0.22, 6, 18)
  const r2 = ring(arm, brass, 0, 7.8, 0, 2.85, 0.18, 6, 18)
  r2.rotation.set(0.75, 0.5, 0)
  const r3 = ring(arm, brass, 0, 7.8, 0, 2.4, 0.15, 6, 18)
  r3.rotation.set(-0.6, 1.2, 0.4)
  oval(arm, amber, 0, 7.8, 0, 0.75, 0.75, 0.75, 10)
  // Night-watch astronomer on the cantilevered balcony & reactive waving visitor on the terrace
  addPerson(obs, -18.5, 23.35, 16.5, {
    coat: 0x2e4d78,
    hat: 0x222c3c,
    scarf: amber,
    scale: 1.5,
    yaw: -0.75,
    spyglass: true,
  })
  addWaver(
    scene,
    594 - 25.8,
    obsY + 2.1,
    54 - 9.8,
    {
      coat: 0xc85432,
      hat: 0xf4dca0,
      scale: 1.45,
      yaw: -0.4,
      backpack: true,
    },
    wavers,
  )

  return obs
}

// ============================================================================
// 5. 松月四重塔 (Pine-Moon Four-Tier Pagoda & Blossom Grove)
// ============================================================================
export function buildPagoda(fixed: T.Group, scene: T.Scene, ground: Height, wavers: Waver[] = []) {
  const temple = group(fixed, -40, ground(-40, -602), -602)

  // Octagonal tiered stone terrace podium extending into island slope
  finish(tube(temple, stone, 0, -4.2, 0, 22.8, 25.5, 11.5, 8), 'stone')
  finish(tube(temple, stoneLight, 0, 2.2, 0, 20.6, 21.8, 2.4, 8), 'stone')
  // Cardinal stone stairs & podium stone balustrade posts
  for (let k = 0; k < 8; k++) {
    const cornerA = (tau * k) / 8
    const faceA = cornerA + PI / 8
    const postG = group(temple)
    postG.rotation.y = cornerA
    box(postG, stoneLight, 0, 4.1, 19.8, 1.15, 2.0, 1.15)
    const edgeG = group(temple)
    edgeG.rotation.y = faceA
    const edgeZ = 19.8 * cos(PI / 8)
    const edgeW = 2 * 19.8 * sin(PI / 8)
    if (k % 2 === 0) {
      for (let st = 0; st < 4; st++) {
        finish(box(edgeG, stoneLight, 0, 2.6 - st * 0.75, edgeZ + 1.2 + st * 1.45, 6.2, 0.75, 1.5), 'stone')
      }
      // Split rail leaving gap for the staircase
      for (const s of [-1, 1]) box(edgeG, stone, s * (edgeW * 0.36), 3.9, edgeZ, edgeW * 0.28, 0.38, 0.52)
    } else {
      box(edgeG, stone, 0, 3.9, edgeZ, edgeW, 0.38, 0.52)
    }
  }
  // Pair of traditional carved stone path lanterns (石灯笼) flanking the south approach
  for (const s of [-1, 1]) {
    const lan = group(temple, s * 6.8, 1.2, 26.5)
    finish(tube(lan, stone, 0, 1.5, 0, 0.65, 1.05, 3.6, 6), 'stone')
    box(lan, stoneLight, 0, 3.5, 0, 1.95, 0.45, 1.95)
    finish(box(lan, amber, 0, 4.45, 0, 1.25, 1.45, 1.25), 'lit')
    tube(lan, stone, 0, 5.55, 0, 0.3, 1.95, 1.1, 6)
    oval(lan, stoneLight, 0, 6.3, 0, 0.36, 0.42, 0.36, 6)
  }

  // 4 ascending octagonal timber tiers with upturned concave jade-tile roofs
  for (let j = 0; j < 4; j++) {
    const r = 14.6 - j * 2.05
    const y = 3.5 + j * 12.2
    const roofBase = y + 7.6
    // Recessed vermilion timber core + glowing shoji/lattice window belt
    finish(tube(temple, tile, 0, y + 3.8, 0, r * 0.92, r * 0.92, 8.2, 8), 'wood')
    finish(tube(temple, amber, 0, y + 4.2, 0, r * 0.95, r * 0.95, 3.6, 8), 'panes')
    // Cantilevered wooden wrap-around veranda deck
    tube(temple, wood, 0, y + 0.4, 0, r + 2.35, r + 1.85, 0.95, 8)
    // Concave flared octagonal jade-tile roof (LatheGeometry with 8 facets!)
    const roofProfile: [number, number][] = [
      [r + 7.6, roofBase - 0.35],
      [r + 4.8, roofBase + 0.75],
      [r + 2.2, roofBase + 2.4],
      [r - 0.6, roofBase + 4.6],
      [Math.max(1.2, r - 3.6), roofBase + 6.9],
    ]
    const roof = lathe(temple, jade, roofProfile, 0, 0, 0, 8)
    void roof
    // Dark wooden eaves soffit underside
    tube(temple, wood, 0, roofBase - 0.45, 0, r + 6.9, r + 6.5, 0.65, 8)

    // 8 corners: pillars, veranda railings, eaves brackets, upturned ridge ribs & hanging lit lanterns
    for (let k = 0; k < 8; k++) {
      const a = (tau * k) / 8
      const ca = cos(a),
        sa = sin(a)
      // Vermilion corner pillar + eaves bracket block (斗拱)
      tube(temple, wood, r * sa, y + 4.0, r * ca, 0.56, 0.64, 8.0, 6)
      box(temple, lightWood, (r + 1.1) * sa, roofBase - 0.9, (r + 1.1) * ca, 1.5, 0.85, 1.5).rotation.y = a
      // Veranda corner post + flat-side wooden rail bar connecting adjacent posts
      const post = group(temple)
      post.rotation.y = a
      box(post, wood, 0, y + 1.65, r + 1.85, 0.32, 2.2, 0.32)
      const rail = group(temple)
      rail.rotation.y = a + PI / 8
      const railR = (r + 1.85) * cos(PI / 8)
      const railW = 2 * (r + 1.85) * sin(PI / 8)
      box(rail, tile, 0, y + 2.45, railR, railW, 0.24, 0.24)
      box(rail, wood, 0, y + 1.65, railR, railW, 0.16, 0.16)
      // Golden/ivory hip ridge rib curving outward & slightly upward to the eaves tip
      taperRod(
        temple,
        ivory,
        0.26,
        0.34,
        [Math.max(1.2, r - 3.5) * sa, roofBase + 6.95, Math.max(1.2, r - 3.5) * ca],
        [(r + 7.95) * sa, roofBase + 0.15, (r + 7.95) * ca],
        6,
      )
      // Hanging hexagonal glowing lantern suspended by iron chain from eaves corner
      const lx = (r + 6.8) * sa,
        lz = (r + 6.8) * ca
      rod(temple, iron, 0.08, [lx, roofBase - 0.1, lz], [lx, roofBase - 1.6, lz])
      tube(temple, wood, lx, roofBase - 1.65, lz, 0.35, 0.95, 0.45, 6)
      finish(tube(temple, amber, lx, roofBase - 2.65, lz, 0.85, 0.75, 1.65, 6), 'lit')
      tube(temple, tile, lx, roofBase - 3.65, lz, 0.55, 0.12, 0.65, 6)
    }
  }

  // Ornate golden 相轮 (sorin) spire crowning the 4th roof (y = 53 .. 74)
  const topY = 53.6
  tube(temple, jade, 0, topY, 0, 2.8, 5.2, 2.6, 8)
  box(temple, brass, 0, topY + 1.5, 0, 3.8, 0.85, 3.8)
  oval(temple, brass, 0, topY + 2.4, 0, 1.85, 1.2, 1.85, 10)
  taperRod(temple, brass, 0.62, 0.22, [0, topY + 2.5, 0], [0, topY + 19.5, 0], 10)
  // 9 sacred golden rings ascending the spire
  for (let r = 0; r < 9; r++) {
    ring(temple, amber, 0, topY + 4.4 + r * 1.15, 0, 1.72 - r * 0.09, 0.18, 6, 14).rotation.x = PI / 2
  }
  // Openwork flame finial & jewel tip
  ring(temple, brass, 0, topY + 16.5, 0, 1.35, 0.16, 6, 12)
  ring(temple, brass, 0, topY + 16.5, 0, 1.35, 0.16, 6, 12).rotation.y = PI / 2
  oval(temple, amber, 0, topY + 19.8, 0, 0.82, 1.15, 0.82, 10)

  // Sculpted flowering cherry/plum trees framing the island
  for (let k = 0; k < 8; k++) {
    const a = (tau * k) / 8 + 0.15
    const x = -40 + 34 * sin(a),
      z = -602 + 34 * cos(a)
    const tree = group(fixed, x, ground(x, z) - 1, z)
    tree.rotation.y = a * 2.3
    // Gnarled trunk + 3 spreading branches
    taperRod(tree, wood, 1.25, 0.82, [0, 0, 0], [0.8, 7.5, 0.4], 7)
    taperRod(tree, wood, 0.72, 0.35, [0.8, 7.2, 0.4], [4.6, 12.6, 2.2], 6)
    taperRod(tree, wood, 0.68, 0.32, [0.7, 7.0, 0.3], [-4.2, 11.8, -1.8], 6)
    taperRod(tree, wood, 0.62, 0.3, [0.8, 7.4, 0.4], [-0.8, 13.6, 3.8], 6)
    const c1 = k % 2 ? 0xe97754 : 0xffa388
    const c2 = k % 2 ? 0xffb396 : 0xffd0be
    oval(tree, c1, 4.8, 13.2, 2.4, 5.6, 4.2, 5.0, 8)
    oval(tree, c2, -4.4, 12.4, -1.8, 5.2, 3.8, 4.6, 8)
    oval(tree, c2, -0.6, 14.5, 3.6, 4.8, 3.6, 4.4, 8)
    oval(tree, c1, 0.8, 15.6, 0.2, 4.4, 3.4, 4.2, 8)
  }
  // Visitors admiring the lake and blossoms from the pagoda stone terrace (one waves eagerly at flybys!)
  addWaver(
    scene,
    -40 + 9.6,
    temple.position.y + 3.4,
    -602 + 15.8,
    {
      coat: 0xb83c28,
      hat: 0xf4dca0,
      scale: 1.45,
      yaw: 0.45,
    },
    wavers,
  )
  addPerson(temple, -10.2, 3.4, 15.2, {
    coat: 0x2a6d6e,
    hat: null,
    scarf: amber,
    scale: 1.4,
    yaw: -0.5,
  })

  return temple
}
