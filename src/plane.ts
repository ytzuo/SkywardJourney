import * as T from 'three'
import { group, oval, box, rod, tube, mesh, bake, tau } from './shapes'

export function biplane() {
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
  // so first-person open-cockpit view has an unobstructed horizon and sky.
  const topY = 1.86
  const topZ = -1.06
  for (const top of [false, true]) {
    const y = top ? topY : -0.57,
      z = top ? topZ : -0.48,
      w = top ? 5.65 : 5.27
    const wing = group(body, 0, y, z)
    // Shape X -> wing X, Shape Y -> -world Z after rotation.x = -PI/2 (so Y=-0.86 is trailing edge +Z, Y=+0.86 is leading edge -Z)
    const path = new T.Shape()
    if (top) {
      // Classic biplane center-section trailing-edge cutout over the open cockpit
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

  // Interplane & outward-splayed cabane struts (kept cleanly outside central cockpit sightline)
  for (const s of [-1, 1]) {
    for (const dz of [-0.58, 0.58]) {
      rod(body, iron, 0.052, [s * 3.85, -0.52, -0.48 + dz], [s * 4.02, topY - 0.04, topZ + dz])
      // Splayed cabane struts anchor cleanly to the fuselage shoulders and outside the wing cutout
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
  // Raised mahogany instrument binnacle mounted cleanly above the fuselage cowling (fully visible in cockpit view)
  box(body, wood, 0, 0.85, -0.08, 0.66, 0.22, 0.14)
  oval(body, leather, 0, 0.965, -0.08, 0.35, 0.045, 0.11, 14)
  // Three crisp brass-bezel analog gauges mounted on the pilot-facing (+Z) side of the panel:
  // Left = Airspeed, Center = Compass, Right = Attitude Indicator (Artificial Horizon)
  for (const dx of [-0.195, 0, 0.195]) {
    tube(body, brass, dx, 0.865, -0.002, 0.078, 0.078, 0.024, 16).rotation.x = Math.PI / 2
    if (dx < 0.1) {
      tube(body, ivory, dx, 0.865, 0.007, 0.062, 0.062, 0.014, 16).rotation.x = Math.PI / 2
      tube(body, iron, dx, 0.865, 0.016, 0.012, 0.012, 0.01, 8).rotation.x = Math.PI / 2
    }
  }
  // Low, angled brass aero windscreen side posts (no heavy top crossbar blocking the horizon)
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

  // Sleek low tinted glass aero deflector pane sitting right on the coaming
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

  // Live animated cockpit gauge needles (airspeed left, compass center) + subtle dial ticks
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
  speedTicks.position.set(-0.195, 0.865, 0.0155)
  const compassTicks = new T.Mesh(dialTickGeo, makeDialOverlay(true))
  compassTicks.position.set(0, 0.865, 0.0155)

  const needleGeo = new T.BoxGeometry(0.011, 0.048, 0.006)
  needleGeo.translate(0, 0.018, 0)
  const needleMat = new T.MeshBasicMaterial({ color: 0xb92c1e })
  const speedNeedle = new T.Mesh(needleGeo, needleMat)
  speedNeedle.position.set(-0.195, 0.865, 0.019)
  const compassNeedle = new T.Mesh(needleGeo, needleMat)
  compassNeedle.position.set(0, 0.865, 0.019)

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
  horizonDisc.position.set(0.195, 0.865, 0.0155)
  plane.add(speedTicks, compassTicks, speedNeedle, compassNeedle, horizonDisc)

  // Pilot figure & trailing scarf in their own group so cockpit view hides them cleanly.
  const pilot = group(plane)
  oval(pilot, 0x4b3025, 0, 0.92, 0.74, 0.36, 0.4, 0.35)
  oval(pilot, wood, 0, 1.26, 0.68, 0.324, 0.32, 0.32, 18)
  oval(pilot, 0x302421, 0, 1.286, 0.68, 0.337, 0.11, 0.339)
  for (const s of [-1, 1]) {
    oval(pilot, brass, s * 0.146, 1.286, 0.41, 0.155, 0.136, 0.084)
    oval(pilot, 0x345061, s * 0.146, 1.29, 0.365, 0.125, 0.104, 0.07)
    oval(pilot, 0x372920, s * 0.3, 1.22, 0.7, 0.07, 0.164, 0.145)
  }
  oval(pilot, 0xffb119, 0, 1.015, 0.714, 0.382, 0.11, 0.38)
  bake(pilot)
  const scarf = Array.from({ length: 11 }, () => box(pilot, 0xffb325, 0, 0, 0, 0.18, 0.054, 0.18))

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

  // Animated control surfaces (ailerons aligned with raised upper wing, elevator, rudder)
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
    plane,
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
      // Live mechanical dashboard instruments: airspeed, compass, and gyroscopic attitude indicator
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
