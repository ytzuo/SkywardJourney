import * as T from 'three'
import { group, mesh, box, oval, tube, rod, taperRod, ring, lathe, extrude, bake, tau } from './shapes'
import { finish } from './surfaces'

const { sin, cos, PI } = Math

// ============================================================================
// High-Altitude Sky Realm (y = 225..275m):
// 1. Sky Windmill Isle (-245, 242, 235) with spinning cloud mill & sky waterfall
// 2. Ancient Cloud Stone Ring Sanctuary (255, 250, -245) with fly-through sky portal
// 3. Roaming Sky Whale & Luminous Sky Jellyfish Swarm
// ============================================================================
export function createSkyRealm(scene: T.Scene, arch: T.MeshStandardMaterial) {
  const root = group(scene)
  const staticArch = group(root)

  const rock = 0x7f8893,
    rockDark = 0x5c6774,
    grass = 0x7cb856,
    grassRim = 0x99cc62,
    wood = 0x6b3c22,
    plaster = 0xffe3b2,
    tile = 0xb9371e,
    ivory = 0xfff3d1,
    brass = 0xe5a84a,
    jade = 0x1e6b6b,
    crystal = 0x78e6f5

  // --------------------------------------------------------------------------
  // 1. Sky Windmill Floating Island (-245, 242, 235)
  // --------------------------------------------------------------------------
  const isleA = group(staticArch, -245, 242, 235)
  // Tapered craggy underside rock cone + lush terraced grassy crown
  const isleProfile: [number, number][] = [
    [0.01, -34],
    [7.5, -24],
    [16.5, -14],
    [26.5, -5.5],
    [32.5, -1.2],
    [31.0, 1.4],
    [25.5, 2.8],
    [0.01, 3.6],
  ]
  lathe(isleA, rock, isleProfile, 0, 0, 0, 11)
  lathe(
    isleA,
    grass,
    [
      [32.6, -0.4],
      [31.4, 1.6],
      [25.6, 3.0],
      [0.01, 3.85],
    ],
    0,
    0,
    0,
    11,
  )
  // Hanging root stalactites & floating rock shards beneath
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + 0.4
    const r = 11 + (i % 3) * 5.5
    tube(isleA, rockDark, cos(a) * r, -16 - (i % 2) * 7, sin(a) * r, 3.4, 0.2, 16 + (i % 3) * 5, 6)
  }
  // Satellite floating rock islet linked by a small sky rope bridge
  const sat = group(isleA, 42, -5, -16)
  lathe(
    sat,
    rockDark,
    [
      [0.01, -15],
      [6.2, -7],
      [11.5, -1],
      [10.2, 1.2],
      [0.01, 1.8],
    ],
    0,
    0,
    0,
    8,
  )
  tube(sat, grassRim, 0, 1.2, 0, 10.6, 11.4, 1.4, 8)
  finish(box(sat, 0xffc85a, 0, 4.2, 0, 1.4, 2.2, 1.4), 'lit')
  tube(sat, wood, 0, 2.6, 0, 0.45, 0.65, 2.4, 6)
  // Hanging footbridge planks between main isle & satellite
  for (let i = 0; i <= 7; i++) {
    const u = i / 7
    const bx = 27 + u * 11,
      by = 1.6 - u * 4.5 - 2.2 * sin(u * PI),
      bz = -10 - u * 5
    box(isleA, wood, bx, by, bz, 1.4, 0.35, 3.6).rotation.y = 0.42
  }
  // Charming cloud-top windmill cottage
  const mill = group(isleA, -4, 3.2, -2)
  mill.rotation.y = 0.55
  finish(tube(mill, rock, 0, 2.5, 0, 5.8, 6.5, 5.5, 12), 'stone')
  finish(tube(mill, plaster, 0, 10.5, 0, 4.2, 5.7, 11.5, 12), 'plaster')
  finish(tube(mill, tile, 0, 18.8, 0, 0.28, 5.4, 5.8, 12), 'tile')
  oval(mill, brass, 0, 22.1, 0, 0.48, 0.48, 0.48, 8)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    const f = group(mill)
    f.rotation.y = a
    finish(box(f, 0x25485c, 0, 11.5, 4.95, 1.35, 2.1, 0.25), 'lit')
  }
  // Miniature golden sky trees & perimeter lantern posts on the floating island
  for (const [tx, tz, sc] of [
    [-16, 10, 1.15],
    [14, 14, 0.95],
    [-12, -16, 1.05],
    [10, -14, 0.85],
  ]) {
    taperRod(isleA, wood, 0.65 * sc, 0.32 * sc, [tx, 2.6, tz], [tx + 0.4, 2.6 + 5.8 * sc, tz], 5)
    oval(isleA, 0xf2b249, tx + 0.4, 2.6 + 7.2 * sc, tz, 3.6 * sc, 3.0 * sc, 3.4 * sc, 7)
    oval(isleA, 0xffd675, tx + 1.4, 2.6 + 8.6 * sc, tz + 0.8, 2.4 * sc, 2.1 * sc, 2.3 * sc, 6)
  }

  // Spinning cloud-windmill blades (animated sibling on root)
  const skyBladesPivot = group(root, -245 - 4, 242 + 17.5, 235 - 2)
  skyBladesPivot.rotation.y = 0.55
  const skyBlades = group(skyBladesPivot, 0, 0, 5.4)
  for (let j = 0; j < 4; j++) {
    const arm = group(skyBlades)
    arm.rotation.z = (tau * j) / 4
    taperRod(arm, wood, 0.3, 0.18, [0, 0.5, 0], [0, 13.5, 0], 6)
    box(arm, ivory, 1.35, 8.2, 0.1, 2.35, 9.8, 0.16).rotation.y = 0.14
  }
  oval(skyBlades, brass, 0, 0, 0.4, 1.05, 1.05, 1.05, 9)
  bake(skyBlades)

  // Cascading Sky Waterfall pouring off the south-east rim of Sky Windmill Isle into mist!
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
        float yDown = vUv.y + clock * 0.52;
        float ribbons = 0.5 + 0.5 * sin(vUv.x * 24.0 + sin(yDown * 4.5) * 0.5);
        float fine = 0.5 + 0.5 * sin(vUv.x * 48.0 - yDown * 5.5 + 1.2);
        float drift = 0.5 + 0.5 * sin(yDown * 15.0 + vUv.x * 9.0);
        float streak = smoothstep(0.28, 0.92, ribbons * 0.58 + fine * 0.26 + drift * 0.16);
        float edge = pow(sin(vUv.x * 3.14159), 0.75);
        float bottomFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        vec3 col = mix(vec3(0.68, 0.91, 0.99), vec3(1.0, 0.99, 0.96), streak * 0.78);
        gl_FragColor = vec4(col, edge * bottomFade * (0.44 + 0.38 * streak));
      }
    `,
  })
  const skyFall = new T.Mesh(new T.PlaneGeometry(7.5, 54, 4, 12), fallMat)
  skyFall.position.set(-245 + 16, 242 - 26, 235 + 24)
  skyFall.rotation.y = 0.58
  root.add(skyFall)

  // --------------------------------------------------------------------------
  // 2. Ancient Cloud Stone Ring Sanctuary (255, 250, -245) — Fly-Through Portal!
  // --------------------------------------------------------------------------
  const isleB = group(staticArch, 255, 250, -245)
  lathe(
    isleB,
    rock,
    [
      [0.01, -38],
      [9.5, -26],
      [21.0, -14],
      [34.0, -4.5],
      [38.5, -0.5],
      [36.5, 1.6],
      [0.01, 2.2],
    ],
    0,
    0,
    0,
    12,
  )
  finish(tube(isleB, 0xcab89d, 0, 2.1, 0, 34.5, 35.8, 1.2, 12), 'stone')
  finish(tube(isleB, 0xdccfba, 0, 3.0, 0, 22.0, 24.5, 1.0, 12), 'stone')

  // 8 Ancient Carved Stone Monoliths + Lintels forming a sky-henge circle
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8
    const px = sin(a) * 28.5,
      pz = cos(a) * 28.5
    const pillarH = 12 + (k % 2) * 3.5
    finish(box(isleB, 0xd3c4ab, px, 2.5 + pillarH * 0.5, pz, 3.2, pillarH, 3.2), 'stone').rotation.y = a
    finish(box(isleB, 0xfff0c8, px, 2.8 + pillarH, pz, 3.8, 0.9, 3.8), 'stone').rotation.y = a
    if (k % 2 === 0) {
      finish(box(isleB, 0xffd066, px, 4.0 + pillarH, pz, 1.15, 1.5, 1.15), 'lit')
    }
  }

  // Giant Fly-Through Ancient Carved Stone Ring Portal hovering at y = +22 above the sanctuary!
  const portal = group(isleB, 0, 25, 0)
  portal.rotation.y = -0.78 // faces valley center so flying NE -> SW glides straight through!
  ring(portal, 0xc9b89c, 0, 0, 0, 19.5, 2.15, 8, 24)
  ring(portal, brass, 0, 0, 0, 17.2, 0.45, 6, 24)
  for (let k = 0; k < 12; k++) {
    const a = (k * tau) / 12
    const rune = box(portal, jade, cos(a) * 19.5, sin(a) * 19.5, 0, 2.4, 2.4, 4.6)
    rune.rotation.z = a
  }
  const bakedArch = bake(staticArch, arch)
  bakedArch.castShadow = bakedArch.receiveShadow = true

  // Levitating rotating azure crystal obelisk + brass astrolabe rings inside the stone sanctuary
  const shrineCore = group(root, 255, 250 + 25, -245)
  const obelisk = new T.Mesh(
    new T.OctahedronGeometry(3.8, 0),
    new T.MeshBasicMaterial({ color: crystal, transparent: true, opacity: 0.92 }),
  )
  obelisk.scale.set(0.75, 1.85, 0.75)
  const obeliskHalo = new T.Mesh(
    new T.SphereGeometry(6.8, 12, 10),
    new T.MeshBasicMaterial({
      color: 0x5cd8f5,
      transparent: true,
      opacity: 0.22,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const astroA = new T.Group()
  ring(astroA, brass, 0, 0, 0, 8.2, 0.28, 6, 20)
  bake(astroA)
  const astroB = new T.Group()
  ring(astroB, brass, 0, 0, 0, 10.6, 0.24, 6, 22)
  bake(astroB)
  shrineCore.add(obelisk, obeliskHalo, astroA, astroB)

  // --------------------------------------------------------------------------
  // 3. Roaming Sky Whale (云鲸, cruising smoothly at y ≈ 258m)
  // Local forward: -Z
  // --------------------------------------------------------------------------
  const whale = group(root)
  const wBody = group(whale)
  const wBlue = 0x4b80a6,
    wDeep = 0x325b7d,
    wBelly = 0xfff3d8,
    wGlow = 0x9ceeff
  // Streamlined baleen whale torso & domed head
  oval(wBody, wBlue, 0, 0.8, -2.5, 4.6, 4.1, 13.5, 14)
  oval(wBody, wDeep, 0, 2.1, -4.2, 3.6, 2.8, 10.2, 12)
  oval(wBody, wBelly, 0, -1.5, -3.0, 4.2, 2.3, 12.2, 12)
  // Tapered tail peduncle
  taperRod(wBody, wBlue, 3.2, 1.35, [0, 0.2, 7.5], [0, 0.4, 15.8], 10)
  // Broad swept pectoral flippers
  for (const s of [-1, 1]) {
    const flip = new T.Shape()
    flip.moveTo(0, -1.6)
    flip.quadraticCurveTo(s * 5.2, -0.4, s * 10.2, 4.2)
    flip.quadraticCurveTo(s * 6.8, 5.4, 0, 2.4)
    flip.closePath()
    const fm = extrude(wBody, wDeep, flip, 0.52, 0.14, s * 3.8, -0.9, -2.2)
    fm.rotation.x = PI / 2
    fm.rotation.y = -s * 0.18
    // Luminous star-spots along flanks + gentle eyes
    oval(wBody, 0x1a2634, s * 3.9, 0.1, -9.8, 0.36, 0.36, 0.36, 6)
    for (let k = 0; k < 4; k++) {
      oval(wBody, wGlow, s * (3.6 - k * 0.45), 2.5 - k * 0.15, -6.5 + k * 4.2, 0.55, 0.28, 0.95, 6)
    }
  }
  bake(wBody)
  // Articulated up-and-down swimming tail fluke
  const fluke = group(whale, 0, 0.4, 15.6)
  for (const s of [-1, 1]) {
    const fl = new T.Shape()
    fl.moveTo(0, 0)
    fl.quadraticCurveTo(s * 4.5, 1.2, s * 7.8, 4.8)
    fl.quadraticCurveTo(s * 3.2, 4.5, 0, 2.4)
    fl.closePath()
    const fm = extrude(fluke, wDeep, fl, 0.36, 0.1, 0, 0, 0)
    fm.rotation.x = PI / 2
  }
  bake(fluke)

  // --------------------------------------------------------------------------
  // 4. Luminous Sky Jellyfish Swarm (8 translucent drifting sky jellies)
  // --------------------------------------------------------------------------
  const jellySpec = [
    [-212, 255, 205, 1.15, 0],
    [-272, 260, 265, 0.95, 1.3],
    [-225, 248, 272, 0.85, 2.6],
    [222, 262, -215, 1.2, 0.7],
    [286, 258, -268, 1.0, 2.1],
    [245, 270, -285, 0.9, 3.8],
    [15, 256, -12, 1.1, 1.9],
    [-42, 264, 48, 0.92, 4.5],
  ]
  const jellyBellGeo = new T.SphereGeometry(2.6, 12, 8, 0, tau, 0, PI * 0.62)
  const jellies = jellySpec.map(([jx, jy, jz, sc, ph], i) => {
    const jg = group(root, jx, jy, jz)
    jg.scale.setScalar(sc)
    const bellMat = new T.MeshBasicMaterial({
      color: i % 2 ? 0xc298ff : 0x7de8f5,
      transparent: true,
      opacity: 0.68,
      side: T.DoubleSide,
      depthWrite: false,
    })
    const bell = new T.Mesh(jellyBellGeo, bellMat)
    const core = new T.Mesh(
      new T.SphereGeometry(1.15, 8, 6),
      new T.MeshBasicMaterial({
        color: 0xfff0b8,
        transparent: true,
        opacity: 0.85,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    core.position.y = 0.5
    jg.add(bell, core)
    const tentMat = new T.MeshBasicMaterial({
      color: i % 2 ? 0xe5c4ff : 0xb2f5ff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
    for (let k = 0; k < 4; k++) {
      const a = (k * tau) / 4 + 0.4
      const tent = new T.Mesh(new T.CylinderGeometry(0.12, 0.03, 6.2, 5), tentMat)
      tent.position.set(cos(a) * 1.15, -2.6, sin(a) * 1.15)
      jg.add(tent)
    }
    return { g: jg, base: [jx, jy, jz], sc, ph, bellMat }
  })

  const whalePos = new T.Vector3(155, 258, 202)
  const jellyPos = new T.Vector3(195, 256, 175)

  return {
    windmillCenter: new T.Vector3(-245, 256, 235),
    portalCenter: new T.Vector3(255, 275, -245),
    whalePos,
    jellyPos,
    animate(t: number, dark: number) {
      skyBlades.rotation.z = t * 0.55
      fallUniforms.clock.value = t
      obelisk.rotation.y = t * 0.65
      shrineCore.position.y = 275 + 1.8 * sin(t * 1.15)
      astroA.rotation.set(t * 0.42, t * 0.35, 0)
      astroB.rotation.set(-t * 0.28, t * 0.5, 0.4)

      // Serene high-altitude cloud whale cruise
      const a = t * 0.052 + 0.6
      const wx = 275 * sin(a),
        wz = 245 * cos(a)
      const dx = 275 * cos(a),
        dz = -245 * sin(a)
      whale.position.set(wx, 258 + 7.5 * sin(t * 0.34), wz)
      whalePos.copy(whale.position)
      whale.rotation.set(0.08 * cos(t * 0.34), Math.atan2(-dx, -dz), 0.1 * sin(t * 0.45), 'YXZ')
      fluke.rotation.x = 0.34 * sin(t * 1.55)

      // Pulsing sky jellyfish drifting gently
      for (const j of jellies) {
        const pulse = sin(t * 1.9 + j.ph)
        j.g.position.set(
          j.base[0] + 6.5 * sin(t * 0.22 + j.ph),
          j.base[1] + 4.5 * sin(t * 0.45 + j.ph) + 0.8 * pulse,
          j.base[2] + 6.5 * cos(t * 0.19 + j.ph),
        )
        j.g.scale.set(j.sc * (1 - 0.12 * pulse), j.sc * (1 + 0.16 * pulse), j.sc * (1 - 0.12 * pulse))
        j.bellMat.opacity = 0.56 + 0.28 * dark
      }
      jellyPos.copy(jellies[1].g.position)
    },
  }
}
