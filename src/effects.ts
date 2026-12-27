import { detailTexture } from './detailTexture'
import { plume } from './particles'
import * as T from 'three'
import { tau } from './shapes'

const { sin, cos, abs, max, min, hypot } = Math

// ============================================================================
// 1. Soft Feathered Wingtip Vortex / Smoke Trails + Fine Water-Skimming Spray
// ============================================================================
export function createFlightTrails(scene: T.Scene) {
  const N = 48
  const white = new T.Color(0xfffaf0)
  const smokeTint = new T.Color(0xe73824)
  const curColor = new T.Color()

  function makeRibbon() {
    const geo = new T.BufferGeometry()
    const pos = new Float32Array(N * 2 * 3)
    const uvs = new Float32Array(N * 2 * 2)
    const idx: number[] = []
    for (let i = 0; i < N; i++) {
      const u = 1 - i / (N - 1) // 1 at wingtip, 0 at tail
      uvs[i * 4] = u
      uvs[i * 4 + 1] = 0
      uvs[i * 4 + 2] = u
      uvs[i * 4 + 3] = 1
      if (i < N - 1) {
        const a = i * 2,
          b = a + 1,
          c = a + 2,
          d = a + 3
        idx.push(a, b, c, b, d, c)
      }
    }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage))
    geo.setAttribute('uv', new T.BufferAttribute(uvs, 2))
    geo.setIndex(idx)
    const uniforms = {
      noiseMap: { value: detailTexture },
      tint: { value: white.clone() },
      opacity: { value: 0.45 },
      style: { value: 0 },
      clock: { value: 0 },
    }
    const mat = new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D noiseMap;
        uniform vec3 tint;
        uniform float opacity;
        uniform float style;
        uniform float clock;
        varying vec2 vUv;
        void main() {
          // Soft feathered edges across ribbon width + organic wispy fade along the tail
          vec4 curl=texture2D(noiseMap,vec2(vUv.x*1.4-clock*.38,vUv.y*.22+clock*.04));
          float edge = sin(clamp(vUv.y+(curl.b-.5)*.34*(1.-vUv.x),0.,1.)*3.14159265);
          edge = pow(max(edge, 0.0), 1.65);
          float tail = pow(vUv.x, 1.45) * (1.-smoothstep(.94,1.,vUv.x));
          float wisp = .42+.53*curl.r+.39*curl.b;
          vec3 col = tint;
          float extraGlow = 1.0;
          if (style > 0.5 && style < 1.5) {
            // Stardust gold shimmer
            float spark = pow(0.5 + 0.5 * sin(vUv.x * 46.0 - clock * 9.0 + vUv.y * 12.0), 4.0);
            col = mix(vec3(0.96, 0.78, 0.36), vec3(1.0, 0.98, 0.85), spark * 0.85);
            extraGlow = 1.0 + spark * 0.25;
          } else if (style >= 1.5 && style < 2.5) {
            // Polar aurora cyan-emerald-violet flow
            float wave = 0.5 + 0.5 * sin(vUv.x * 9.0 - clock * 2.4 + vUv.y * 2.5);
            col = mix(vec3(0.22, 0.90, 0.72), vec3(0.46, 0.56, 0.98), wave);
          } else if (style >= 2.5 && style < 3.5) {
            // Sakura sunset blossom gradient
            float petal = 0.5 + 0.5 * sin(vUv.x * 14.0 - clock * 3.2 + vUv.y * 5.0);
            col = mix(vec3(1.0, 0.62, 0.74), vec3(1.0, 0.88, 0.74), petal);
          } else if (style >= 3.5) {
            // Prismatic rainbow ribbon
            float h = fract(vUv.x * 1.4 - clock * 0.32 + vUv.y * 0.2);
            vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
            col = mix(vec3(1.0), k, 0.76);
          }
          gl_FragColor = vec4(col, min(1.0, opacity * edge * tail * wisp * extraGlow));
        }
      `,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.frustumCulled = false
    mesh.visible = false
    scene.add(mesh)
    const pts = Array.from({ length: N }, () => new T.Vector3())
    const halfs = new Float32Array(N)
    const ups = Array.from({ length: N }, () => new T.Vector3(0, 1, 0))
    return { mesh, geo, pos, uniforms, pts, halfs, ups }
  }

  const ribbons = [makeRibbon(), makeRibbon()]
  const localTips = [new T.Vector3(-5.55, 1.88, -0.28), new T.Vector3(5.55, 1.88, -0.28)]
  const tipWorld = new T.Vector3()
  const rightAxis = new T.Vector3()
  let initialized = false
  let sampleAccum = 0
  let clock = 0
  let smokeStyleIndex = 0

  // Fine multi-sized low-altitude water-skimming spray mist (layered foam and glints)
  const sprayCount = 144
  const sprayMesh = plume('sprayMesh', sprayCount, 0.79, 0xf4fbff, 0.86, true)
  sprayMesh.visible = false
  scene.add(sprayMesh)
  const sprayData = Array.from({ length: sprayCount }, () => ({
    pos: new T.Vector3(0, -50, 0),
    vel: new T.Vector3(),
    age: 9,
    maxAge: 0.65,
    size: 0.5,
  }))
  const dummy = new T.Object3D()
  let sprayCursor = 0
  let sprayTimer = 0

  let liveSpray = 0
  let trailSamples = 0

  function reset() {
    liveSpray = trailSamples = sprayCursor = 0
    sprayMesh.visible = false
    initialized = false
    sprayTimer = 0
    sampleAccum = 0
    for (const r of ribbons) {
      r.mesh.visible = false
      r.halfs.fill(0)
    }
    for (const sp of sprayData) sp.age = sp.maxAge
    sprayMesh.age.array.fill(1)
    sprayMesh.age.needsUpdate = true
  }

  function setColor(hex: number) {
    smokeTint.setHex(hex).lerp(white, 0.32)
  }

  function setSmokeStyle(index: number) {
    smokeStyleIndex = index
  }

  function setWingTips(left: [number, number, number], right: [number, number, number]) {
    localTips[0].set(left[0], left[1], left[2])
    localTips[1].set(right[0], right[1], right[2])
  }

  function update(
    dt: number,
    plane: T.Object3D,
    speed: number,
    roll: number,
    groundH: number,
    smokeOn: boolean,
    active: boolean,
    onWater = false,
  ) {
    if (!active) {
      for (const r of ribbons) r.mesh.visible = false
      sprayMesh.visible = false
      return
    }
    clock += dt
    plane.updateWorldMatrix(true, false)
    rightAxis.set(1, 0, 0).transformDirection(plane.matrixWorld)

    const vortex =
      T.MathUtils.smoothstep(abs(roll), 0.24, 0.65) * 0.65 +
      T.MathUtils.smoothstep(speed, 28, 39) * 0.55
    const strength = smokeOn ? 1 : min(1, vortex)
    const width = smokeOn ? 0.62 : 0.3 * strength

    // Let the last nonzero sample travel to the tail before sleeping.
    sampleAccum += dt
    const shift = sampleAccum >= 0.022
    if (shift) sampleAccum = 0
    if (width > 0) trailSamples = N
    else if (shift && trailSamples) trailSamples--

    if (!trailSamples) {
      for (const r of ribbons) r.mesh.visible = false
      initialized = false
    } else if (!initialized) {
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

    curColor.copy(smokeOn ? smokeTint : white)
    if (trailSamples) ribbons.forEach((r, s) => {
      r.mesh.visible = true
      r.uniforms.tint.value.copy(curColor)
      r.uniforms.opacity.value = smokeOn ? 0.68 : 0.42
      r.uniforms.style.value = smokeOn ? smokeStyleIndex : 0
      r.uniforms.clock.value = clock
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
        const age = 1 - u
        // Progressive soft billowing expansion + gentle vortex curl behind wingtips
        const hw = r.halfs[i] * (0.65 + age * (smokeOn ? 2.4 : 1.1)) * (0.25 + 0.75 * u)
        const drift = age * age * 0.48 * sin(clock * 3.2 - i * 0.45 + s * 2.1)
        const p = r.pts[i]
        const ax = r.ups[i]
        const k = i * 6
        r.pos[k] = p.x - ax.x * hw
        r.pos[k + 1] = p.y - ax.y * hw + drift
        r.pos[k + 2] = p.z - ax.z * hw
        r.pos[k + 3] = p.x + ax.x * hw
        r.pos[k + 4] = p.y + ax.y * hw + drift
        r.pos[k + 5] = p.z + ax.z * hw
      }
      r.geo.attributes.position.needsUpdate = true
    })

    // Fine delicate water-skimming spray droplets when flying low over open lake/sea or taxiing on water
    const skimming = onWater || (groundH < -0.2 && plane.position.y < 17.5)
    if (skimming && speed > 1.5) {
      sprayTimer += dt
      const cadence = onWater ? 0.01 : 0.018
      sprayTimer = Math.min(sprayTimer, cadence*4)
      while (sprayTimer >= cadence) {
        sprayTimer -= cadence
        const burstCount = onWater ? 3 : 2
        const speedBoost = onWater ? T.MathUtils.clamp(speed / 14, 0.35, 1.55) : 1
        for (let burst = 0; burst < burstCount; burst++) {
          const sp = sprayData[sprayCursor]
          if (sp.age >= sp.maxAge) liveSpray++
          sprayCursor = (sprayCursor + 1) % sprayCount
          const jitter = ((sprayCursor * 17) % 11) / 11 - 0.5
          if (onWater && burst === 2) {
            // Aft step hull wake plume directly behind the boat keel
            sp.pos.set(
              plane.position.x + jitter * 0.9,
              0.24,
              plane.position.z + jitter * 0.9,
            )
            sp.vel.set(
              rightAxis.x * jitter * 3.6 * speedBoost,
              (1.6 + abs(jitter) * 1.8) * speedBoost,
              rightAxis.z * jitter * 3.6 * speedBoost,
            )
            sp.maxAge = 0.65 + ((sprayCursor * 7) % 5) * 0.09
            sp.size = 0.65 + ((sprayCursor * 13) % 7) * 0.16
          } else {
            const side = burst % 2 ? 1 : -1
            sp.pos.set(
              plane.position.x + rightAxis.x * (side * (onWater ? 0.95 : 1.55) + jitter * 1.0),
              0.22,
              plane.position.z + rightAxis.z * (side * (onWater ? 0.95 : 1.55) + jitter * 1.0),
            )
            sp.vel.set(
              rightAxis.x * (side * ((onWater ? 3.8 : 2.8) + abs(jitter) * 4.5) * speedBoost),
              (onWater ? 2.1 : 2.4 + (17.5 - plane.position.y) * 0.2) * speedBoost + abs(jitter) * 2.2,
              rightAxis.z * (side * ((onWater ? 3.8 : 2.8) + abs(jitter) * 4.5) * speedBoost),
            )
            sp.maxAge = (onWater ? 0.58 : 0.45) + ((sprayCursor * 7) % 5) * 0.08
            sp.size = (onWater ? 0.55 : 0.45) + ((sprayCursor * 13) % 7) * 0.14
          }
          sp.age = 0
        }
      }
    }
    sprayMesh.visible = liveSpray > 0
    if (!liveSpray) return
    for (let i = 0; i < sprayCount; i++) {
      const sp = sprayData[i]
      if (sp.age >= sp.maxAge) continue
      sp.age += dt
      if (sp.age >= sp.maxAge) {
        liveSpray--
        sprayMesh.age.setX(i, 1)
        continue
      } else {
        const u = sp.age / sp.maxAge
        sp.pos.addScaledVector(sp.vel, dt)
        sp.vel.y -= 8.5 * dt
        dummy.position.copy(sp.pos)
        dummy.position.y = max(0.12, dummy.position.y)
        dummy.scale.setScalar(sp.size * (0.5 + 1.25 * sin(u * Math.PI)) * (1 - u * 0.35))
      }
      dummy.updateMatrix()
      sprayMesh.age.setX(i, Math.min(1, sp.age/sp.maxAge))
      sprayMesh.setMatrixAt(i, dummy.matrix)
    }
    sprayMesh.age.needsUpdate = true
    sprayMesh.visible = liveSpray > 0
    sprayMesh.instanceMatrix.needsUpdate = true
  }

  return { update, reset, setColor, setSmokeStyle, setWingTips }
}

// ============================================================================
// 2. Soft Painterly Warm Updraft Thermals (Curved Wind Ribbons + Rising Motes)
// ============================================================================
export type ThermalSite = { x: number; yMin: number; yMax: number; z: number; radius: number }

export const thermalSites: ThermalSite[] = [
  { x: 188, yMin: 56, yMax: 245, z: 58, radius: 36 }, // Mill ridge / Golden Eagle updraft
  { x: 472, yMin: 82, yMax: 248, z: 48, radius: 36 }, // Starfall Observatory climb assist
  { x: -178, yMin: 58, yMax: 235, z: -48, radius: 34 }, // West Balloon breeze
  { x: -232, yMin: 88, yMax: 268, z: 222, radius: 42 }, // Sky Windmill Isle thermal elevator!
  { x: 238, yMin: 95, yMax: 274, z: -228, radius: 42 }, // Ancient Cloud Ring thermal elevator!
  { x: 72, yMin: 36, yMax: 165, z: 392, radius: 34 }, // South Manta bay thermal
  { x: 1185, yMin: 48, yMax: 195, z: 18, radius: 38 }, // Danxia Canyon warm current
  { x: 122, yMin: 95, yMax: 220, z: -1085, radius: 38 }, // Frost Peaks ridge lift
  { x: -1120, yMin: 52, yMax: 185, z: -26, radius: 38 }, // Cedar Forest clearing lift
]

export function createThermals(scene: T.Scene, sites: readonly ThermalSite[] = thermalSites) {
  // Soft tapered ribbon strips (instead of hard 1px dashed lines) + gentle rising wind motes
  const streamsPerThermal = 3
  const segsPerStream = 30
  const pos: number[] = []
  const uvs: number[] = []
  const seeds: number[] = []
  const indices: number[] = []
  let vBase = 0

  for (let s = 0; s < sites.length; s++) {
    const t = sites[s]
    const h = t.yMax - t.yMin
    for (let k = 0; k < streamsPerThermal; k++) {
      const a0 = (k * tau) / streamsPerThermal + s * 1.15
      const rScale = 0.46 + (k % 2) * 0.24
      const halfH = 0.92
      for (let i = 0; i <= segsPerStream; i++) {
        const u = i / segsPerStream
        const ang = a0 + u * tau * 2.0
        const rad = t.radius * rScale * (0.76 + 0.32 * u)
        const px = t.x + cos(ang) * rad
        const py = t.yMin + u * h
        const pz = t.z + sin(ang) * rad
        pos.push(px, py - halfH, pz, px, py + halfH, pz)
        uvs.push(u, 0, u, 1)
        const seed = k * 0.33 + s * 0.19
        seeds.push(seed, seed)
        if (i < segsPerStream) {
          const a = vBase + i * 2
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
        }
      }
      vBase += (segsPerStream + 1) * 2
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setAttribute('aSeed', new T.Float32BufferAttribute(seeds, 1))
  geo.setIndex(indices)

  const uniforms = { clock: { value: 0 }, daylight: { value: 1 } }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
      attribute float aSeed;
      uniform float clock;
      varying vec2 vUv;
      varying float vSeed;
      varying float vDist;
      void main() {
        vUv = uv;
        vSeed = aSeed;
        vec3 p = position;
        p.y += sin(clock * 1.2 + uv.x * 6.283 + aSeed * 12.0) * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float clock, daylight;
      varying vec2 vUv;
      varying float vSeed;
      varying float vDist;
      void main() {
        // Soft flowing silk-like breeze band that fades out beyond 320m so distant horizons stay clean
        float flow = fract(vUv.x * 1.5 - clock * 0.24 + vSeed);
        float streak = smoothstep(0.0, 0.28, flow) * (1.0 - smoothstep(0.45, 0.82, flow));
        float edge = pow(sin(vUv.y * 3.14159265), 1.8);
        float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float distFade = (1.0 - smoothstep(160.0, 340.0, vDist)) * smoothstep(8.0, 26.0, vDist);
        vec3 col = mix(vec3(0.68, 0.90, 1.0), vec3(1.0, 0.97, 0.86), daylight);
        float alpha = streak * edge * endFade * distFade * 0.24;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  })

  const ribbons = new T.Mesh(geo, mat)
  ribbons.frustumCulled = false

  // Delicate rising golden-white air motes inside each thermal
  const motesPer = 14
  const motePos = new Float32Array(sites.length * motesPer * 3)
  const motePhase = new Float32Array(sites.length * motesPer)
  let mi = 0
  for (let s = 0; s < sites.length; s++) {
    const t = sites[s]
    const h = t.yMax - t.yMin
    for (let k = 0; k < motesPer; k++) {
      const ang = k * 2.39996 + s
      const rad = t.radius * (0.25 + ((k * 7) % 10) * 0.065)
      motePos[mi * 3] = t.x + cos(ang) * rad
      motePos[mi * 3 + 1] = t.yMin + (k / motesPer) * h
      motePos[mi * 3 + 2] = t.z + sin(ang) * rad
      motePhase[mi] = k / motesPer + s * 0.17
      mi++
    }
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3))
  moteGeo.setAttribute('aPhase', new T.BufferAttribute(motePhase, 1))
  const moteMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `
      attribute float aPhase;
      uniform float clock;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float cycle = fract(aPhase + clock * 0.12);
        p.y += (cycle - 0.5) * 42.0;
        p.x += sin(clock * 1.4 + aPhase * 12.0) * 3.5;
        p.z += cos(clock * 1.2 + aPhase * 10.0) * 3.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float distFade = 1.0 - smoothstep(140.0, 320.0, -mv.z);
        vAlpha = smoothstep(0.0, 0.2, cycle) * (1.0 - smoothstep(0.75, 1.0, cycle)) * distFade * 0.52;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(520.0 / max(1.0, -mv.z), 1.5, 6.5);
      }
    `,
    fragmentShader: `
      uniform float daylight;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        vec3 col = mix(vec3(0.72, 0.92, 1.0), vec3(1.0, 0.96, 0.80), daylight);
        gl_FragColor = vec4(col, vAlpha * (1.0 - smoothstep(0.1, 0.5, d)));
      }
    `,
  })
  const motes = new T.Points(moteGeo, moteMat)
  motes.frustumCulled = false

  const groupRoot = new T.Group()
  groupRoot.add(ribbons, motes)
  scene.add(groupRoot)

  function thermalAt(x: number, y: number, z: number) {
    let best = 0,
      index = -1
    for (let i = 0; i < sites.length; i++) {
      const t = sites[i]
      if (y < t.yMin - 12 || y > t.yMax + 8) continue
      const d = hypot(x - t.x, z - t.z)
      if (d >= t.radius) continue
      const radial = 1 - T.MathUtils.smoothstep(d, t.radius * 0.25, t.radius)
      const vertical =
        T.MathUtils.smoothstep(y, t.yMin - 12, t.yMin + 14) *
        (1 - T.MathUtils.smoothstep(y, t.yMax - 18, t.yMax + 8))
      const val = radial * vertical
      if (val > best) {
        best = val
        index = i
      }
    }
    return { strength: best, index }
  }

  return {
    updraft: (x: number, y: number, z: number) => thermalAt(x, y, z).strength,
    thermalAt,
    animate(t: number, daylight: number, visible = true) {
      groupRoot.visible = visible
      uniforms.clock.value = t
      uniforms.daylight.value = daylight
    },
  }
}
