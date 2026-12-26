import * as T from 'three'
import { group, mesh, box, oval, tube, rod, taperRod, ring, lathe, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'

const { sin, cos, PI } = Math

// ============================================================================
// High-Altitude Sky Realm (y = 225..278m):
// 1. Sky Windmill Isle (-245, 242, 235) with sculpted cottage, lattice sails,
//    aqueduct waterfall, mist cloud, hanging rope bridge & gazebo satellite isle
// 2. Ancient Cloud Stone Ring Sanctuary (255, 250, -245) with stepped ruins,
//    fluted monoliths, lintels, fly-through rune portal & 3-axis armillary sphere
// 3. Articulated Celestial Sky Whale with 3-segment tail wave, rowing flippers
//    & periodic blowhole cloud-mist spout
// 4. Luminous Sky Jellyfish Swarm with Fresnel-glow ribs & wavy shader tentacles
// ============================================================================
export function createSkyRealm(scene: T.Scene, arch: T.MeshStandardMaterial) {
  const root = group(scene)
  const staticArch = group(root)

  const rock = 0x7f8893,
    rockDark = 0x5c6774,
    rockWarm = 0x9aa09f,
    grass = 0x7cb856,
    grassRim = 0x99cc62,
    moss = 0x4b874f,
    wood = 0x6b3c22,
    woodLight = 0x9a6237,
    plaster = 0xffe3b2,
    tile = 0xb9371e,
    ivory = 0xfff3d1,
    brass = 0xe5a84a,
    jade = 0x1e6b6b,
    stone = 0xd3c4ab,
    stoneLight = 0xebe0c8,
    crystal = 0x78e6f5

  // --------------------------------------------------------------------------
  // 1. Sky Windmill Floating Island (-245, 242, 235)
  // --------------------------------------------------------------------------
  const isleA = group(staticArch, -245, 242, 235)
  // Craggy terraced underside rock cone + lush meadow crown
  const isleProfile: [number, number][] = [
    [0.01, -37],
    [6.5, -28],
    [13.8, -19],
    [22.5, -10.5],
    [30.5, -3.5],
    [34.0, -0.8],
    [32.0, 1.6],
    [26.5, 3.0],
    [0.01, 3.8],
  ]
  lathe(isleA, rock, isleProfile, 0, 0, 0, 13)
  lathe(
    isleA,
    grass,
    [
      [34.1, -0.3],
      [32.4, 1.8],
      [26.4, 3.2],
      [0.01, 4.0],
    ],
    0,
    0,
    0,
    13,
  )
  // Terraced upper garden meadow mound + perimeter crag buttresses & hanging roots
  tube(isleA, grassRim, -3, 3.6, -2, 18.5, 20.5, 1.4, 11)
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9 + 0.3
    const r = 10 + (i % 3) * 7.2
    const h = 15 + (i % 4) * 5.2
    tube(isleA, i % 2 ? rockDark : rockWarm, cos(a) * r, -15 - (i % 3) * 5.5, sin(a) * r, 3.8, 0.25, h, 6)
    // Hanging mossy vine roots trailing off rim
    if (i % 2 === 0) {
      taperRod(
        isleA,
        moss,
        0.55,
        0.12,
        [cos(a) * 30, 0.5, sin(a) * 30],
        [cos(a) * 28.5, -10 - (i % 3) * 3.5, sin(a) * 28.5],
        5,
      )
    }
  }
  // Natural spring pool + carved timber aqueduct feeding the sky waterfall at south-east rim
  tube(isleA, 0x62c2d9, 8.5, 3.55, 12.5, 5.2, 5.6, 0.45, 12)
  ring(isleA, rockWarm, 8.5, 3.85, 12.5, 5.6, 0.65, 6, 12)
  // Wooden trough aqueduct carrying spring water to the cliff edge
  const chute = group(isleA, 12.6, 3.35, 18.4)
  chute.rotation.y = 0.58
  finish(box(chute, wood, 0, 0, 0, 3.4, 0.45, 13.5), 'wood')
  finish(box(chute, woodLight, -1.6, 0.55, 0, 0.35, 0.85, 13.5), 'wood')
  finish(box(chute, woodLight, 1.6, 0.55, 0, 0.35, 0.85, 13.5), 'wood')
  box(chute, 0x76d6ec, 0, 0.42, 0.3, 2.75, 0.25, 13.4)

  // Satellite floating rock islet linked by a detailed sagging sky rope bridge
  const sat = group(isleA, 43, -5, -16)
  lathe(
    sat,
    rockDark,
    [
      [0.01, -18],
      [5.5, -10],
      [11.8, -1.8],
      [12.4, 0.8],
      [10.8, 1.6],
      [0.01, 2.1],
    ],
    0,
    0,
    0,
    9,
  )
  tube(sat, grassRim, 0, 1.5, 0, 11.2, 12.1, 1.4, 9)
  // Charming wooden sky-bell gazebo pavilion on the satellite isle
  finish(tube(sat, stone, 0, 2.35, 0, 5.2, 5.8, 0.9, 8), 'stone')
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6
    finish(tube(sat, wood, cos(a) * 4.1, 5.4, sin(a) * 4.1, 0.32, 0.36, 5.8, 6), 'wood')
  }
  finish(tube(sat, tile, 0, 9.6, 0, 0.35, 6.2, 3.4, 6), 'tile')
  oval(sat, brass, 0, 11.6, 0, 0.45, 0.65, 0.45, 8)
  // Hanging warm brass lantern inside the gazebo
  rod(sat, ironColor(), 0.08, [0, 8.2, 0], [0, 6.4, 0])
  finish(box(sat, 0xffd066, 0, 5.7, 0, 1.15, 1.55, 1.15), 'lit')

  // Detailed sagging footbridge planks + twin rope handrails + entrance posts
  const bridgePts: [number, number, number][] = []
  for (let i = 0; i <= 9; i++) {
    const u = i / 9
    const bx = 27.5 + u * 11.5,
      by = 1.8 - u * 4.4 - 2.3 * sin(u * PI),
      bz = -10.2 - u * 4.8
    bridgePts.push([bx, by, bz])
    finish(box(isleA, i % 2 ? wood : woodLight, bx, by, bz, 1.15, 0.3, 3.7), 'wood').rotation.y = 0.4
  }
  for (const side of [-1, 1]) {
    const ox = -sin(0.4) * side * 1.75
    const oz = cos(0.4) * side * 1.75
    for (let i = 0; i < bridgePts.length - 1; i++) {
      const a = bridgePts[i],
        b = bridgePts[i + 1]
      rod(isleA, 0xc79e65, 0.09, [a[0] + ox, a[1] + 1.65, a[2] + oz], [b[0] + ox, b[1] + 1.65, b[2] + oz])
      if (i % 3 === 0) {
        rod(isleA, wood, 0.14, [a[0] + ox, a[1], a[2] + oz], [a[0] + ox, a[1] + 1.85, a[2] + oz])
      }
    }
    // Bridge gateway lantern posts
    const p0 = bridgePts[0]
    finish(tube(isleA, wood, p0[0] + ox, p0[1] + 1.6, p0[2] + oz, 0.24, 0.28, 3.4, 6), 'wood')
    finish(box(isleA, 0xffcf64, p0[0] + ox, p0[1] + 3.45, p0[2] + oz, 0.72, 0.9, 0.72), 'lit')
  }

  // Sculpted Ghibli-style Cloud Windmill Cottage + Timber Balcony + Annex + Chimney
  const mill = group(isleA, -4, 3.8, -2)
  mill.rotation.y = 0.55
  finish(tube(mill, rock, 0, 2.8, 0, 6.2, 7.1, 6.0, 12), 'stone')
  finish(tube(mill, plaster, 0, 11.0, 0, 4.4, 6.1, 11.8, 12), 'plaster')
  // Decorative timber belly-band, stone sill collar & wraparound observation deck
  ring(mill, wood, 0, 6.0, 0, 6.2, 0.42, 6, 12)
  finish(tube(mill, woodLight, 0, 5.75, 0, 8.2, 8.2, 0.55, 12), 'wood')
  for (let k = 0; k < 12; k++) {
    const a = (k * tau) / 12
    const rx = cos(a) * 7.8,
      rz = sin(a) * 7.8
    finish(box(mill, wood, rx, 6.65, rz, 0.24, 1.5, 0.24), 'wood')
    // Diagonal deck knee braces
    rod(mill, wood, 0.18, [cos(a) * 6.0, 3.8, sin(a) * 6.0], [rx, 5.65, rz])
  }
  ring(mill, wood, 0, 7.35, 0, 7.85, 0.18, 6, 12)
  // Conical red-tile dome cap + dormered hub housing + finial + chimney
  finish(tube(mill, tile, 0, 19.3, 0, 0.35, 5.9, 6.2, 12), 'tile')
  finish(box(mill, plaster, 0, 15.2, 4.1, 3.0, 2.8, 2.6), 'plaster')
  finish(box(mill, tile, 0, 16.9, 4.1, 3.5, 0.65, 3.1), 'tile')
  oval(mill, brass, 0, 22.8, 0, 0.52, 0.72, 0.52, 10)
  // Cozy cottage wing annex attached on the leeward side
  finish(box(mill, plaster, -6.5, 3.8, -2.5, 6.4, 5.6, 5.4), 'plaster')
  finish(box(mill, rock, -6.5, 0.9, -2.5, 6.7, 2.2, 5.7), 'stone')
  finish(box(mill, tile, -6.5, 7.6, -0.7, 7.2, 0.55, 3.8), 'tile').rotation.x = 0.55
  finish(box(mill, tile, -6.5, 7.6, -4.3, 7.2, 0.55, 3.8), 'tile').rotation.x = -0.55
  finish(box(mill, rockDark, -8.5, 8.2, -3.5, 1.15, 4.2, 1.15), 'stone')
  finish(box(mill, 0xffc95e, -6.5, 4.0, 0.25, 1.45, 1.75, 0.22), 'lit')
  // Glowing cottage windows & arched wooden entrance door
  finish(box(mill, wood, 0, 2.3, 6.75, 2.1, 3.6, 0.35), 'wood')
  finish(box(mill, tile, 0, 4.5, 7.1, 3.0, 0.42, 1.6), 'tile').rotation.x = 0.32
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    const f = group(mill)
    f.rotation.y = a
    finish(box(f, 0xffd066, 0, 11.4, 5.2, 1.4, 2.15, 0.25), 'lit')
    finish(box(f, wood, 0, 10.2, 5.32, 1.75, 0.24, 0.42), 'wood')
  }

  // Golden cloud-meadow trees & glowing path lanterns on the floating island
  for (const [tx, tz, sc] of [
    [-17, 10, 1.2],
    [15, 14, 0.98],
    [-13, -17, 1.08],
    [11, -15, 0.9],
    [-22, -4, 0.88],
  ]) {
    taperRod(isleA, wood, 0.72 * sc, 0.32 * sc, [tx, 2.8, tz], [tx + 0.5, 2.8 + 6.2 * sc, tz], 6)
    oval(isleA, 0xe8a43c, tx + 0.5, 2.8 + 7.6 * sc, tz, 4.0 * sc, 3.2 * sc, 3.8 * sc, 8)
    oval(isleA, 0xffd675, tx + 1.5, 2.8 + 9.2 * sc, tz + 0.9, 2.6 * sc, 2.2 * sc, 2.5 * sc, 7)
    oval(isleA, 0xfff0b2, tx - 0.9, 2.8 + 8.4 * sc, tz - 0.8, 2.0 * sc, 1.8 * sc, 2.0 * sc, 6)
  }

  // Detailed Lattice Cloud-Windmill Sails (animated sibling on root)
  const skyBladesPivot = group(root, -245 - 4, 242 + 19.0, 235 - 2)
  skyBladesPivot.rotation.y = 0.55
  const skyBlades = group(skyBladesPivot, 0, 0, 5.65)
  for (let j = 0; j < 4; j++) {
    const arm = group(skyBlades)
    arm.rotation.z = (tau * j) / 4
    // Main timber spar + outer lattice rail + 6 cross-rungs + cambered canvas sail
    taperRod(arm, wood, 0.34, 0.16, [0, 0.5, 0], [0, 14.8, 0], 6)
    taperRod(arm, woodLight, 0.14, 0.1, [2.7, 3.0, 0.25], [2.4, 14.4, 0.25], 5)
    for (let r = 0; r < 6; r++) {
      const ry = 3.2 + r * 2.2
      box(arm, woodLight, 1.32, ry, 0.12, 2.65, 0.14, 0.16)
    }
    const sail = box(arm, ivory, 1.42, 8.8, 0.22, 2.38, 10.6, 0.12)
    sail.rotation.y = 0.16
    box(arm, tile, 1.42, 13.7, 0.26, 2.42, 0.85, 0.15).rotation.y = 0.16
  }
  oval(skyBlades, brass, 0, 0, 0.45, 1.15, 1.15, 1.15, 10)
  tube(skyBlades, wood, 0, 0, -0.35, 0.55, 0.55, 1.4, 8).rotation.x = PI / 2
  const bakedSkyBlades = bake(skyBlades)
  bakedSkyBlades.castShadow = bakedSkyBlades.receiveShadow = true

  // Drifting miniature floating rock shards orbiting beneath Sky Windmill Isle
  const windShards = [
    [-245 - 28, 224, 235 + 18, 2.4, 0.3],
    [-245 + 26, 219, 235 + 28, 1.9, 1.9],
    [-245 - 12, 212, 235 - 26, 2.1, 3.4],
    [-245 + 34, 228, 235 - 30, 1.6, 4.9],
  ].map(([x, y, z, s, ph]) => {
    const g = group(root, x, y, z)
    lathe(
      g,
      rockDark,
      [
        [0.01, -s * 1.8],
        [s * 0.9, -s * 0.5],
        [s * 1.15, s * 0.25],
        [0.01, s * 0.65],
      ],
      0,
      0,
      0,
      6,
    )
    tube(g, grassRim, 0, s * 0.4, 0, s * 0.95, s * 1.05, s * 0.35, 6)
    const bakedShard = bake(g)
    bakedShard.castShadow = bakedShard.receiveShadow = true
    return { g, baseY: y, ph }
  })

  // Cascading Sky Waterfall pouring off the aqueduct rim + soft vapor cloud at its foot!
  const fallUniforms = { clock: { value: 0 } }
  const fallMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: fallUniforms,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float clock;
      varying vec2 vUv;
      void main() {
        float yDown = vUv.y + clock * 0.55;
        float ribbons = 0.5 + 0.5 * sin(vUv.x * 26.0 + sin(yDown * 4.8) * 0.55);
        float fine = 0.5 + 0.5 * sin(vUv.x * 52.0 - yDown * 6.0 + 1.2);
        float drift = 0.5 + 0.5 * sin(yDown * 16.0 + vUv.x * 9.0);
        float streak = smoothstep(0.24, 0.92, ribbons * 0.58 + fine * 0.26 + drift * 0.16);
        float edge = pow(sin(vUv.x * 3.14159), 0.72);
        float bottomFade = smoothstep(0.0, 0.44, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        vec3 col = mix(vec3(0.66, 0.91, 0.99), vec3(1.0, 0.99, 0.96), streak * 0.8);
        gl_FragColor = vec4(col, edge * bottomFade * (0.46 + 0.4 * streak));
      }
    `,
  })
  const skyFall = new T.Mesh(new T.PlaneGeometry(7.2, 56, 4, 12), fallMat)
  skyFall.position.set(-245 + 16.2, 242 - 24, 235 + 24.4)
  skyFall.rotation.y = 0.58
  const fallMist = group(root, -245 + 17.5, 242 - 46, 235 + 26)
  const mistMat = new T.MeshBasicMaterial({
    color: 0xf4fcff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  })
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    const puff = new T.Mesh(new T.IcosahedronGeometry(4.2 + (i % 2) * 1.4, 1), mistMat)
    puff.position.set(cos(a) * 4.5, (i % 3) * 1.8, sin(a) * 4.5)
    puff.scale.set(1.3, 0.72, 1.3)
    fallMist.add(puff)
  }
  root.add(skyFall)

  // --------------------------------------------------------------------------
  // 2. Ancient Cloud Stone Ring Sanctuary (255, 250, -245) — Fly-Through Portal!
  // --------------------------------------------------------------------------
  const isleB = group(staticArch, 255, 250, -245)
  lathe(
    isleB,
    rock,
    [
      [0.01, -41],
      [8.5, -30],
      [19.5, -17],
      [33.0, -6.5],
      [39.8, -0.8],
      [37.8, 1.6],
      [0.01, 2.3],
    ],
    0,
    0,
    0,
    14,
  )
  // Craggy underside stalactites
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8 + 0.2
    const r = 13 + (i % 3) * 6.5
    tube(isleB, rockDark, cos(a) * r, -18 - (i % 2) * 6, sin(a) * r, 4.0, 0.3, 18 + (i % 3) * 5, 6)
  }
  // Stepped circular sanctuary plaza + brass celestial meridian inlay + 4 carved staircases
  finish(tube(isleB, stone, 0, 2.1, 0, 35.8, 37.2, 1.3, 16), 'stone')
  finish(tube(isleB, stoneLight, 0, 3.1, 0, 24.5, 26.8, 1.1, 16), 'stone')
  finish(tube(isleB, stone, 0, 3.9, 0, 12.2, 14.0, 0.85, 16), 'stone')
  ring(isleB, brass, 0, 4.38, 0, 11.4, 0.26, 6, 28)
  ring(isleB, brass, 0, 3.7, 0, 23.8, 0.28, 6, 32)
  // Mossy sanctuary garden patches around outer terrace
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8 + PI / 8
    oval(isleB, moss, sin(a) * 32.5, 2.8, cos(a) * 32.5, 4.2, 0.65, 2.8, 7).rotation.y = a
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * tau) / 4 + PI / 4
    const stair = group(isleB)
    stair.rotation.y = a
    for (let st = 0; st < 4; st++) {
      finish(box(stair, stoneLight, 0, 2.75 + st * 0.32, 24.8 + st * 1.15, 6.2, 0.42, 1.35), 'stone')
    }
  }

  // 8 Fluted Ancient Stone Monoliths + Stepped Plinths + Alternating Lintels + Glowing Braziers
  const pillarCoords: [number, number, number][] = []
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8
    const px = sin(a) * 29.0,
      pz = cos(a) * 29.0
    const pillarH = 13.5 + (k % 2) * 3.2
    pillarCoords.push([px, pillarH, pz])
    // Stepped base plinth
    finish(box(isleB, stone, px, 3.1, pz, 4.6, 1.2, 4.6), 'stone').rotation.y = a
    // Fluted column shaft (octagonal with recessed corner bands)
    finish(tube(isleB, stoneLight, px, 3.6 + pillarH * 0.5, pz, 1.55, 1.85, pillarH, 8), 'stone').rotation.y = a
    // Carved capital abacus + jade frieze band
    finish(box(isleB, stone, px, 3.6 + pillarH + 0.5, pz, 4.3, 1.0, 4.3), 'stone').rotation.y = a
    box(isleB, jade, px, 3.6 + pillarH - 0.5, pz, 3.5, 0.55, 3.5).rotation.y = a
    // Warm glowing brass sanctuary brazier atop alternating pillars
    if (k % 2 === 0) {
      tube(isleB, brass, px, 3.6 + pillarH + 1.35, pz, 1.25, 0.85, 0.9, 8)
      finish(tube(isleB, 0xffd268, px, 3.6 + pillarH + 2.4, pz, 0.28, 0.92, 1.65, 7), 'lit')
    }
  }
  // Carved lintel architraves spanning alternating pairs of monoliths
  for (const [i, j] of [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
  ]) {
    const [x1, h1, z1] = pillarCoords[i]
    const [x2, h2, z2] = pillarCoords[j]
    const yTop = 3.6 + Math.min(h1, h2) + 1.15
    const mx = (x1 + x2) * 0.5,
      mz = (z1 + z2) * 0.5
    const len = Math.hypot(x2 - x1, z2 - z1) + 2.4
    const ang = Math.atan2(x2 - x1, z2 - z1)
    finish(box(isleB, stone, mx, yTop, mz, 2.4, 1.55, len), 'stone').rotation.y = ang
    box(isleB, brass, mx, yTop + 0.88, mz, 1.4, 0.24, len * 0.9).rotation.y = ang
  }

  // Monumental Fly-Through Ancient Carved Stone Ring Portal hovering at y = +25 above sanctuary!
  const portal = group(isleB, 0, 25, 0)
  portal.rotation.y = -0.78 // faces valley center so flying NE -> SW glides straight through!
  ring(portal, stone, 0, 0, 0, 19.8, 2.25, 10, 32)
  ring(portal, stoneLight, 0, 0, 0, 21.6, 0.72, 8, 32)
  ring(portal, brass, 0, 0, 0, 17.3, 0.52, 8, 32)
  ring(portal, jade, 0, 0, 0, 18.4, 0.35, 6, 32)
  // Twin carved stone buttress anchors rising from plaza toward lower portal rim
  for (const s of [-1, 1]) {
    taperRod(portal, stone, 2.4, 1.45, [s * 14.5, -21.5, 0], [s * 12.2, -14.8, 0], 8)
    box(portal, brass, s * 13.4, -18.2, 0, 3.2, 0.55, 3.2)
  }
  for (let k = 0; k < 12; k++) {
    const a = (k * tau) / 12
    const rune = box(portal, jade, cos(a) * 19.8, sin(a) * 19.8, 0, 2.5, 2.5, 5.1)
    rune.rotation.z = a
    const gem = box(portal, crystal, cos(a) * 19.8, sin(a) * 19.8, 0, 0.85, 0.85, 5.55)
    gem.rotation.z = a
  }
  const bakedArch = bake(staticArch, arch)
  bakedArch.castShadow = bakedArch.receiveShadow = true

  // Ethereal translucent inner shimmer rim inside the stone ring portal
  const portalShimmer = new T.Mesh(
    new T.RingGeometry(15.2, 17.1, 36),
    new T.MeshBasicMaterial({
      color: 0x8ef2ff,
      transparent: true,
      opacity: 0.22,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  portalShimmer.position.set(255, 250 + 25, -245)
  portalShimmer.rotation.y = -0.78
  root.add(portalShimmer)

  // Floating carved stone shards orbiting slowly beneath Ancient Stone Ring Sanctuary
  const ruinShards = [
    [255 + 34, 232, -245 + 22, 2.3, 0.8],
    [255 - 32, 228, -245 + 26, 2.0, 2.2],
    [255 - 26, 224, -245 - 32, 2.5, 3.9],
    [255 + 28, 236, -245 - 30, 1.8, 5.3],
  ].map(([x, y, z, s, ph]) => {
    const g = group(root, x, y, z)
    box(g, stone, 0, 0, 0, s * 1.4, s * 2.2, s * 1.2)
    box(g, jade, 0, s * 0.2, 0, s * 1.5, s * 0.35, s * 1.3)
    const bakedRune = bake(g)
    bakedRune.castShadow = bakedRune.receiveShadow = true
    return { g, baseY: y, ph }
  })

  // Intricate Levitating Azure Crystal Spire + 4 Orbiting Shards + 3-Axis Brass Armillary Sphere
  const shrineCore = group(root, 255, 250 + 25, -245)
  const crystalMat = new T.MeshBasicMaterial({ color: crystal, transparent: true, opacity: 0.94 })
  const obelisk = new T.Group()
  const mainSpire = new T.Mesh(new T.OctahedronGeometry(3.4, 0), crystalMat)
  mainSpire.scale.set(0.68, 2.15, 0.68)
  const collarRing = new T.Mesh(
    new T.TorusGeometry(2.6, 0.22, 6, 18),
    new T.MeshBasicMaterial({ color: brass }),
  )
  collarRing.rotation.x = PI / 2
  obelisk.add(mainSpire, collarRing)
  const miniShards = Array.from({ length: 4 }, (_, k) => {
    const m = new T.Mesh(new T.OctahedronGeometry(0.95, 0), crystalMat)
    m.scale.set(0.65, 1.7, 0.65)
    obelisk.add(m)
    return { m, a0: (k * tau) / 4 }
  })
  const obeliskHalo = new T.Mesh(
    new T.SphereGeometry(7.2, 14, 10),
    new T.MeshBasicMaterial({
      color: 0x5cd8f5,
      transparent: true,
      opacity: 0.22,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const makeAstroRing = (r: number, tubeR: number, beads: number) => {
    const g = new T.Group()
    ring(g, brass, 0, 0, 0, r, tubeR, 8, 28)
    for (let k = 0; k < beads; k++) {
      const a = (k * tau) / beads
      oval(g, k % 2 ? crystal : 0xffe08a, cos(a) * r, sin(a) * r, 0, 0.58, 0.58, 0.58, 8)
    }
    const bakedRing = bake(g)
    bakedRing.castShadow = bakedRing.receiveShadow = true
    return g
  }
  const astroA = makeAstroRing(7.8, 0.26, 4)
  const astroB = makeAstroRing(10.2, 0.24, 6)
  const astroC = makeAstroRing(12.4, 0.2, 4)
  shrineCore.add(obelisk, obeliskHalo, astroA, astroB, astroC)

  // --------------------------------------------------------------------------
  // 3. Sculpted Articulated Celestial Sky Whale (云海巨鲸, y ≈ 258m)
  // Local forward: -Z, dorsal: +Y, span: ±X
  // --------------------------------------------------------------------------
  const whale = group(root)
  const wDeep = 0x264b6e,
    wBlue = 0x3b6f98,
    wMid = 0x4f8cb5,
    wAqua = 0x7cd8ea,
    wGlow = 0xc5f8ff,
    wBelly = 0xfff2d6,
    wGroove = 0xd6c09d,
    wGold = 0xffcf6a,
    wInk = 0x162230

  // 3a. Sculpted anterior head & torso (baked)
  const wFront = group(whale)
  // Main arched whale barrel + sloped brow + broad humpback rostrum
  oval(wFront, wBlue, 0, 0.9, -2.0, 4.9, 4.3, 11.4, 16)
  oval(wFront, wDeep, 0, 2.35, -3.4, 3.85, 2.85, 9.6, 14)
  oval(wFront, wDeep, 0, 1.15, -11.4, 3.35, 2.15, 5.4, 12)
  // Rounded chin & lower jaw with arched baleen mouthline
  oval(wFront, wBelly, 0, -1.65, -2.8, 4.55, 2.5, 10.6, 14)
  oval(wFront, wBelly, 0, -0.78, -11.2, 3.15, 1.45, 5.2, 12)
  oval(wFront, wInk, 0, 0.12, -13.1, 2.95, 0.34, 3.2, 10)
  // Delicate ventral throat grooves (humpback pleats)
  for (let g = -3; g <= 3; g++) {
    taperRod(
      wFront,
      wGroove,
      0.16,
      0.12,
      [g * 0.62, -1.85 + Math.abs(g) * 0.14, -14.2 + Math.abs(g) * 0.45],
      [g * 0.88, -3.55 + Math.abs(g) * 0.25, -1.5],
      5,
    )
  }
  // Humpback snout tubercles (characteristic sensory nodules) & twin blowhole ridge
  for (let k = 0; k < 5; k++) {
    const z = -10.8 - k * 1.1
    const spread = 2.1 - k * 0.32
    oval(wFront, wMid, spread, 2.15 - k * 0.18, z, 0.32, 0.24, 0.38, 6)
    oval(wFront, wMid, -spread, 2.15 - k * 0.18, z, 0.32, 0.24, 0.38, 6)
  }
  oval(wFront, wDeep, 0, 3.35, -9.2, 1.35, 0.45, 1.65, 8)
  oval(wFront, wInk, -0.35, 3.72, -9.3, 0.22, 0.1, 0.42, 6)
  oval(wFront, wInk, 0.35, 3.72, -9.3, 0.22, 0.1, 0.42, 6)
  // Swept sculpted dorsal hump & fin with celestial glowing edge
  const dorsalShape = new T.Shape()
  dorsalShape.moveTo(0, 0)
  dorsalShape.quadraticCurveTo(1.2, 2.8, 3.6, 3.1)
  dorsalShape.quadraticCurveTo(2.9, 1.2, 4.4, 0)
  dorsalShape.closePath()
  const dorsalFin = extrude(wFront, wDeep, dorsalShape, 0.55, 0.14, 0, 3.55, 2.8)
  dorsalFin.rotation.y = -PI / 2
  taperRod(wFront, wAqua, 0.24, 0.12, [0, 4.2, 3.1], [0, 6.45, 6.2], 6)
  // Celestial dorsal spine chevrons & glowing constellation flank markings
  for (let k = 0; k < 5; k++) {
    const z = -7.2 + k * 2.9
    oval(wFront, wAqua, 0, 4.85 - Math.abs(k - 1.5) * 0.32, z, 1.15 - k * 0.1, 0.2, 0.92, 8)
    oval(wFront, wGlow, 0, 4.98 - Math.abs(k - 1.5) * 0.32, z, 0.55, 0.15, 0.42, 6)
  }
  for (const s of [-1, 1]) {
    // Expressive eye ridge, warm golden iris, dark pupil & bright highlight
    oval(wFront, wDeep, s * 3.65, 0.42, -10.1, 0.72, 0.48, 0.92, 8)
    oval(wFront, wGold, s * 4.05, 0.24, -10.2, 0.38, 0.36, 0.42, 8)
    oval(wFront, wInk, s * 4.3, 0.24, -10.28, 0.2, 0.24, 0.24, 7)
    oval(wFront, wGlow, s * 4.38, 0.34, -10.38, 0.08, 0.08, 0.08, 5)
    // Flowing sky-aqua flank stripes & star spots
    for (let k = 0; k < 5; k++) {
      const x = s * (4.4 - k * 0.32)
      const y = 2.0 - k * 0.18
      const z = -6.8 + k * 3.1
      oval(wFront, wAqua, x, y, z, 0.52, 0.34, 1.35, 7).rotation.y = -s * 0.22
      oval(wFront, wGlow, x + s * 0.14, y + 0.06, z, 0.24, 0.2, 0.65, 6).rotation.y = -s * 0.22
    }
  }
  const bakedWFront = bake(wFront)
  bakedWFront.castShadow = bakedWFront.receiveShadow = true

  // 3b. Articulated Swept Humpback Pectoral Flippers (gentle rowing animation!)
  const whaleFlippers = [-1, 1].map((s) => {
    const piv = group(whale, s * 4.35, -0.75, -3.2)
    const flip = new T.Shape()
    flip.moveTo(0, -1.9)
    flip.quadraticCurveTo(s * 5.2, -1.1, s * 11.8, 3.8)
    flip.quadraticCurveTo(s * 12.6, 5.2, s * 10.2, 5.5)
    flip.quadraticCurveTo(s * 5.8, 4.9, 0, 2.5)
    flip.closePath()
    const topM = extrude(piv, wDeep, flip, 0.58, 0.16, 0, 0.18, 0)
    topM.rotation.x = PI / 2
    const botM = extrude(piv, wBelly, flip, 0.28, 0.08, 0, -0.22, 0)
    botM.rotation.x = PI / 2
    botM.scale.set(0.95, 0.92, 1)
    // Scalloped tubercles & luminous leading trim along each flipper
    taperRod(piv, wAqua, 0.32, 0.16, [s * 0.5, 0.35, -1.55], [s * 11.4, 0.18, 3.7], 6)
    for (let k = 0; k < 4; k++) {
      const u = 0.22 + k * 0.22
      oval(piv, wGlow, s * (11.2 * u), 0.42, -1.4 + 5.1 * u, 0.52, 0.2, 0.42, 6)
    }
    const bakedPiv = bake(piv)
    bakedPiv.castShadow = bakedPiv.receiveShadow = true
    return { piv, side: s }
  })

  // 3c. 3-Segment Articulated Tail Peduncle & Sweeping Crescent Flukes (fluid traveling S-wave!)
  const tailMid = group(whale, 0, 0.45, 7.6)
  taperRod(tailMid, wBlue, 3.65, 2.25, [0, 0, -0.5], [0, 0.15, 6.2], 12)
  taperRod(tailMid, wBelly, 2.95, 1.55, [0, -1.25, -0.4], [0, -0.82, 5.8], 10)
  taperRod(tailMid, wDeep, 1.55, 0.95, [0, 2.15, -0.4], [0, 1.55, 5.8], 8)
  for (const s of [-1, 1]) oval(tailMid, wGlow, s * 2.4, 0.65, 2.8, 0.36, 0.22, 0.95, 6)
  const bakedTM = bake(tailMid)
  bakedTM.castShadow = bakedTM.receiveShadow = true

  const tailEnd = group(tailMid, 0, 0.15, 5.8)
  taperRod(tailEnd, wDeep, 2.2, 1.05, [0, 0, -0.3], [0, 0.1, 5.4], 10)
  taperRod(tailEnd, wBelly, 1.45, 0.62, [0, -0.78, -0.2], [0, -0.35, 5.0], 8)
  oval(tailEnd, wAqua, 0, 1.25, 2.2, 0.52, 0.22, 1.6, 6)
  const bakedTE = bake(tailEnd)
  bakedTE.castShadow = bakedTE.receiveShadow = true

  const fluke = group(tailEnd, 0, 0.1, 5.1)
  for (const s of [-1, 1]) {
    const fl = new T.Shape()
    fl.moveTo(0, -0.3)
    fl.quadraticCurveTo(s * 4.8, 0.4, s * 9.4, 4.5)
    fl.quadraticCurveTo(s * 8.6, 5.8, s * 6.4, 5.2)
    fl.quadraticCurveTo(s * 2.8, 4.1, s * 0.45, 2.1)
    fl.lineTo(0, 2.6)
    fl.closePath()
    const fm = extrude(fluke, wDeep, fl, 0.4, 0.12, 0, 0.12, 0)
    fm.rotation.x = PI / 2
    const fb = extrude(fluke, wBelly, fl, 0.18, 0.05, 0, -0.14, 0)
    fb.rotation.x = PI / 2
    fb.scale.set(0.92, 0.9, 1)
    taperRod(fluke, wAqua, 0.22, 0.1, [s * 0.5, 0.24, 0.05], [s * 9.0, 0.16, 4.4], 6)
    oval(fluke, wGlow, s * 7.6, 0.22, 4.4, 0.95, 0.14, 0.65, 6)
  }
  const bakedFluke = bake(fluke)
  bakedFluke.castShadow = bakedFluke.receiveShadow = true

  // 3d. Blowhole Cloud-Mist Spout (periodic shimmering sunlit plume rising from the whale's crown!)
  const spoutCount = 12
  const spoutMesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.75, 1),
    new T.MeshBasicMaterial({ color: 0xf6fdff, transparent: true, opacity: 0.48, depthWrite: false }),
    spoutCount,
  )
  spoutMesh.frustumCulled = false
  whale.add(spoutMesh)
  const spoutDummy = new T.Object3D()

  // --------------------------------------------------------------------------
  // 4. Luminous Sky Jellyfish Swarm (8 sculpted translucent sky jellies)
  // --------------------------------------------------------------------------
  const jellySpec = [
    [-212, 255, 205, 1.18, 0],
    [-272, 260, 265, 0.98, 1.3],
    [-225, 248, 272, 0.88, 2.6],
    [222, 262, -215, 1.24, 0.7],
    [286, 258, -268, 1.02, 2.1],
    [245, 270, -285, 0.92, 3.8],
    [15, 256, -12, 1.12, 1.9],
    [-42, 264, 48, 0.95, 4.5],
  ]
  const jellyUniforms = { clock: { value: 0 }, dark: { value: 0 } }
  const jellyBellGeo = new T.SphereGeometry(2.75, 20, 12, 0, tau, 0, PI * 0.64)
  // Subtle scalloped margin & flowing wavy tentacle shader
  const makeJellyBellMat = (tintA: number, tintB: number) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        ...jellyUniforms,
        colA: { value: new T.Color(tintA) },
        colB: { value: new T.Color(tintB) },
      },
      vertexShader: `
        varying vec3 vN, vV, vP;
        void main() {
          vP = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float clock, dark;
        uniform vec3 colA, colB;
        varying vec3 vN, vV, vP;
        void main() {
          float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.75);
          float ang = atan(vP.z, vP.x);
          float ribs = pow(0.5 + 0.5 * cos(ang * 12.0), 4.0);
          float rimBand = smoothstep(0.35, -0.35, vP.y);
          vec3 col = mix(colA, colB, fres * 0.7 + ribs * 0.3);
          col += vec3(0.95, 0.98, 1.0) * (fres * 0.45 + ribs * 0.22 * rimBand);
          float alpha = (0.34 + 0.42 * fres + 0.16 * ribs + 0.2 * dark) * (0.82 + 0.18 * sin(clock * 2.2));
          gl_FragColor = vec4(col, min(0.92, alpha));
        }
      `,
    })
  const makeTentacleMat = (hex: number) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        ...jellyUniforms,
        tint: { value: new T.Color(hex) },
      },
      vertexShader: `
        uniform float clock;
        varying float vH;
        void main() {
          vec3 p = position;
          // y goes from +3.7 (top) down to -3.7 (tip)
          float d = clamp((3.7 - p.y) / 7.4, 0.0, 1.0);
          vH = d;
          p.x += sin(clock * 2.1 + d * 4.5 + p.z * 2.0) * d * d * 0.95;
          p.z += cos(clock * 1.85 + d * 4.2 + p.x * 2.0) * d * d * 0.85;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float dark;
        uniform vec3 tint;
        varying float vH;
        void main() {
          float fade = (1.0 - vH) * (0.48 + 0.34 * dark);
          gl_FragColor = vec4(tint, fade);
        }
      `,
    })

  const bellMatCyan = makeJellyBellMat(0x5edbf0, 0xcdfcff)
  const bellMatViolet = makeJellyBellMat(0xaf82ff, 0xf2d4ff)
  const tentMatCyan = makeTentacleMat(0xb8f7ff)
  const tentMatViolet = makeTentacleMat(0xe8caff)
  const tentGeo = new T.CylinderGeometry(0.11, 0.02, 7.4, 5, 10, true)
  const oralGeo = new T.CylinderGeometry(0.32, 0.06, 4.4, 6, 8, true)

  const jellies = jellySpec.map(([jx, jy, jz, sc, ph], i) => {
    const jg = group(root, jx, jy, jz)
    jg.scale.setScalar(sc)
    const violet = i % 2 === 1
    const bell = new T.Mesh(jellyBellGeo, violet ? bellMatViolet : bellMatCyan)
    // Glowing inner bioluminescent organ + soft halo
    const core = new T.Mesh(
      new T.SphereGeometry(1.05, 10, 8),
      new T.MeshBasicMaterial({
        color: violet ? 0xffe6a3 : 0xfff5c4,
        transparent: true,
        opacity: 0.88,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    core.position.y = 0.65
    core.scale.set(1.0, 0.72, 1.0)
    const frill = new T.Mesh(
      new T.TorusGeometry(2.38, 0.16, 6, 20),
      new T.MeshBasicMaterial({
        color: violet ? 0xf4ccff : 0xbef9ff,
        transparent: true,
        opacity: 0.65,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    frill.rotation.x = PI / 2
    frill.position.y = -0.32
    jg.add(bell, core, frill)
    const tMat = violet ? tentMatViolet : tentMatCyan
    // 2 inner ruffled oral arms + 6 outer trailing ribbon tentacles
    for (let k = 0; k < 2; k++) {
      const arm = new T.Mesh(oralGeo, tMat)
      arm.position.set((k ? 1 : -1) * 0.36, -1.6, 0)
      jg.add(arm)
    }
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6 + 0.3
      const r = 1.45 + (k % 2) * 0.32
      const tent = new T.Mesh(tentGeo, tMat)
      tent.position.set(cos(a) * r, -3.5, sin(a) * r)
      jg.add(tent)
    }
    return { g: jg, base: [jx, jy, jz], sc, ph }
  })

  const whalePos = new T.Vector3(155, 258, 202)
  const jellyPos = new T.Vector3(195, 256, 175)

  return {
    windmillCenter: new T.Vector3(-245, 256, 235),
    portalCenter: new T.Vector3(255, 275, -245),
    whalePos,
    jellyPos,
    animate(t: number, dark: number) {
      skyBlades.rotation.z = t * 0.52
      fallUniforms.clock.value = t
      jellyUniforms.clock.value = t
      jellyUniforms.dark.value = dark
      fallMist.rotation.y = t * 0.25
      fallMist.position.y = 242 - 46 + 1.4 * sin(t * 0.9)

      // Bobbing satellite rock shards around both floating islands
      for (const s of windShards) {
        s.g.position.y = s.baseY + 1.35 * sin(t * 0.72 + s.ph)
        s.g.rotation.y = t * 0.08 + s.ph
      }
      for (const s of ruinShards) {
        s.g.position.y = s.baseY + 1.5 * sin(t * 0.65 + s.ph)
        s.g.rotation.y = -t * 0.1 + s.ph
      }

      // Ancient Sanctuary crystal obelisk, orbiting shards & 3-axis brass armillary rings
      obelisk.rotation.y = t * 0.62
      shrineCore.position.y = 275 + 1.9 * sin(t * 1.1)
      for (let k = 0; k < miniShards.length; k++) {
        const ms = miniShards[k]
        const a = ms.a0 + t * 0.95
        ms.m.position.set(cos(a) * 4.8, 1.1 * sin(t * 1.8 + k * 1.5), sin(a) * 4.8)
        ms.m.rotation.y = -a
      }
      astroA.rotation.set(t * 0.42, t * 0.35, 0)
      astroB.rotation.set(-t * 0.28, t * 0.5, 0.42)
      astroC.rotation.set(0.35 * sin(t * 0.3), -t * 0.22, t * 0.34)
      ;(portalShimmer.material as T.MeshBasicMaterial).opacity = 0.16 + 0.14 * dark + 0.05 * sin(t * 2.1)

      // Serene high-altitude Sky Whale swimming path with realistic tangent pitch, banking roll,
      // 3-segment traveling tail S-wave, graceful rowing flippers & periodic cloud-mist spout!
      const a = t * 0.048 + 0.6
      const wx = 278 * sin(a) + 28 * sin(a * 2.0)
      const wz = 246 * cos(a)
      const wy = 259 + 8.5 * sin(t * 0.32) + 2.2 * sin(t * 0.64)
      const vx = 278 * cos(a) * 0.048 + 56 * cos(a * 2.0) * 0.048
      const vz = -246 * sin(a) * 0.048
      const vy = 8.5 * 0.32 * cos(t * 0.32) + 2.2 * 0.64 * cos(t * 0.64)
      const horizSpeed = Math.hypot(vx, vz)
      whale.position.set(wx, wy, wz)
      whalePos.copy(whale.position)
      const pitchAngle = Math.atan2(vy, Math.max(1, horizSpeed)) * 0.85
      const bankAngle = 0.14 * sin(a) + 0.07 * sin(t * 0.45)
      whale.rotation.set(pitchAngle, Math.atan2(-vx, -vz), bankAngle, 'YXZ')

      // Fluid 3-stage traveling sine wave down the spine & flukes
      const swimPhase = t * 1.48
      tailMid.rotation.x = 0.13 * sin(swimPhase)
      tailEnd.rotation.x = 0.22 * sin(swimPhase - 0.82)
      fluke.rotation.x = 0.34 * sin(swimPhase - 1.6)
      // Subtle gentle lateral sway
      tailMid.rotation.y = 0.04 * sin(t * 0.55)
      tailEnd.rotation.y = 0.05 * sin(t * 0.55 - 0.6)

      // Slow graceful rowing & gliding motion on both humpback pectoral flippers
      for (const f of whaleFlippers) {
        const stroke = sin(swimPhase * 0.5 + 0.4)
        f.piv.rotation.z = f.side * (-0.1 + 0.18 * stroke)
        f.piv.rotation.y = f.side * (-0.12 + 0.08 * cos(swimPhase * 0.5))
        f.piv.rotation.x = 0.08 * cos(swimPhase * 0.5)
      }

      // Periodic sunlit cloud-mist blowhole spout every 9 seconds
      const spoutCycle = (t % 9.0) / 3.4 // active for first 3.4s of every 9s cycle
      for (let i = 0; i < spoutCount; i++) {
        const u = spoutCycle - i * 0.055
        if (u > 0 && u < 1) {
          const side = i % 2 ? 1 : -1
          const spread = u * u * 3.8
          const rise = u * 11.5 - u * u * 3.2
          spoutDummy.position.set(
            side * (0.35 + spread * (0.45 + (i % 3) * 0.25)),
            3.8 + rise,
            -9.2 + u * 5.2 + sin(i * 1.7) * 0.4,
          )
          const sc = (0.35 + 1.65 * sin(u * PI)) * (0.8 + (i % 3) * 0.18)
          spoutDummy.scale.setScalar(sc)
          spoutDummy.rotation.set(u * 2, i, u)
        } else {
          spoutDummy.position.set(0, -100, 0)
          spoutDummy.scale.setScalar(0.0001)
        }
        spoutDummy.updateMatrix()
        spoutMesh.setMatrixAt(i, spoutDummy.matrix)
      }
      spoutMesh.instanceMatrix.needsUpdate = true

      // Pulsing, gently tilting sky jellyfish swarm
      for (const j of jellies) {
        const pulse = sin(t * 1.85 + j.ph)
        j.g.position.set(
          j.base[0] + 6.5 * sin(t * 0.22 + j.ph),
          j.base[1] + 4.5 * sin(t * 0.45 + j.ph) + 0.9 * pulse,
          j.base[2] + 6.5 * cos(t * 0.19 + j.ph),
        )
        j.g.rotation.set(0.14 * sin(t * 0.6 + j.ph), t * 0.18 + j.ph, 0.14 * cos(t * 0.55 + j.ph))
        j.g.scale.set(j.sc * (1 - 0.13 * pulse), j.sc * (1 + 0.17 * pulse), j.sc * (1 - 0.13 * pulse))
      }
      jellyPos.copy(jellies[1].g.position)
    },
  }
}

function ironColor() {
  return 0x26333a
}
