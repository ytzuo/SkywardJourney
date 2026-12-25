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
    wood = 0x6d3524
  // Tapered monocoque, nose towards -Z.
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
  // Cambered wings with curved tips, fabric ribs and painted roundels.
  for (const top of [false, true]) {
    const y = top ? 1.5 : -0.57,
      z = top ? -1.03 : -0.48,
      w = top ? 5.65 : 5.27
    const wing = group(body, 0, y, z)
    const path = new T.Shape()
    path.moveTo(-w + 0.65, -0.86)
    path.lineTo(w - 0.65, -0.86)
    path.bezierCurveTo(w + 0.24, -0.86, w + 0.24, 0.86, w - 0.65, 0.86)
    path.lineTo(-w + 0.65, 0.86)
    path.bezierCurveTo(-w - 0.24, 0.86, -w - 0.24, -0.86, -w + 0.65, -0.86)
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
      for (let i = 1; i <= 9; i++) box(wing, 0xf04b32, side * i * 0.53, 0.088, 0, 0.017, 0.004, 1.58)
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
  for (const s of [-1, 1]) {
    for (const dz of [-0.6, 0.6]) {
      rod(body, iron, 0.054, [s * 3.85, -0.52, -0.48 + dz], [s * 4.02, 1.46, -1.03 + dz])
      rod(body, iron, 0.045, [s * 0.42, 0.4, -0.75 + dz], [s * 0.94, 1.46, -1 + dz])
      rod(body, iron, 0.013, [s * 0.78, -0.47, -0.48 + dz], [s * 4, 1.43, -1 + dz])
      rod(body, iron, 0.013, [s * 3.85, -0.47, -0.48 + dz], [s * 1, 1.43, -1 + dz])
      rod(body, iron, 0.062, [s * 0.47, -0.56, -0.85 + dz * 1.45], [s * 1.04, -1.46, -1.25])
    }
    rod(body, iron, 0.018, [s * 3.85, -0.52, -1.08], [s * 4.02, 1.46, -0.43])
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
  // Cockpit rim, windscreen, leather cap, goggles and trailing scarf.
  oval(body, wood, 0, 0.613, 0.56, 0.53, 0.163, 0.72)
  oval(body, iron, 0, 0.67, 0.56, 0.465, 0.151, 0.62)
  oval(body, 0x82c5ca, 0, 0.78, 0, 0.42, 0.37, 0.1).rotation.x = 0.28
  oval(body, 0x4b3025, 0, 0.92, 0.74, 0.36, 0.4, 0.35)
  oval(body, wood, 0, 1.26, 0.68, 0.324, 0.32, 0.32, 18)
  oval(body, 0x302421, 0, 1.286, 0.68, 0.337, 0.11, 0.339)
  for (const s of [-1, 1]) {
    oval(body, brass, s * 0.146, 1.286, 0.41, 0.155, 0.136, 0.084)
    oval(body, 0x345061, s * 0.146, 1.29, 0.365, 0.125, 0.104, 0.07)
    oval(body, 0x372920, s * 0.3, 1.22, 0.7, 0.07, 0.164, 0.145)
  }
  oval(body, 0xffb119, 0, 1.015, 0.714, 0.382, 0.11, 0.38)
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
  const scarf = Array.from({ length: 11 }, () => box(plane, 0xffb325, 0, 0, 0, 0.18, 0.054, 0.18))
  // Animated control surfaces (ailerons, elevator, rudder) mounted cleanly on plane (preserving body at children[0]).
  const ailerons = [-1, 1].map((s) => {
    const piv = group(plane, s * 3.55, 1.5, -0.26)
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
    animate(t: number, propeller = t * 37, roll = 0, pitch = 0) {
      prop.rotation.z = propeller
      ailerons[0].rotation.x = T.MathUtils.clamp(roll * 0.55, -0.45, 0.45)
      ailerons[1].rotation.x = -ailerons[0].rotation.x
      elevator.rotation.x = T.MathUtils.clamp(-pitch * 0.62, -0.42, 0.42)
      rudder.rotation.y = T.MathUtils.clamp(roll * 0.42, -0.38, 0.38)
      scarf.forEach((v, i) => {
        v.position.set(0.22 + 0.045 * i, 1.04 + 0.012 * i + 0.085 * Math.sin(i * 0.72 - t * 8), 1 + i * 0.15)
        v.rotation.x = -0.38 * Math.cos(i * 0.72 - t * 8)
        v.rotation.y = 0.28
      })
    },
  }
}
