import * as T from 'three'
import { group, oval, box, rod, taperRod, tube, mesh, bake, tau } from './shapes'

export type AircraftId = 'biplane' | 'monoplane'

export type AircraftCraft = {
  id: AircraftId
  plane: T.Group
  paint: (palette?: [number, number]) => void
  setCockpitView: (inCockpit: boolean) => void
  horizonUniforms: { uRoll: { value: number }; uPitch: { value: number } }
  cockpitEye: [number, number, number]
  cockpitLookY: number
  wingCamOffset: [number, number, number]
  smokeTips: [[number, number, number], [number, number, number]]
  animate: (
    t: number,
    propeller?: number,
    roll?: number,
    pitch?: number,
    speed?: number,
    yaw?: number,
    visualRoll?: number,
  ) => void
}

function buildCockpitInstruments(plane: T.Group, panelY: number, panelFaceZ: number) {
  const dialTickGeo = new T.CircleGeometry(0.062, 32)
  const makeDialOverlay = (compass: boolean) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy / 0.062; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vP;
        void main() {
          float r = length(vP);
          if (r > 1.0 || r < 0.72) discard;
          float ang = atan(vP.x, vP.y);
          float seg = abs(fract(ang / 0.523598775 + 0.5) - 0.5) * 0.523598775;
          float major = step(0.8, r) * step(seg, 0.045);
          float north = ${compass ? 'step(0.75, r) * step(abs(ang), 0.11)' : '0.0'};
          if (major < 0.5 && north < 0.5) discard;
          vec3 col = north > 0.5 ? vec3(0.76, 0.2, 0.14) : vec3(0.24, 0.22, 0.19);
          gl_FragColor = vec4(col, 0.85);
        }
      `,
    })
  const speedTicks = new T.Mesh(dialTickGeo, makeDialOverlay(false))
  speedTicks.position.set(-0.195, panelY, panelFaceZ)
  const compassTicks = new T.Mesh(dialTickGeo, makeDialOverlay(true))
  compassTicks.position.set(0, panelY, panelFaceZ)

  const needleGeo = new T.BoxGeometry(0.011, 0.048, 0.006)
  needleGeo.translate(0, 0.018, 0)
  const needleMat = new T.MeshBasicMaterial({ color: 0xb92c1e })
  const speedNeedle = new T.Mesh(needleGeo, needleMat)
  speedNeedle.position.set(-0.195, panelY, panelFaceZ + 0.0035)
  const compassNeedle = new T.Mesh(needleGeo, needleMat)
  compassNeedle.position.set(0, panelY, panelFaceZ + 0.0035)

  // Right gauge: Real aircraft Attitude Indicator (Artificial Horizon) showing live bank (roll) & pitch ladder
  const horizonUniforms = {
    uRoll: { value: 0 },
    uPitch: { value: 0 },
  }
  const horizonDisc = new T.Mesh(
    new T.CircleGeometry(0.063, 36),
    new T.ShaderMaterial({
      uniforms: horizonUniforms,
      vertexShader: `
        varying vec2 vP;
        void main() {
          vP = position.xy / 0.063;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uRoll;
        uniform float uPitch;
        varying vec2 vP;
        void main() {
          float r = length(vP);
          if (r > 1.0) discard;

          // Rotate horizon card opposite aircraft bank; shift vertically by pitch angle
          float c = cos(uRoll), s = sin(uRoll);
          vec2 hp = vec2(vP.x * c - vP.y * s, vP.x * s + vP.y * c);
          float hY = hp.y + uPitch * 1.25;

          // Sky blue above horizon, warm aviation earth brown below
          vec3 sky = mix(vec3(0.32, 0.67, 0.88), vec3(0.14, 0.43, 0.68), clamp(hY * 0.9, 0.0, 1.0));
          vec3 earth = mix(vec3(0.64, 0.39, 0.20), vec3(0.42, 0.23, 0.11), clamp(-hY * 0.9, 0.0, 1.0));
          vec3 col = hY >= 0.0 ? sky : earth;

          // Crisp white horizon line
          float horizLine = 1.0 - smoothstep(0.022, 0.04, abs(hY));
          col = mix(col, vec3(0.98, 0.97, 0.92), horizLine);

          // Pitch ladder bars at ±10°, ±20° (in radians * 1.25 ≈ ±0.22, ±0.44)
          float ax = abs(hp.x);
          float bar10 = (1.0 - smoothstep(0.015, 0.028, abs(abs(hY) - 0.22))) * step(ax, 0.22);
          float bar20 = (1.0 - smoothstep(0.015, 0.028, abs(abs(hY) - 0.44))) * step(ax, 0.36);
          float bar5  = (1.0 - smoothstep(0.012, 0.024, abs(abs(hY) - 0.11))) * step(ax, 0.11);
          float ladder = clamp(bar10 + bar20 + bar5, 0.0, 1.0) * smoothstep(0.86, 0.72, r);
          col = mix(col, vec3(0.96, 0.96, 0.92), ladder * 0.9);

          // Upper bank-angle reference ticks around bezel rim (0°, ±15°, ±30°, ±45°)
          if (vP.y > 0.25 && r > 0.82 && r < 0.96) {
            float ang = atan(vP.x, vP.y);
            float d0 = abs(ang);
            float d15 = abs(abs(ang) - 0.2618);
            float d30 = abs(abs(ang) - 0.5236);
            float d45 = abs(abs(ang) - 0.7854);
            float tick = step(d0, 0.045) + step(d15, 0.026) + step(d30, 0.032) + step(d45, 0.026);
            if (tick > 0.5) col = mix(col, vec3(1.0, 0.95, 0.8), 0.9);
          }

          // Roll pointer triangle at top of rotating horizon card
          float ptrY = hp.y - 0.76;
          if (ptrY > 0.0 && ptrY < 0.14 && abs(hp.x) < (0.14 - ptrY) * 0.7) {
            col = vec3(1.0, 0.72, 0.2);
          }

          // Fixed miniature orange-gold aircraft wings & center dot (unrotated!)
          float dotC = 1.0 - smoothstep(0.048, 0.068, length(vP));
          float wingBar = step(abs(vP.y), 0.036) * step(0.14, abs(vP.x)) * step(abs(vP.x), 0.52);
          float wingTip = step(abs(abs(vP.x) - 0.155), 0.032) * step(-0.11, vP.y) * step(vP.y, 0.02);
          float craftRef = clamp(dotC + wingBar + wingTip, 0.0, 1.0);
          float craftOutline = clamp(
            (1.0 - smoothstep(0.068, 0.088, length(vP))) +
            step(abs(vP.y), 0.056) * step(0.12, abs(vP.x)) * step(abs(vP.x), 0.545) +
            step(abs(abs(vP.x) - 0.155), 0.05) * step(-0.13, vP.y) * step(vP.y, 0.04),
            0.0, 1.0
          );
          col = mix(col, vec3(0.14, 0.12, 0.10), craftOutline * 0.85);
          col = mix(col, vec3(1.0, 0.68, 0.14), craftRef);

          // Subtle recessed glass inner shadow ring
          float rimShade = smoothstep(0.84, 1.0, r);
          col *= 1.0 - rimShade * 0.32;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  )
  horizonDisc.position.set(0.195, panelY, panelFaceZ)
  plane.add(speedTicks, compassTicks, speedNeedle, compassNeedle, horizonDisc)
  return { speedNeedle, compassNeedle, horizonUniforms }
}

function buildPilot(plane: T.Group, yOff: number, zOff: number, scarfColor: number, withScarf: boolean) {
  const wood = 0x6d3524,
    brass = 0xe6a14a
  const pilot = group(plane, 0, yOff, zOff)
  oval(pilot, 0x4b3025, 0, 0.92, 0.74, 0.36, 0.4, 0.35)
  oval(pilot, wood, 0, 1.26, 0.68, 0.324, 0.32, 0.32, 18)
  oval(pilot, 0x302421, 0, 1.286, 0.68, 0.337, 0.11, 0.339)
  for (const s of [-1, 1]) {
    oval(pilot, brass, s * 0.146, 1.286, 0.41, 0.155, 0.136, 0.084)
    oval(pilot, 0x345061, s * 0.146, 1.29, 0.365, 0.125, 0.104, 0.07)
    oval(pilot, 0x372920, s * 0.3, 1.22, 0.7, 0.07, 0.164, 0.145)
  }
  oval(pilot, scarfColor, 0, 1.015, 0.714, 0.382, 0.11, 0.38)
  bake(pilot)
  const scarf = withScarf
    ? Array.from({ length: 11 }, () => box(pilot, scarfColor, 0, 0, 0, 0.18, 0.054, 0.18))
    : []
  return { pilot, scarf }
}

export function biplane(): AircraftCraft {
  const plane = group(),
    body = group(plane)
  const ruby = 0xc32621,
    red = 0xe73824,
    ivory = 0xffedc4,
    iron = 0x26333a,
    tire = 0x222327,
    brass = 0xe6a14a,
    wood = 0x6d3524,
    leather = 0x4a291b

  // Tapered monocoque fuselage, nose towards -Z.
  function barrel(z: number, end: number, r: number, r2: number, c: number) {
    tube(body, c, 0, 0, (z + end) / 2, r2, r, end - z, 24).rotation.x = Math.PI / 2
  }
  barrel(-2.48, -1.95, 0.74, 0.79, iron)
  barrel(-2.51, -2.42, 0.76, 0.76, brass)
  barrel(-1.96, -1.85, 0.81, 0.81, brass)
  barrel(-1.85, -0.18, 0.8, 0.72, red)
  barrel(-0.18, 1.84, 0.72, 0.46, ruby)
  barrel(1.84, 2.14, 0.46, 0.42, ivory)
  barrel(2.14, 2.36, 0.42, 0.39, red)
  barrel(2.36, 2.5, 0.39, 0.37, ivory)
  barrel(2.5, 4.46, 0.37, 0.16, ruby)
  oval(body, ruby, 0, 0, 4.43, 0.16, 0.16, 0.18)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    tube(body, iron, Math.cos(a) * 0.49, Math.sin(a) * 0.49, -2.51, 0.112, 0.115, 0.36, 8).rotation.z =
      a - Math.PI / 2
    oval(body, brass, Math.cos(a) * 0.79, Math.sin(a) * 0.79, -2.2, 0.046, 0.046, 0.046, 6)
  }
  oval(body, brass, 0, 0, -2.77, 0.32, 0.32, 0.34, 20)

  // Raised & forward-staggered upper wing with classic semi-circular cockpit trailing-edge cutout
  const topY = 1.86
  const topZ = -1.06
  for (const top of [false, true]) {
    const y = top ? topY : -0.57,
      z = top ? topZ : -0.48,
      w = top ? 5.65 : 5.27
    const wing = group(body, 0, y, z)
    const path = new T.Shape()
    if (top) {
      path.moveTo(-w + 0.65, -0.86)
      path.lineTo(-1.18, -0.86)
      path.bezierCurveTo(-0.72, -0.86, -0.62, -0.28, 0, -0.28)
      path.bezierCurveTo(0.62, -0.28, 0.72, -0.86, 1.18, -0.86)
      path.lineTo(w - 0.65, -0.86)
      path.bezierCurveTo(w + 0.24, -0.86, w + 0.24, 0.86, w - 0.65, 0.86)
      path.lineTo(-w + 0.65, 0.86)
      path.bezierCurveTo(-w - 0.24, 0.86, -w - 0.24, -0.86, -w + 0.65, -0.86)
    } else {
      path.moveTo(-w + 0.65, -0.86)
      path.lineTo(w - 0.65, -0.86)
      path.bezierCurveTo(w + 0.24, -0.86, w + 0.24, 0.86, w - 0.65, 0.86)
      path.lineTo(-w + 0.65, 0.86)
      path.bezierCurveTo(-w - 0.24, 0.86, -w - 0.24, -0.86, -w + 0.65, -0.86)
    }
    const foil = mesh(
      wing,
      new T.ExtrudeGeometry(path, {
        depth: 0.065,
        bevelSize: 0.064,
        bevelThickness: 0.054,
        bevelSegments: 3,
      }),
      top ? red : ruby,
    )
    foil.rotation.x = -Math.PI / 2
    foil.position.y = -0.032
    for (const side of [-1, 1]) {
      box(wing, 0x9c281e, side * 3.52, 0.089, 0.61, 2.95, 0.006, 0.021)
      for (let i = top ? 3 : 1; i <= 9; i++) box(wing, 0xf04b32, side * i * 0.53, 0.088, 0, 0.017, 0.004, 1.58)
      if (top) {
        for (const [i, c] of [ivory, 0x184457, red].entries()) {
          const r = [0.58, 0.41, 0.22][i]
          tube(wing, c, side * 4.28, 0.097 + 0.012 * i, 0, r, r, 0.012, 32)
        }
        box(wing, ivory, side * 3.16, 0.097, 0, 0.28, 0.01, 1.75)
        box(wing, ivory, side * 2.89, 0.097, 0, 0.09, 0.01, 1.75)
      }
    }
  }

  // Interplane & outward-splayed cabane struts
  for (const s of [-1, 1]) {
    for (const dz of [-0.58, 0.58]) {
      rod(body, iron, 0.052, [s * 3.85, -0.52, -0.48 + dz], [s * 4.02, topY - 0.04, topZ + dz])
      rod(body, iron, 0.038, [s * 0.56, 0.34, -0.82 + dz * 0.85], [s * 1.24, topY - 0.04, topZ + dz * 0.85])
      rod(body, iron, 0.013, [s * 0.78, -0.47, -0.48 + dz], [s * 4, topY - 0.07, topZ + dz])
      rod(body, iron, 0.013, [s * 3.85, -0.47, -0.48 + dz], [s * 1.24, topY - 0.07, topZ + dz])
      rod(body, iron, 0.062, [s * 0.47, -0.56, -0.85 + dz * 1.45], [s * 1.04, -1.46, -1.25])
    }
    rod(body, iron, 0.018, [s * 3.85, -0.52, -1.06], [s * 4.02, topY - 0.04, topZ + 0.58])
    const wheel = group(body, s * 1.06, -1.48, -1.25)
    wheel.rotation.z = Math.PI / 2
    tube(wheel, tire, 0, 0, 0, 0.405, 0.405, 0.235, 24)
    tube(wheel, brass, 0, 0, 0, 0.245, 0.245, 0.255, 20)
    tube(wheel, ruby, 0, 0, 0, 0.19, 0.19, 0.28, 20)
    tube(wheel, iron, 0, 0, 0, 0.083, 0.083, 0.3)
  }
  rod(body, iron, 0.066, [-1, -1.48, -1.25], [1, -1.48, -1.25])
  rod(body, iron, 0.04, [0, -0.12, 3.9], [0, -0.47, 4.2])
  oval(body, tire, 0, -0.45, 4.18, 0.09, 0.16, 0.16)
  oval(body, red, 0, 0.06, 3.8, 2.04, 0.085, 0.82, 24)
  oval(body, red, 0, 0.52, 3.97, 0.106, 0.97, 0.7, 24).rotation.x = 0.24
  for (const s of [-1, 1]) {
    oval(body, ivory, s * 0.097, 0.85, 4.03, 0.016, 0.315, 0.32, 24)
    oval(body, 0x19445b, s * 0.113, 0.85, 4.03, 0.014, 0.218, 0.22, 24)
    oval(body, ruby, s * 0.126, 0.85, 4.03, 0.014, 0.115, 0.116, 20)
  }

  // Open cockpit leather rim, raised mahogany instrument panel & sleek low aero windscreen posts
  oval(body, leather, 0, 0.62, 0.58, 0.54, 0.16, 0.72)
  oval(body, iron, 0, 0.68, 0.58, 0.47, 0.145, 0.62)
  box(body, wood, 0, 0.85, -0.08, 0.66, 0.22, 0.14)
  oval(body, leather, 0, 0.965, -0.08, 0.35, 0.045, 0.11, 14)
  for (const dx of [-0.195, 0, 0.195]) {
    tube(body, brass, dx, 0.865, -0.002, 0.078, 0.078, 0.024, 16).rotation.x = Math.PI / 2
    if (dx < 0.1) {
      tube(body, ivory, dx, 0.865, 0.007, 0.062, 0.062, 0.014, 16).rotation.x = Math.PI / 2
      tube(body, iron, dx, 0.865, 0.016, 0.012, 0.012, 0.01, 8).rotation.x = Math.PI / 2
    }
  }
  for (const s of [-1, 1]) {
    rod(body, brass, 0.014, [s * 0.31, 0.95, -0.08], [s * 0.27, 1.07, 0.01])
  }
  rod(body, brass, 0.011, [-0.27, 1.07, 0.01], [0.27, 1.07, 0.01])

  const colors = bake(body).geometry.getAttribute('color')
  const panels = [ruby, red].map((hex) => {
    const c = new T.Color(hex)
    const indices: number[] = []
    for (let i = 0; i < colors.count; i++)
      if (
        Math.abs(colors.getX(i) - c.r) + Math.abs(colors.getY(i) - c.g) + Math.abs(colors.getZ(i) - c.b) <
        1e-5
      )
        indices.push(i)
    return indices
  })

  const glassPane = new T.Mesh(
    new T.PlaneGeometry(0.56, 0.16),
    new T.MeshBasicMaterial({
      color: 0xb6e4ea,
      transparent: true,
      opacity: 0.2,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  glassPane.position.set(0, 1.01, -0.035)
  glassPane.rotation.x = -0.62
  plane.add(glassPane)

  const { speedNeedle, compassNeedle, horizonUniforms } = buildCockpitInstruments(plane, 0.865, 0.0155)
  const { pilot, scarf } = buildPilot(plane, 0, 0, 0xffb325, true)

  const prop = group(plane, 0, 0, -2.65)
  for (const s of [-1, 1]) {
    oval(prop, wood, 0, s * 0.99, 0, 0.139, 0.985, 0.065, 16)
    oval(prop, ivory, 0, s * 1.855, 0, 0.08, 0.121, 0.062, 12)
  }
  const blur: T.Mesh = mesh(plane, new T.CircleGeometry(1.95, 48), ivory, 0, 0, -2.64)
  blur.material = new T.MeshBasicMaterial({
    color: ivory,
    transparent: true,
    opacity: 0.105,
    side: T.DoubleSide,
    depthWrite: false,
  })

  const ailerons = [-1, 1].map((s) => {
    const piv = group(plane, s * 3.55, topY, topZ + 0.77)
    box(piv, ruby, 0, 0, 0.14, 2.35, 0.065, 0.3)
    bake(piv)
    return piv
  })
  const elevator = group(plane, 0, 0.06, 4.35)
  box(elevator, ruby, 0, 0, 0.16, 3.35, 0.075, 0.34)
  bake(elevator)
  const rudder = group(plane, 0, 0.56, 4.42)
  box(rudder, ruby, 0, 0.05, 0.18, 0.085, 1.25, 0.38)
  bake(rudder)
  const controlMeshes = [...ailerons, elevator, rudder].map((g) => g.children[0] as T.Mesh)

  return {
    id: 'biplane',
    plane,
    cockpitEye: [0, 1.14, 0.5],
    cockpitLookY: 0.34,
    wingCamOffset: [6.45, 2.28, 1.28],
    smokeTips: [
      [-5.55, 1.88, -0.28],
      [5.55, 1.88, -0.28],
    ],
    paint(palette = [ruby, red]) {
      panels.forEach((indices, j) => {
        const c = new T.Color(palette[j])
        for (const i of indices) colors.setXYZ(i, c.r, c.g, c.b)
      })
      colors.needsUpdate = true
      const c0 = new T.Color(palette[0])
      for (const m of controlMeshes) {
        const attr = m.geometry.getAttribute('color')
        for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c0.r, c0.g, c0.b)
        attr.needsUpdate = true
      }
    },
    setCockpitView(inCockpit: boolean) {
      pilot.visible = !inCockpit
    },
    horizonUniforms,
    animate(t: number, propeller = t * 37, roll = 0, pitch = 0, speed = 23, yaw = 0, visualRoll = roll) {
      prop.rotation.z = propeller
      ailerons[0].rotation.x = T.MathUtils.clamp(roll * 0.55, -0.45, 0.45)
      ailerons[1].rotation.x = -ailerons[0].rotation.x
      elevator.rotation.x = T.MathUtils.clamp(-pitch * 0.62, -0.42, 0.42)
      rudder.rotation.y = T.MathUtils.clamp(roll * 0.42, -0.38, 0.38)
      speedNeedle.rotation.z = 2.1 - T.MathUtils.clamp((speed - 10) / 33, 0, 1) * 4.2
      compassNeedle.rotation.z = yaw
      horizonUniforms.uRoll.value = visualRoll
      horizonUniforms.uPitch.value = pitch
      if (pilot.visible) {
        scarf.forEach((v, i) => {
          v.position.set(0.22 + 0.045 * i, 1.04 + 0.012 * i + 0.085 * Math.sin(i * 0.72 - t * 8), 1 + i * 0.15)
          v.rotation.x = -0.38 * Math.cos(i * 0.72 - t * 8)
          v.rotation.y = 0.28
        })
      }
    },
  }
}

// ============================================================================
// Chapter 2 Unlockable Aircraft: 「琥珀雨燕 · Amber Swift」
// 1930s Golden-Age Cantilever Low-Wing Fixed-Wing Piston Monoplane
// ============================================================================
export const MONOPLANE_DEFAULT_PALETTE: [number, number] = [0xd96b27, 0xe8ddc6]

export function monoplane(): AircraftCraft {
  const plane = group(),
    body = group(plane)

  // Paintable keys: primary = accent trim/cowl/spats/stripes, secondary = main fuselage & wing skin
  // (Match RouteDef convention: palette[0] = richer primary accent, palette[1] = bright main body/wing tint!)
  const accent = MONOPLANE_DEFAULT_PALETTE[0],
    skin = MONOPLANE_DEFAULT_PALETTE[1],
    cream = 0xfff4dc,
    iron = 0x25323a,
    steel = 0x7e8c96,
    tire = 0x222327,
    brass = 0xdc9a42,
    wood = 0x6b3522,
    leather = 0x4a291b,
    navy = 0x1a4256

  function barrel(z: number, end: number, r: number, r2: number, c: number) {
    tube(body, c, 0, 0, (z + end) / 2, r2, r, end - z, 28).rotation.x = Math.PI / 2
  }

  // 1. Sleek NACA radial piston engine cowling + 9-cylinder radial heads + twin exhaust stubs + under-chin intake
  barrel(-2.78, -2.62, 0.66, 0.76, accent) // flared NACA intake lip
  barrel(-2.62, -2.02, 0.76, 0.81, accent) // smooth engine cowling
  barrel(-2.02, -1.9, 0.825, 0.825, brass) // polished cowl brass ring
  barrel(-2.74, -2.42, 0.56, 0.54, iron) // recessed engine baffle interior
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    tube(body, steel, Math.cos(a) * 0.44, Math.sin(a) * 0.44, -2.66, 0.1, 0.115, 0.34, 8).rotation.z =
      a - Math.PI / 2
  }
  // Twin side 3-port swept piston exhaust stacks + streamlined chin oil cooler scoop
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      taperRod(body, iron, 0.055, 0.042, [s * 0.74, -0.18 + k * 0.08, -2.18 + k * 0.24], [s * 0.92, -0.22 + k * 0.08, -1.86 + k * 0.24], 6)
    }
  }
  oval(body, accent, 0, -0.78, -2.28, 0.22, 0.18, 0.58, 12)
  oval(body, iron, 0, -0.78, -2.78, 0.17, 0.13, 0.08, 10)

  // 2. Aerodynamic teardrop monocoque fuselage + dorsal spine fairing flowing into vertical fin
  barrel(-1.9, -0.25, 0.81, 0.75, skin)
  barrel(-0.25, 1.85, 0.75, 0.5, skin)
  barrel(1.85, 2.06, 0.5, 0.47, accent)
  barrel(2.06, 2.22, 0.47, 0.44, cream)
  barrel(2.22, 4.68, 0.44, 0.14, skin)
  oval(body, skin, 0, 0, 4.66, 0.14, 0.14, 0.18, 14)
  // Smooth dorsal turtledeck spine behind the bubble canopy tapering to the tail fin
  taperRod(body, skin, 0.38, 0.11, [0, 0.62, 1.38], [0, 0.26, 4.25], 12)
  // Sleek side lightning accent stripes along both flanks of the fuselage
  for (const s of [-1, 1]) {
    taperRod(body, accent, 0.11, 0.045, [s * 0.76, 0.05, -1.9], [s * 0.42, 0.02, 2.1], 8)
    taperRod(body, brass, 0.042, 0.018, [s * 0.78, 0.14, -1.9], [s * 0.44, 0.08, 2.1], 6)
  }

  // 3. Cantilever Elliptical Low Monoplane Wings (11.9m span, 4.5° graceful upward dihedral, zero struts!)
  const dihedral = 0.078
  for (const s of [-1, 1]) {
    const wg = group(body, s * 0.55, -0.34, -0.78)
    wg.rotation.z = s * dihedral
    const span = 5.35
    const wShape = new T.Shape()
    // Shape +X goes outboard (+X for right, -X for left via scale/mirror), Shape +Y -> -Z (leading edge)
    wShape.moveTo(0, -0.96)
    wShape.bezierCurveTo(span * 0.45, -0.94, span * 0.88, -0.72, span, -0.22)
    wShape.bezierCurveTo(span + 0.16, 0.08, span + 0.1, 0.42, span - 0.18, 0.56)
    wShape.bezierCurveTo(span * 0.76, 0.86, span * 0.36, 0.96, 0, 0.96)
    wShape.closePath()
    const foil = mesh(
      wg,
      new T.ExtrudeGeometry(wShape, {
        depth: 0.078,
        bevelSize: 0.068,
        bevelThickness: 0.058,
        bevelSegments: 3,
      }),
      skin,
    )
    foil.rotation.x = -Math.PI / 2
    foil.position.y = -0.04
    if (s < 0) foil.scale.x = -1

    // Smooth aerodynamic wing-root fillet fairing blending wing cleanly into fuselage
    oval(wg, accent, s * 0.18, 0.12, 0.05, 0.46, 0.22, 1.15, 10)
    // Wingtip accent flash + twin speed stripes + classic aviation roundel on upper wing surface
    box(wg, accent, s * 2.45, 0.105, 0.02, 0.34, 0.012, 1.72)
    box(wg, brass, s * 2.16, 0.105, 0.02, 0.1, 0.012, 1.72)
    for (const [i, c] of [cream, navy, accent].entries()) {
      const r = [0.54, 0.37, 0.19][i]
      tube(wg, c, s * 3.85, 0.105 + 0.01 * i, 0.04, r, r, 0.012, 28)
    }
    // Subtle metallic wing panel seams
    for (let p = 1; p <= 5; p++) {
      box(wg, steel, s * (p * 0.85), 0.102, 0.02, 0.014, 0.004, 1.62 - p * 0.14)
    }
  }

  // 4. Iconic 1930s Fixed Streamlined Wheel Pants (Spats) Landing Gear + Tailwheel
  for (const s of [-1, 1]) {
    taperRod(body, skin, 0.13, 0.095, [s * 1.48, -0.26, -1.22], [s * 1.62, -1.36, -1.28], 8)
    taperRod(body, steel, 0.055, 0.045, [s * 0.72, -0.44, -1.05], [s * 1.54, -1.16, -1.26], 6)
    // Sculpted teardrop wheel pant fairing (accent color + brass trim stripe) + protruding lower rubber tire
    const spat = group(body, s * 1.64, -1.42, -1.28)
    oval(spat, accent, 0, 0.08, 0.08, 0.24, 0.34, 0.94, 16)
    oval(spat, brass, 0, 0.08, 0.1, 0.25, 0.055, 0.86, 12)
    const wheel = group(spat, 0, -0.14, -0.06)
    wheel.rotation.z = Math.PI / 2
    tube(wheel, tire, 0, 0, 0, 0.34, 0.34, 0.21, 20)
    tube(wheel, iron, 0, 0, 0, 0.16, 0.16, 0.23, 14)
  }
  rod(body, iron, 0.042, [0, -0.1, 4.1], [0, -0.46, 4.38])
  oval(body, tire, 0, -0.45, 4.38, 0.085, 0.15, 0.15, 10)

  // 5. Sleek Elliptical Tailplane & Swept Vertical Stabilizer Fin
  oval(body, skin, 0, 0.08, 4.0, 2.25, 0.075, 0.78, 24)
  oval(body, accent, 0, 0.09, 3.74, 2.15, 0.055, 0.18, 16) // leading-edge accent strip
  const fin = oval(body, skin, 0, 0.64, 4.12, 0.095, 1.08, 0.76, 24)
  fin.rotation.x = 0.28
  for (const s of [-1, 1]) {
    oval(body, cream, s * 0.09, 0.98, 4.18, 0.015, 0.3, 0.3, 20)
    oval(body, navy, s * 0.105, 0.98, 4.18, 0.014, 0.2, 0.2, 20)
    oval(body, accent, s * 0.118, 0.98, 4.18, 0.014, 0.1, 0.1, 16)
  }

  // 6. Cockpit Coaming, Raised Mahogany 3-Gauge Dashboard & Slim Framed Canopy Arch
  oval(body, leather, 0, 0.58, 0.64, 0.5, 0.15, 0.76)
  oval(body, iron, 0, 0.64, 0.64, 0.44, 0.135, 0.68)
  box(body, wood, 0, 0.78, -0.14, 0.66, 0.22, 0.14)
  oval(body, leather, 0, 0.895, -0.14, 0.35, 0.045, 0.11, 14)
  for (const dx of [-0.195, 0, 0.195]) {
    tube(body, brass, dx, 0.795, -0.062, 0.078, 0.078, 0.024, 16).rotation.x = Math.PI / 2
    if (dx < 0.1) {
      tube(body, cream, dx, 0.795, -0.053, 0.062, 0.062, 0.014, 16).rotation.x = Math.PI / 2
      tube(body, iron, dx, 0.795, -0.044, 0.012, 0.012, 0.01, 8).rotation.x = Math.PI / 2
    }
  }
  // Slender brass-and-iron teardrop canopy arch frames (kept sleek & clear of forward horizon!)
  for (const s of [-1, 1]) {
    rod(body, iron, 0.016, [s * 0.44, 0.58, -0.08], [s * 0.34, 1.05, 0.16])
    rod(body, iron, 0.015, [s * 0.34, 1.05, 0.16], [s * 0.26, 1.18, 0.74])
    rod(body, iron, 0.015, [s * 0.26, 1.18, 0.74], [s * 0.36, 0.64, 1.56])
  }
  rod(body, brass, 0.013, [-0.34, 1.05, 0.16], [0.34, 1.05, 0.16])
  rod(body, iron, 0.014, [-0.26, 1.18, 0.74], [0.26, 1.18, 0.74])

  const colors = bake(body).geometry.getAttribute('color')
  const panels = [accent, skin].map((hex) => {
    const c = new T.Color(hex)
    const indices: number[] = []
    for (let i = 0; i < colors.count; i++)
      if (
        Math.abs(colors.getX(i) - c.r) + Math.abs(colors.getY(i) - c.g) + Math.abs(colors.getZ(i) - c.b) <
        1e-5
      )
        indices.push(i)
    return indices
  })

  // Translucent teardrop glass bubble canopy (hidden slightly fainter inside cockpit view for crystal clarity)
  const canopyMat = new T.MeshBasicMaterial({
    color: 0xc2eaf0,
    transparent: true,
    opacity: 0.22,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const canopyGlass = new T.Mesh(new T.SphereGeometry(1, 22, 16, 0, tau, 0, Math.PI * 0.54), canopyMat)
  canopyGlass.scale.set(0.46, 0.72, 1.06)
  canopyGlass.position.set(0, 0.6, 0.62)
  plane.add(canopyGlass)

  const { speedNeedle, compassNeedle, horizonUniforms } = buildCockpitInstruments(plane, 0.795, -0.0445)
  const { pilot } = buildPilot(plane, -0.22, 0.04, 0xd96b27, false)

  // Pointed aerodynamic spinner cone + 3-blade metallic constant-speed piston propeller!
  const prop = group(plane, 0, 0, -2.86)
  const spinner = tube(prop, brass, 0, 0, -0.22, 0.04, 0.34, 0.56, 18)
  spinner.rotation.x = -Math.PI / 2
  for (let b = 0; b < 3; b++) {
    const blade = group(prop)
    blade.rotation.z = (b * tau) / 3
    oval(blade, iron, 0, 0.96, 0, 0.125, 0.94, 0.048, 14).rotation.y = 0.24
    oval(blade, brass, 0, 1.78, 0, 0.075, 0.14, 0.045, 10).rotation.y = 0.24
  }
  bake(prop)
  const blur: T.Mesh = mesh(plane, new T.CircleGeometry(1.92, 48), cream, 0, 0, -2.84)
  blur.material = new T.MeshBasicMaterial({
    color: cream,
    transparent: true,
    opacity: 0.11,
    side: T.DoubleSide,
    depthWrite: false,
  })

  // Animated control surfaces: dihedral-matched low-wing ailerons, elevator, and swept rudder
  const ailerons = [-1, 1].map((s) => {
    const holder = group(plane, s * 3.62, -0.34 + Math.sin(dihedral) * 3.07, -0.1)
    holder.rotation.z = s * dihedral
    const piv = group(holder)
    box(piv, accent, 0, 0, 0.12, 2.3, 0.06, 0.26)
    bake(piv)
    return piv
  })
  const elevator = group(plane, 0, 0.08, 4.52)
  box(elevator, accent, 0, 0, 0.14, 3.55, 0.068, 0.3)
  bake(elevator)
  const rudder = group(plane, 0, 0.68, 4.56)
  box(rudder, accent, 0, 0.05, 0.18, 0.08, 1.38, 0.36)
  bake(rudder)
  const controlMeshes = [...ailerons, elevator, rudder].map((g) => g.children[0] as T.Mesh)

  return {
    id: 'monoplane',
    plane,
    cockpitEye: [0, 1.06, 0.44],
    cockpitLookY: 0.36,
    wingCamOffset: [6.85, 1.35, 1.4],
    smokeTips: [
      [-5.82, 0.08, -0.62],
      [5.82, 0.08, -0.62],
    ],
    paint(palette = MONOPLANE_DEFAULT_PALETTE) {
      panels.forEach((indices, j) => {
        const c = new T.Color(palette[j])
        for (const i of indices) colors.setXYZ(i, c.r, c.g, c.b)
      })
      colors.needsUpdate = true
      const c0 = new T.Color(palette[0])
      for (const m of controlMeshes) {
        const attr = m.geometry.getAttribute('color')
        for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c0.r, c0.g, c0.b)
        attr.needsUpdate = true
      }
    },
    setCockpitView(inCockpit: boolean) {
      pilot.visible = !inCockpit
      canopyMat.opacity = inCockpit ? 0.07 : 0.22
    },
    horizonUniforms,
    animate(t: number, propeller = t * 46, roll = 0, pitch = 0, speed = 28, yaw = 0, visualRoll = roll) {
      prop.rotation.z = propeller
      ailerons[0].rotation.x = T.MathUtils.clamp(roll * 0.55, -0.45, 0.45)
      ailerons[1].rotation.x = -ailerons[0].rotation.x
      elevator.rotation.x = T.MathUtils.clamp(-pitch * 0.62, -0.42, 0.42)
      rudder.rotation.y = T.MathUtils.clamp(roll * 0.42, -0.38, 0.38)
      // Calibrated up to monoplane's higher top speed (10..54 m/s)
      speedNeedle.rotation.z = 2.1 - T.MathUtils.clamp((speed - 10) / 44, 0, 1) * 4.2
      compassNeedle.rotation.z = yaw
      horizonUniforms.uRoll.value = visualRoll
      horizonUniforms.uPitch.value = pitch
    },
  }
}

export function createAircraft(id: AircraftId): AircraftCraft {
  return id === 'monoplane' ? monoplane() : biplane()
}
