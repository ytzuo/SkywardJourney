import * as T from 'three'

const { sin, cos, max } = Math
const { smoothstep } = T.MathUtils

// ============================================================================
// 1. Valley Rainbow (appears after rain clears or in sunlit mist)
// ============================================================================
function createRainbow(scene: T.Scene) {
  // Grand arched ribbon spanning across Morning Lake & the Seven-Arch Stone Bridge
  const segs = 64
  const rInner = 162,
    rOuter = 194
  const pos: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= segs; i++) {
    const u = i / segs
    const a = u * Math.PI // 0 .. PI semicircle
    const ca = cos(a),
      sa = sin(a)
    pos.push(ca * rInner, sa * rInner, 0, ca * rOuter, sa * rOuter, 0)
    uvs.push(u, 0, u, 1)
    if (i < segs) {
      const k = i * 2
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(idx)

  const uniforms = { strength: { value: 0 } }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float strength;
      varying vec2 vUv;
      vec3 spectrum(float t) {
        // Vivid yet painterly Ghibli rainbow from violet (0) to crimson-red (1)
        vec3 c0 = vec3(0.45, 0.34, 0.92); // violet
        vec3 c1 = vec3(0.20, 0.62, 0.96); // blue
        vec3 c2 = vec3(0.28, 0.84, 0.56); // green
        vec3 c3 = vec3(0.99, 0.88, 0.24); // yellow
        vec3 c4 = vec3(0.99, 0.52, 0.16); // orange
        vec3 c5 = vec3(0.95, 0.24, 0.22); // red
        vec3 col = mix(c0, c1, smoothstep(0.0, 0.20, t));
        col = mix(col, c2, smoothstep(0.20, 0.40, t));
        col = mix(col, c3, smoothstep(0.40, 0.60, t));
        col = mix(col, c4, smoothstep(0.60, 0.80, t));
        col = mix(col, c5, smoothstep(0.80, 1.0, t));
        return col;
      }
      void main() {
        // Primary arc in vUv.y [0.10 .. 0.66], delicate fainter secondary arc in [0.78 .. 0.96]
        float p1 = smoothstep(0.08, 0.20, vUv.y) * (1.0 - smoothstep(0.56, 0.68, vUv.y));
        float t1 = clamp((vUv.y - 0.12) / 0.52, 0.0, 1.0);
        float p2 = smoothstep(0.76, 0.83, vUv.y) * (1.0 - smoothstep(0.90, 0.98, vUv.y)) * 0.32;
        float t2 = 1.0 - clamp((vUv.y - 0.78) / 0.18, 0.0, 1.0);
        float horizonFade = smoothstep(0.02, 0.17, vUv.x) * smoothstep(0.98, 0.83, vUv.x);
        float total = max(p1 + p2, 0.0001);
        vec3 col = (spectrum(t1) * p1 + spectrum(t2) * p2) / total;
        float alpha = (p1 + p2) * horizonFade * strength * 0.58;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  })
  const arc = new T.Mesh(geo, mat)
  arc.position.set(-26, -24, -74)
  arc.rotation.y = 0.22
  arc.frustumCulled = false
  scene.add(arc)

  let postRainMemory = 0
  let lastT = -1

  return (t: number, daylight: number, rain: number, mist: number, forecast: number) => {
    // Track recent rain when time advances (e.g. user switches weather from Rain to Clear/Cloudy)
    if (lastT < 0 || t < lastT) {
      postRainMemory = 0
    } else {
      const dt = Math.min(2, t - lastT)
      if (rain > 0.45) postRainMemory = 1
      else postRainMemory = max(0, postRainMemory - dt * 0.018)
    }
    lastT = t

    // Deterministic automatic post-rain window (weather segment index 2 -> 3 in climate.ts)
    const seg = (t / 63) % 6
    const autoAfterRain =
      forecast === 0 ? smoothstep(seg, 2.55, 2.95) * (1 - smoothstep(seg, 3.85, 4.45)) : 0
    // Also shimmer softly in sunlit mist or right after rain fades
    const mistGlow = mist * 0.82 * (1 - rain)
    const presence = max(autoAfterRain, max(postRainMemory * (1 - smoothstep(rain, 0.18, 0.65)), mistGlow))
    const vis = presence * smoothstep(daylight, 0.22, 0.58)
    arc.visible = vis > 0.01
    uniforms.strength.value = vis
    return vis
  }
}

