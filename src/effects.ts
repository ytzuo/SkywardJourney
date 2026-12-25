import * as T from 'three'
import { tau } from './shapes'

const { sin, cos, abs, max, min, hypot } = Math

// ============================================================================
// 1. Wingtip Vortex / Smoke Trails + Low-Altitude Water Skimming Spray
// ============================================================================
export function createFlightTrails(scene: T.Scene) {
  const N = 44
  const white = new T.Color(0xfff9ee)
  const smokeTint = new T.Color(0xe73824)
  const curColor = new T.Color()

  function makeRibbon() {
    const geo = new T.BufferGeometry()
    const pos = new Float32Array(N * 2 * 3)
    const col = new Float32Array(N * 2 * 3)
    const idx: number[] = []
    for (let i = 0; i < N - 1; i++) {
      const a = i * 2,
        b = a + 1,
        c = a + 2,
        d = a + 3
      idx.push(a, b, c, b, d, c)
    }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.BufferAttribute(col, 3))
    geo.setIndex(idx)
    const mat = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      side: T.DoubleSide,
      depthWrite: false,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.frustumCulled = false
    scene.add(mesh)
    const pts = Array.from({ length: N }, () => new T.Vector3())
    const halfs = new Float32Array(N)
    const ups = Array.from({ length: N }, () => new T.Vector3(0, 1, 0))
    return { mesh, geo, pos, col, mat, pts, halfs, ups }
  }

  const ribbons = [makeRibbon(), makeRibbon()]
  const localTips = [new T.Vector3(-5.55, 1.52, -0.25), new T.Vector3(5.55, 1.52, -0.25)]
  const tipWorld = new T.Vector3()
  const rightAxis = new T.Vector3()
  let initialized = false
  let sampleAccum = 0

  // Low-altitude water-skimming spray puffs (28 instanced foam puffs)
  const sprayCount = 28
  const sprayMesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.56, depthWrite: false }),
    sprayCount,
  )
  sprayMesh.frustumCulled = false
  scene.add(sprayMesh)
  const sprayData = Array.from({ length: sprayCount }, () => ({
    pos: new T.Vector3(0, -50, 0),
    vel: new T.Vector3(),
    age: 9,
    maxAge: 0.85,
  }))
  const dummy = new T.Object3D()
  let sprayCursor = 0
  let sprayTimer = 0

  function reset() {
    initialized = false
    sampleAccum = 0
    for (const r of ribbons) {
      r.mesh.visible = false
      r.halfs.fill(0)
    }
    for (let i = 0; i < sprayCount; i++) {
      sprayData[i].age = 9
      dummy.scale.setScalar(0.0001)
      dummy.position.set(0, -50, 0)
      dummy.updateMatrix()
      sprayMesh.setMatrixAt(i, dummy.matrix)
    }
    sprayMesh.instanceMatrix.needsUpdate = true
  }

  function setColor(hex: number) {
    smokeTint.setHex(hex).lerp(white, 0.35)
  }

  function update(
    dt: number,
    plane: T.Object3D,
    speed: number,
    roll: number,
    groundH: number,
    smokeOn: boolean,
    active: boolean,
  ) {
    if (!active) {
      for (const r of ribbons) r.mesh.visible = false
      sprayMesh.visible = false
      return
    }
    plane.updateMatrixWorld(true)
    rightAxis.set(1, 0, 0).transformDirection(plane.matrixWorld).normalize()

    const vortex =
      T.MathUtils.smoothstep(abs(roll), 0.24, 0.65) * 0.65 +
      T.MathUtils.smoothstep(speed, 28, 39) * 0.55
    const strength = smokeOn ? 1 : min(1, vortex)
    const width = smokeOn ? 0.52 : 0.24 * strength

    if (!initialized) {
      initialized = true
      ribbons.forEach((r, s) => {
        tipWorld.copy(localTips[s]).applyMatrix4(plane.matrixWorld)
        for (let i = 0; i < N; i++) {
          r.pts[i].copy(tipWorld)
          r.ups[i].copy(rightAxis)
          r.halfs[i] = 0
        }
      })
    }

    sampleAccum += dt
    const shift = sampleAccum >= 0.022
    if (shift) sampleAccum = 0

    curColor.copy(smokeOn ? smokeTint : white)
    ribbons.forEach((r, s) => {
      r.mesh.visible = true
      r.mat.opacity = smokeOn ? 0.6 : 0.42
      tipWorld.copy(localTips[s]).applyMatrix4(plane.matrixWorld)
      if (shift) {
        for (let i = N - 1; i > 0; i--) {
          r.pts[i].copy(r.pts[i - 1])
          r.ups[i].copy(r.ups[i - 1])
          r.halfs[i] = r.halfs[i - 1]
        }
      }
      r.pts[0].copy(tipWorld)
      r.ups[0].copy(rightAxis)
      r.halfs[0] = width

      for (let i = 0; i < N; i++) {
        const u = 1 - i / (N - 1)
        // Smooth taper to zero at tail so ribbon disappears cleanly without popping
        const hw = r.halfs[i] * u * (smokeOn ? 1 + (1 - u) * 1.4 : 1)
        const p = r.pts[i]
        const ax = r.ups[i]
        const k = i * 6
        r.pos[k] = p.x - ax.x * hw
        r.pos[k + 1] = p.y - ax.y * hw
        r.pos[k + 2] = p.z - ax.z * hw
        r.pos[k + 3] = p.x + ax.x * hw
        r.pos[k + 4] = p.y + ax.y * hw
        r.pos[k + 5] = p.z + ax.z * hw

        const fade = u * u
        r.col[k] = r.col[k + 3] = curColor.r * (0.45 + 0.55 * fade)
        r.col[k + 1] = r.col[k + 4] = curColor.g * (0.45 + 0.55 * fade)
        r.col[k + 2] = r.col[k + 5] = curColor.b * (0.45 + 0.55 * fade)
      }
      r.geo.attributes.position.needsUpdate = true
      r.geo.attributes.color.needsUpdate = true
    })

    // Low-altitude water spray when skimming over open lake/sea (ground < 0 and altitude < 17m)
    sprayMesh.visible = true
    const skimming = groundH < -0.2 && plane.position.y < 17.5
    if (skimming) {
      sprayTimer += dt
      if (sprayTimer >= 0.032) {
        sprayTimer = 0
        const side = sprayCursor % 2 ? 1 : -1
        const sp = sprayData[sprayCursor]
        sprayCursor = (sprayCursor + 1) % sprayCount
        sp.pos.set(
          plane.position.x + rightAxis.x * side * 1.8,
          0.35,
          plane.position.z + rightAxis.z * side * 1.8,
        )
        sp.vel.set(rightAxis.x * side * 4.5, 3.2 + (17.5 - plane.position.y) * 0.28, rightAxis.z * side * 4.5)
        sp.age = 0
        sp.maxAge = 0.65 + (sprayCursor % 4) * 0.12
      }
    }
    for (let i = 0; i < sprayCount; i++) {
      const sp = sprayData[i]
      sp.age += dt
      if (sp.age >= sp.maxAge) {
        dummy.position.set(0, -50, 0)
        dummy.scale.setScalar(0.0001)
      } else {
        const u = sp.age / sp.maxAge
        sp.pos.addScaledVector(sp.vel, dt)
        sp.vel.y -= 7.5 * dt
        dummy.position.copy(sp.pos)
        dummy.position.y = max(0.15, dummy.position.y)
        dummy.scale.setScalar((0.55 + 1.65 * sin(u * Math.PI)) * (1 - u * 0.3))
      }
      dummy.updateMatrix()
      sprayMesh.setMatrixAt(i, dummy.matrix)
    }
    sprayMesh.instanceMatrix.needsUpdate = true
  }

  return { update, reset, setColor }
}