// ============================================================================
// 2. Shooting Stars over Starfall Observatory (Clear Night)
// ============================================================================
function createMeteors(scene: T.Scene) {
  // 6 staggered meteors streaking periodically across the starry sky right above Starfall Ridge (594, ~280..360, 54)
  const specs = [
    { start: [740, 345, -145], dir: [-0.36, -0.46, 0.81], period: 9.2, offset: 1.2, dur: 1.75, speed: 235 },
    { start: [760, 365, 210], dir: [-0.42, -0.44, -0.79], period: 11.4, offset: 5.4, dur: 1.65, speed: 245 },
    { start: [680, 375, -195], dir: [0.22, -0.5, 0.84], period: 13.8, offset: 8.1, dur: 1.8, speed: 225 },
    { start: [810, 330, 165], dir: [-0.52, -0.46, -0.72], period: 10.6, offset: 3.6, dur: 1.6, speed: 255 },
    { start: [620, 385, 225], dir: [0.32, -0.52, -0.79], period: 14.9, offset: 10.2, dur: 1.85, speed: 220 },
    { start: [730, 355, -80], dir: [-0.28, -0.48, 0.83], period: 12.2, offset: 6.9, dur: 1.7, speed: 240 },
  ]

  // Crossed luminous meteor tail quads from head (z=0, u=1) to tail tip (z=-1, u=0)
  const streakGeo = new T.BufferGeometry()
  const verts = new Float32Array([
    -2.4, 0, 0, 2.4, 0, 0, 0, 0, -1,
    0, -2.4, 0, 0, 2.4, 0, 0, 0, -1,
  ])
  const uvs = new Float32Array([
    1, 0, 1, 1, 0, 0.5,
    1, 0, 1, 1, 0, 0.5,
  ])
  streakGeo.setAttribute('position', new T.BufferAttribute(verts, 3))
  streakGeo.setAttribute('uv', new T.BufferAttribute(uvs, 2))

  const headGeo = new T.SphereGeometry(2.6, 8, 6)
  const headMat = new T.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: 0.95,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })

  const meteors = specs.map((spec) => {
    const dir = new T.Vector3(...spec.dir).normalize()
    const uniforms = { opacity: { value: 0 } }
    const mat = new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float opacity; varying vec2 vUv;
        void main(){
          float along = pow(clamp(vUv.x, 0.0, 1.0), 1.6);
          float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
          vec3 col = mix(vec3(0.42, 0.78, 1.0), vec3(1.0, 0.96, 0.80), along);
          gl_FragColor = vec4(col, opacity * along * smoothstep(0.0, 0.45, across));
        }`,
    })
    const g = new T.Group()
    const tail = new T.Mesh(streakGeo, mat)
    const head = new T.Mesh(headGeo, headMat)
    g.add(tail, head)
    g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir)
    g.visible = false
    scene.add(g)
    return { g, tail, uniforms, dir, start: new T.Vector3(...spec.start), spec }
  })

  return (t: number, daylight: number, cloud: number) => {
    const nightClear = (1 - smoothstep(daylight, 0.04, 0.28)) * (1 - smoothstep(cloud, 0.25, 0.72))
    if (nightClear <= 0.01) {
      for (const m of meteors) m.g.visible = false
      return 0
    }
    let active = 0
    for (const m of meteors) {
      const local = ((t + m.spec.offset) % m.spec.period + m.spec.period) % m.spec.period
      if (local > m.spec.dur) {
        m.g.visible = false
        continue
      }
      const u = local / m.spec.dur
      const fade = smoothstep(u, 0, 0.16) * (1 - smoothstep(u, 0.65, 1))
      m.g.visible = fade > 0.01
      m.g.position.copy(m.start).addScaledVector(m.dir, local * m.spec.speed)
      const tailLen = 68 + 82 * sin(u * Math.PI)
      m.tail.scale.set(1, 1, tailLen)
      m.uniforms.opacity.value = fade * nightClear
      active = max(active, fade * nightClear)
    }
    return active
  }
}

// ============================================================================
// 3. Rising Sky Lanterns (孔明灯) above Pine-Moon Pagoda at Night
// ============================================================================
function createSkyLanterns(scene: T.Scene, pagodaY: number) {
  const count = 18
  // Tapered paper lantern silhouette (wider top, narrower open base)
  const geo = new T.CylinderGeometry(1.05, 0.66, 2.25, 6)
  const mat = new T.MeshBasicMaterial({
    color: 0xffb84d,
    transparent: true,
    opacity: 0.9,
  })
  const body = new T.InstancedMesh(geo, mat, count)
  body.frustumCulled = false

  // Soft additive warm halo around each rising lantern
  const haloGeo = new T.SphereGeometry(2.35, 8, 6)
  const haloMat = new T.MeshBasicMaterial({
    color: 0xff9430,
    transparent: true,
    opacity: 0.22,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const halo = new T.InstancedMesh(haloGeo, haloMat, count)
  halo.frustumCulled = false
  scene.add(body, halo)

  const dummy = new T.Object3D()
  const baseX = -40,
    baseZ = -602,
    baseY = pagodaY + 14

  return (t: number, daylight: number, rain: number) => {
    const vis = (1 - smoothstep(daylight, 0.08, 0.42)) * (1 - smoothstep(rain, 0.25, 0.72))
    body.visible = halo.visible = vis > 0.02
    if (!body.visible) return 0
    mat.opacity = 0.92 * vis
    haloMat.opacity = 0.24 * vis
    for (let i = 0; i < count; i++) {
      const phase = ((t * 0.026 + i / count) % 1 + 1) % 1
      const ang = i * 2.39996 + phase * 1.45 + 0.25 * sin(t * 0.4 + i)
      const rad = 16 + (i % 4) * 7 + phase * 38
      const x = baseX + cos(ang) * rad + 12 * sin(phase * 3.1 + i)
      const z = baseZ + sin(ang) * rad + 9 * cos(phase * 2.7 + i)
      const y = baseY + phase * 142
      const env = smoothstep(phase, 0, 0.08) * (1 - smoothstep(phase, 0.84, 1))
      const sc = env * (0.78 + 0.34 * ((i * 7) % 5) / 4)
      dummy.position.set(x, y, z)
      dummy.rotation.set(0.08 * sin(t * 1.3 + i), ang, 0.08 * cos(t * 1.1 + i))
      dummy.scale.setScalar(max(0.001, sc))
      dummy.updateMatrix()
      body.setMatrixAt(i, dummy.matrix)
      dummy.scale.setScalar(max(0.001, sc * (0.95 + 0.14 * sin(t * 5.2 + i * 1.9))))
      dummy.updateMatrix()
      halo.setMatrixAt(i, dummy.matrix)
    }
    body.instanceMatrix.needsUpdate = true
    halo.instanceMatrix.needsUpdate = true
    return vis
  }
}

export function createPhenomena(scene: T.Scene, pagodaY: number) {
  const rainbow = createRainbow(scene)
  const meteors = createMeteors(scene)
  const lanterns = createSkyLanterns(scene, pagodaY)
  const state = { rainbow: 0, meteors: 0, lanterns: 0, aurora: 0 }
  return {
    state,
    update(t: number, daylight: number, cloud: number, rain: number, mist: number, forecast: number, camZ = 0) {
      state.rainbow = rainbow(t, daylight, rain, mist, forecast)
      state.meteors = meteors(t, daylight, cloud)
      state.lanterns = lanterns(t, daylight, rain)
      state.aurora = smoothstep(-camZ, 870, 1280) * (1 - cloud) * (1 - daylight)
    },
  }
}