// ============================================================================
// 2. Scenic Warm Updraft Thermals (Helical Rising Air Ribbons)
// ============================================================================
export type ThermalSite = { x: number; yMin: number; yMax: number; z: number; radius: number }

export const thermalSites: ThermalSite[] = [
  { x: 188, yMin: 56, yMax: 175, z: 58, radius: 34 }, // Mill ridge / Golden Eagle updraft
  { x: 472, yMin: 82, yMax: 205, z: 48, radius: 36 }, // Starfall Observatory climb assist
  { x: -178, yMin: 58, yMax: 180, z: -48, radius: 34 }, // West Balloon breeze
  { x: 72, yMin: 36, yMax: 158, z: 392, radius: 34 }, // South Manta bay thermal
  { x: 1185, yMin: 48, yMax: 185, z: 18, radius: 38 }, // Danxia Canyon warm current
  { x: 122, yMin: 95, yMax: 208, z: -1085, radius: 38 }, // Frost Peaks ridge lift
  { x: -1120, yMin: 52, yMax: 175, z: -26, radius: 38 }, // Cedar Forest clearing lift
]

export function createThermals(scene: T.Scene) {
  const streamsPerThermal = 4
  const segsPerStream = 28
  const totalVerts = thermalSites.length * streamsPerThermal * segsPerStream * 2
  const positions = new Float32Array(totalVerts * 3)
  const phases = new Float32Array(totalVerts)

  let vi = 0
  for (let s = 0; s < thermalSites.length; s++) {
    const t = thermalSites[s]
    const h = t.yMax - t.yMin
    for (let k = 0; k < streamsPerThermal; k++) {
      const a0 = (k * tau) / streamsPerThermal + s * 0.9
      const rScale = 0.42 + (k % 2) * 0.28
      for (let i = 0; i < segsPerStream; i++) {
        const u0 = i / segsPerStream
        const u1 = (i + 0.62) / segsPerStream
        for (const u of [u0, u1]) {
          const ang = a0 + u * tau * 2.2
          const rad = t.radius * rScale * (0.72 + 0.36 * u)
          positions[vi * 3] = t.x + cos(ang) * rad
          positions[vi * 3 + 1] = t.yMin + u * h
          positions[vi * 3 + 2] = t.z + sin(ang) * rad
          phases[vi] = u + k * 0.25 + s * 0.17
          vi++
        }
      }
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('phase', new T.BufferAttribute(phases, 1))
  const uniforms = { clock: { value: 0 }, daylight: { value: 1 } }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `
      attribute float phase;
      uniform float clock;
      varying float vAlpha;
      void main() {
        float flow = fract(phase - clock * 0.28);
        // Gentle rising wave & pulse visibility along the spiral
        float pulse = smoothstep(0.0, 0.22, flow) * (1.0 - smoothstep(0.68, 1.0, flow));
        vec3 p = position;
        p.y += sin(clock * 1.4 + phase * 6.283) * 1.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float distFade = 1.0 - smoothstep(260.0, 720.0, -mv.z);
        vAlpha = pulse * distFade * 0.34;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float daylight;
      varying float vAlpha;
      void main() {
        vec3 tint = mix(vec3(0.55, 0.86, 1.0), vec3(1.0, 0.96, 0.84), daylight);
        gl_FragColor = vec4(tint, vAlpha);
      }
    `,
  })

  const lines = new T.LineSegments(geo, mat)
  lines.frustumCulled = false
  scene.add(lines)

  function updraft(x: number, y: number, z: number) {
    let best = 0
    for (const t of thermalSites) {
      if (y < t.yMin - 12 || y > t.yMax + 8) continue
      const d = hypot(x - t.x, z - t.z)
      if (d >= t.radius) continue
      const radial = 1 - T.MathUtils.smoothstep(d, t.radius * 0.25, t.radius)
      const vertical =
        T.MathUtils.smoothstep(y, t.yMin - 12, t.yMin + 14) *
        (1 - T.MathUtils.smoothstep(y, t.yMax - 18, t.yMax + 8))
      best = max(best, radial * vertical)
    }
    return best
  }

  return {
    updraft,
    animate(t: number, daylight: number) {
      uniforms.clock.value = t
      uniforms.daylight.value = daylight
    },
  }
}
