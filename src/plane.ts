import { navigationDials } from './cockpit'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, oval, box, rod, taperRod, tube, ring, mesh, tau, type Parent } from './shapes'

export type AircraftId = 'biplane' | 'monoplane' | 'seaplane'

export type ControlInputs = {
  steerCmd?: number // +1 right stick, -1 left stick
  liftCmd?: number // +1 pull up, -1 push down
  rollRate?: number // rad/s; + rolling left, - rolling right
  flap?: number // 0..1 high-lift inboard flap deployment
  dt?: number // frame delta for smooth mechanical actuator damping
  homeShowcase?: boolean // gentle pre-flight surface check on Home menu
}

export type ControlSurfaceReadout = {
  leftAileron: number
  rightAileron: number
  elevator: number
  rudder: number
  flap: number
}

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
  controlReadout: ControlSurfaceReadout
  animate: (
    t: number,
    propeller?: number,
    roll?: number,
    pitch?: number,
    speed?: number,
    yaw?: number,
    visualRoll?: number,
    controls?: ControlInputs,
  ) => void
}

// ============================================================================
// Procedural Multi-Material Aircraft PBR Shader & Smooth Geometry Baker
// ============================================================================
// Per-vertex `aMat` = vec4(roughness, metalness, kind, scale)
// kind: 0 = glossy enamel/lacquered metal skin (riveted micro-panels)
//       1 = taut doped linen canvas fabric (woven grain & subtle wing rib lift)
//       2 = polished brushed brass (warm anisotropic glint)
//       3 = brushed aluminum / machined steel (cool fine metallic grain)
//       4 = oiled gunmetal / cast iron (satin dark metal)
//       5 = stitched saddle leather (organic pebble grain)
//       6 = varnished laminated mahogany wood (warm flowing woodgrain)
//       7 = matte vulcanized tire rubber
type AircraftFinish = 'lacquer' | 'fabric' | 'brass' | 'steel' | 'iron' | 'leather' | 'wood' | 'rubber'

const FINISH_SPEC: Record<AircraftFinish, [number, number, number, number]> = {
  lacquer: [0.31, 0.16, 0, 1.0],
  fabric: [0.54, 0.04, 1, 1.0],
  brass: [0.22, 0.86, 2, 1.0],
  steel: [0.26, 0.82, 3, 1.0],
  iron: [0.46, 0.58, 4, 1.0],
  leather: [0.64, 0.03, 5, 1.0],
  wood: [0.34, 0.05, 6, 1.0],
  rubber: [0.88, 0.02, 7, 1.0],
}

function tag<O extends T.Object3D>(obj: O, finish: AircraftFinish, flat = false): O {
  obj.userData.aFinish = finish
  if (flat) obj.userData.aFlat = true
  return obj
}

function tagTree<O extends T.Object3D>(obj: O, finish: AircraftFinish): O {
  obj.traverse((o) => {
    if (o instanceof T.Mesh && !o.userData.aFinish) o.userData.aFinish = finish
  })
  return obj
}

function createAircraftMaterial(): T.MeshStandardMaterial {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: false,
    roughness: 0.45,
    metalness: 0.1,
    side: T.DoubleSide,
  })
  mat.customProgramCacheKey = () => 'skyward-aircraft-pbr-v1'
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `attribute vec4 aMat;
varying vec4 vMat;
varying vec3 vAirPos;
` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vMat = aMat;
vAirPos = position;`,
      )

    shader.fragmentShader =
      `varying vec4 vMat;
varying vec3 vAirPos;

float airHash(vec3 p) {
  p = fract(p * vec3(443.8975, 397.2973, 491.1871));
  p += dot(p, p.yxz + 19.19);
  return fract((p.x + p.y) * p.z);
}
float airNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(airHash(i), airHash(i + vec3(1,0,0)), f.x),
        mix(airHash(i + vec3(0,1,0)), airHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(airHash(i + vec3(0,0,1)), airHash(i + vec3(1,0,1)), f.x),
        mix(airHash(i + vec3(0,1,1)), airHash(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}
` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
float airKind = floor(vMat.z + 0.5);
float airMicroR = 0.0;
if (airKind < 0.5) {
  // Glossy aviation enamel / riveted sheet aluminum panel lines
  float panelZ = abs(fract(vAirPos.z * 0.92 + 0.5) - 0.5);
  float panelX = abs(fract(vAirPos.x * 1.15 + 0.5) - 0.5);
  float seamZ = 1.0 - smoothstep(0.008, 0.022, panelZ);
  float seamX = 1.0 - smoothstep(0.008, 0.022, panelX);
  float seam = max(seamZ, seamX * step(0.62, abs(vAirPos.x))) * 0.13;
  // Subtle flush rivet row beside panel seams
  float rTick = 1.0 - smoothstep(0.18, 0.36, abs(fract(vAirPos.x * 11.0) - 0.5));
  float rivet = (1.0 - smoothstep(0.028, 0.048, abs(panelZ - 0.042))) * rTick * 0.06;
  float sheenVar = (airNoise(vAirPos * 3.8) - 0.5) * 0.045;
  diffuseColor.rgb *= 1.0 - seam - rivet + sheenVar;
  airMicroR = seam * 0.35 + (airNoise(vAirPos * 12.0) - 0.5) * 0.04;
} else if (airKind < 1.5) {
  // Doped linen canvas fabric: fine weave + taut chordwise rib scalloping
  float weave = (airNoise(vAirPos * 36.0) - 0.5) * 0.055;
  float ribCycle = cos(vAirPos.x * 12.2);
  float ribLift = smoothstep(-0.2, 0.95, ribCycle) * 0.055 * step(0.72, abs(vAirPos.x));
  float cordFade = (airNoise(vAirPos * 4.5) - 0.5) * 0.04;
  diffuseColor.rgb *= 0.97 + weave + ribLift + cordFade;
  airMicroR = (0.5 - ribLift * 4.0) * 0.05 + weave * 0.8;
} else if (airKind < 3.5) {
  // Brushed vintage brass & machined aluminum/steel
  float brush = (airNoise(vec3(vAirPos.x * 26.0, vAirPos.y * 26.0, vAirPos.z * 5.0)) - 0.5) * 0.09;
  float ringBrush = sin(atan(vAirPos.y, vAirPos.x) * 32.0 + vAirPos.z * 14.0) * 0.022;
  diffuseColor.rgb *= 1.0 + brush + ringBrush;
  airMicroR = brush * 0.55;
} else if (airKind < 4.5) {
  // Oiled gunmetal / cast iron
  float castG = (airNoise(vAirPos * 22.0) - 0.5) * 0.1;
  diffuseColor.rgb *= 1.0 + castG;
  airMicroR = castG * 0.5;
} else if (airKind < 5.5) {
  // Stitched saddle leather
  float pebble = (airNoise(vAirPos * 38.0) - 0.5) * 0.11;
  float wear = (airNoise(vAirPos * 6.5) - 0.5) * 0.09;
  diffuseColor.rgb *= 1.0 + pebble + wear;
  airMicroR = pebble * 0.5;
} else if (airKind < 6.5) {
  // Varnished laminated mahogany woodgrain
  float grainCoord = (vAirPos.y + vAirPos.x * 0.7) * 18.0 + airNoise(vAirPos * 6.0) * 3.8;
  float rings = sin(grainCoord) * 0.5 + 0.5;
  float fineFib = (airNoise(vec3(vAirPos.x * 42.0, vAirPos.y * 9.0, vAirPos.z * 42.0)) - 0.5) * 0.09;
  diffuseColor.rgb *= mix(0.82, 1.16, rings) + fineFib;
  airMicroR = (1.0 - rings) * 0.07;
} else {
  // Vulcanized tire rubber with subtle tread variation
  float tread = (airNoise(vAirPos * 28.0) - 0.5) * 0.09;
  diffuseColor.rgb *= 1.0 + tread;
}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
roughnessFactor = clamp(vMat.x + airMicroR, 0.14, 0.96);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
metalnessFactor = clamp(vMat.y, 0.0, 0.95);`,
        )
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
{
  // Analytical procedural sky + horizon + ground + sun IBL for realistic metal & lacquer sheen
  vec3 reflV = reflect(-geometryViewDir, geometryNormal);
  vec3 upV = vec3(0.0, 1.0, 0.0);
  vec3 skyCol = vec3(0.55, 0.78, 0.98);
  vec3 gndCol = vec3(0.42, 0.36, 0.28);
  #if NUM_HEMI_LIGHTS > 0
    upV = normalize(hemisphereLights[0].direction);
    skyCol = hemisphereLights[0].skyColor;
    gndCol = hemisphereLights[0].groundColor;
  #endif
  float elev = dot(reflV, upV);
  float r2 = material.roughness * material.roughness;
  float blur = mix(0.04, 0.68, r2);
  vec3 horizonCol = mix(gndCol, skyCol, 0.58) * 1.42 + vec3(0.05, 0.042, 0.025) * length(skyCol);
  vec3 envCol = elev >= 0.0
    ? mix(horizonCol, skyCol * 1.32, smoothstep(0.0, 0.45 + blur, elev))
    : mix(horizonCol, gndCol * 0.88, smoothstep(0.0, 0.44 + blur, -elev));
  float hBand = exp(-abs(elev) / (0.085 + blur * 0.6)) * (1.0 - material.roughness * 0.65);
  envCol += horizonCol * hBand * 0.44;
  #if NUM_DIR_LIGHTS > 0
    float sunAlign = max(0.0, dot(reflV, normalize(directionalLights[0].direction)));
    float glossPow = mix(92.0, 5.0, material.roughness);
    envCol += directionalLights[0].color * pow(sunAlign, glossPow) * mix(1.38, 0.14, material.roughness);
  #endif
  radiance += envCol * 0.94;
}`,
        )
  }
  return mat
}

const aircraftSurfaceMat = createAircraftMaterial()

function createGlassMaterial(baseOpacity: number) {
  const uBaseAlpha = { value: baseOpacity }
  const uFresnelBoost = { value: 0.56 }
  const mat = new T.MeshStandardMaterial({
    color: 0xbce6ee,
    roughness: 0.06,
    metalness: 0.08,
    transparent: true,
    opacity: baseOpacity,
    side: T.DoubleSide,
    depthWrite: false,
  })
  mat.userData.uBaseAlpha = uBaseAlpha
  mat.userData.uFresnelBoost = uFresnelBoost
  mat.customProgramCacheKey = () => 'skyward-aircraft-glass-v1'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBaseAlpha = uBaseAlpha
    shader.uniforms.uFresnelBoost = uFresnelBoost
    shader.fragmentShader =
      `uniform float uBaseAlpha;
uniform float uFresnelBoost;
` +
      shader.fragmentShader.replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
{
  vec3 reflV = reflect(-geometryViewDir, geometryNormal);
  vec3 upV = vec3(0.0, 1.0, 0.0);
  vec3 skyCol = vec3(0.62, 0.84, 1.0);
  vec3 gndCol = vec3(0.45, 0.40, 0.32);
  #if NUM_HEMI_LIGHTS > 0
    upV = normalize(hemisphereLights[0].direction);
    skyCol = hemisphereLights[0].skyColor;
    gndCol = hemisphereLights[0].groundColor;
  #endif
  float elev = dot(reflV, upV);
  vec3 hCol = mix(gndCol, skyCol, 0.65) * 1.45;
  vec3 envCol = elev >= 0.0
    ? mix(hCol, skyCol * 1.4, smoothstep(0.0, 0.42, elev))
    : mix(hCol, gndCol * 0.9, smoothstep(0.0, 0.45, -elev));
  float sunGlint = 0.0;
  #if NUM_DIR_LIGHTS > 0
    float sa = max(0.0, dot(reflV, normalize(directionalLights[0].direction)));
    sunGlint = pow(sa, 72.0);
    envCol += directionalLights[0].color * (sunGlint * 2.8 + pow(sa, 14.0) * 0.35);
  #endif
  radiance += envCol * 1.25;
  float fresnel = pow(1.0 - clamp(abs(dot(geometryNormal, geometryViewDir)), 0.0, 1.0), 2.5);
  diffuseColor.a = clamp(uBaseAlpha + fresnel * uFresnelBoost + sunGlint * 0.55, 0.025, 0.86);
}`,
      )
  }
  return mat
}

// Bake static aircraft parts into one draw call while preserving smooth curved normals
// and encoding per-vertex material properties in `aMat` so `paint()` remains fast & reversible.
function bakeAircraft(g: T.Group, defaultFinish: AircraftFinish = 'lacquer') {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert()
  const parts: T.BufferGeometry[] = []
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const isFlat = Boolean(o.userData.aFlat)
    let geo: T.BufferGeometry = o.geometry.clone()
    if (!geo.hasAttribute('normal') && !isFlat) geo.computeVertexNormals()
    if (geo.index) geo = geo.toNonIndexed()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (isFlat) geo.computeVertexNormals()
    geo.deleteAttribute('uv')
    const count = geo.attributes.position.count
    const cols = new Float32Array(count * 3)
    const matCol = (o.material as T.MeshStandardMaterial).color
    for (let i = 0; i < cols.length; i += 3) matCol.toArray(cols, i)
    geo.setAttribute('color', new T.BufferAttribute(cols, 3))

    const finishKey = (o.userData.aFinish as AircraftFinish | undefined) ?? defaultFinish
    const spec = FINISH_SPEC[finishKey]
    const aMat = new Float32Array(count * 4)
    for (let i = 0; i < aMat.length; i += 4) {
      aMat[i] = spec[0]
      aMat[i + 1] = spec[1]
      aMat[i + 2] = spec[2]
      aMat[i + 3] = spec[3]
    }
    geo.setAttribute('aMat', new T.BufferAttribute(aMat, 4))
    parts.push(geo)
    o.geometry.dispose()
  })
  const merged = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  const result = new T.Mesh(merged, aircraftSurfaceMat)
  result.castShadow = true
  result.receiveShadow = true
  g.clear().add(result)
  return result
}

// Smooth Lathe fuselage band along Z (LatheGeometry +Y rotates directly to +Z via rotation.x = Math.PI/2)
function fuselageBand(
  parent: Parent,
  color: number,
  finish: AircraftFinish,
  zStart: number,
  zEnd: number,
  radiusAt: (z: number) => number,
  steps = 8,
  radialSegs = 32,
  capStart = false,
  capEnd = false,
) {
  const pts: T.Vector2[] = []
  if (capStart) pts.push(new T.Vector2(0.002, zStart))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const z = zStart + (zEnd - zStart) * t
    pts.push(new T.Vector2(Math.max(0.002, radiusAt(z)), z))
  }
  if (capEnd) pts.push(new T.Vector2(0.002, zEnd))
  const m = mesh(parent, new T.LatheGeometry(pts, radialSegs), color)
  m.rotation.x = Math.PI / 2
  return tag(m, finish)
}

// Rounded balloon tire built from a torus tire + machined wheel hub discs
function addVintageWheel(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  tireR: number,
  tubeR: number,
  tireHex: number,
  rimHex: number,
  hubHex: number,
  axleHex: number,
) {
  const w = group(parent, x, y, z)
  const tread = ring(w, tireHex, 0, 0, 0, tireR - tubeR, tubeR, 14, 28)
  tread.rotation.y = Math.PI / 2
  tag(tread, 'rubber')
  const rim = tube(w, rimHex, 0, 0, 0, tireR - tubeR * 1.45, tireR - tubeR * 1.45, tubeR * 1.45, 22)
  rim.rotation.z = Math.PI / 2
  tag(rim, 'brass')
  const disc = oval(w, hubHex, 0, 0, 0, tubeR * 0.92, tireR - tubeR * 1.65, tireR - tubeR * 1.65, 18)
  tag(disc, 'lacquer')
  const axle = tube(w, axleHex, 0, 0, 0, tireR * 0.19, tireR * 0.19, tubeR * 2.15, 14)
  axle.rotation.z = Math.PI / 2
  tag(axle, 'steel')
  return w
}

// Detailed sculpted propeller blade (optionally sliced along [uStart, uEnd] for flush tip sheathing!)
function buildPropBladeGeometry(
  length: number,
  maxWidth: number,
  thickness: number,
  twistRad: number,
  uStart = 0,
  uEnd = 1,
) {
  const segLen = length * (uEnd - uStart)
  const geo = new T.CylinderGeometry(0.32, 0.32, segLen, 16, Math.max(3, Math.round(12 * (uEnd - uStart))))
  geo.translate(0, length * uStart + segLen * 0.5, 0)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const u = T.MathUtils.clamp(y / length, 0, 1)
    // Tapered vintage paddle-blade chord envelope: narrow root -> broad mid-blade -> clean rounded tip
    const tipFade = u > 0.92 ? Math.sqrt(Math.max(0.02, 1 - Math.pow((u - 0.92) / 0.08, 2))) : 1
    const chord = (Math.sin(Math.pow(u, 0.58) * Math.PI * 0.94) * 0.86 + (1 - u) * 0.16) * tipFade
    const thick = (1.0 - u * 0.7) * thickness * (0.45 + 0.55 * tipFade)
    const sx = (x / 0.32) * maxWidth * chord
    const sz = (z / 0.32) * thick
    // Pitch twist decreases smoothly from root toward tip
    const a = twistRad * (1.15 - u * 0.65)
    const ca = Math.cos(a),
      sa = Math.sin(a)
    pos.setXYZ(i, sx * ca - sz * sa, y, sx * sa + sz * ca)
  }
  geo.computeVertexNormals()
  return geo
}

// Extrude a horizontal airfoil-beveled panel with optional chordwise wedge taper (front thick -> trailing edge sharp!)
// Shape +X -> +X span, Shape +Y -> -Z forward, Shape -Y -> +Z aft
function addHorizontalPanel(
  parent: Parent,
  color: number,
  finish: AircraftFinish,
  shape: T.Shape,
  thickness: number,
  bevelSize = 0.02,
  taper?: [number, number, number],
) {
  const depth = Math.max(0.01, thickness * 0.44)
  const bevelThickness = thickness * 0.28
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments: 3,
  })
  geo.translate(0, 0, -depth * 0.5)
  if (taper) {
    const [yFront, yBack, backScale] = taper
    const span = Math.max(1e-4, yFront - yBack)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      const u = T.MathUtils.clamp((yFront - y) / span, 0, 1)
      pos.setZ(i, pos.getZ(i) * T.MathUtils.lerp(1, backScale, u))
    }
    geo.computeVertexNormals()
  }
  const m = mesh(parent, geo, color)
  m.rotation.x = -Math.PI / 2
  return tag(m, finish)
}

// Extrude a vertical airfoil-beveled fin/rudder with optional chordwise wedge taper (front thick -> trailing edge sharp!)
// Shape +X -> +Z aft, Shape +Y -> +Y up
function addVerticalPanel(
  parent: Parent,
  color: number,
  finish: AircraftFinish,
  shape: T.Shape,
  thickness: number,
  bevelSize = 0.018,
  taper?: [number, number, number],
) {
  const depth = Math.max(0.012, thickness * 0.46)
  const bevelThickness = thickness * 0.27
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments: 3,
  })
  geo.translate(0, 0, -depth * 0.5)
  if (taper) {
    const [xFront, xBack, backScale] = taper
    const span = Math.max(1e-4, xBack - xFront)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const u = T.MathUtils.clamp((x - xFront) / span, 0, 1)
      pos.setZ(i, pos.getZ(i) * T.MathUtils.lerp(1, backScale, u))
    }
    geo.computeVertexNormals()
  }
  const m = mesh(parent, geo, color)
  m.rotation.y = -Math.PI / 2
  return tag(m, finish)
}

// Build a clean flush-edged rectangular/tapered control surface embedded in a wing bay (hinge at y=0, aft to -chord)
function buildTaperedHingeShape(
  halfSpan: number,
  rootChord: number,
  tipChord: number,
  side: -1 | 1,
) {
  const s = new T.Shape()
  const cLeft = side < 0 ? tipChord : rootChord
  const cRight = side < 0 ? rootChord : tipChord
  const r = 0.028
  s.moveTo(-halfSpan, 0)
  s.lineTo(halfSpan, 0)
  s.lineTo(halfSpan, -(cRight - r))
  s.quadraticCurveTo(halfSpan, -cRight, halfSpan - r, -cRight)
  s.lineTo(-halfSpan + r, -cLeft)
  s.quadraticCurveTo(-halfSpan, -cLeft, -halfSpan, -(cLeft - r))
  s.closePath()
  return s
}

// Build a co-arc split elevator half whose outer tip continues the exact elliptical curve of the horizontal stabilizer
function buildCoArcElevatorShape(
  innerX: number,
  outerX: number,
  rootChord: number,
  side: -1 | 1,
) {
  const s = new T.Shape()
  const x0 = side * innerX
  const x1 = side * outerX
  const span = outerX - innerX
  if (side > 0) {
    s.moveTo(x0, 0)
    s.lineTo(x1, 0)
    s.bezierCurveTo(x1, -rootChord * 0.56, x0 + span * 0.68, -rootChord * 0.94, x0 + span * 0.14, -rootChord)
    s.lineTo(x0 + 0.06, -rootChord)
    s.lineTo(x0, -rootChord * 0.82)
  } else {
    // Positive CCW winding for left half
    s.moveTo(x0, 0)
    s.lineTo(x0, -rootChord * 0.82)
    s.lineTo(x0 - 0.06, -rootChord)
    s.lineTo(x0 - span * 0.14, -rootChord)
    s.bezierCurveTo(x0 - span * 0.68, -rootChord * 0.94, x1, -rootChord * 0.56, x1, 0)
  }
  s.closePath()
  return s
}

// Record paintable vertex indices matching a base hex color so brass horns / steel pins stay metallic on livery change
function collectPaintIndices(meshObj: T.Mesh, hex: number) {
  const attr = meshObj.geometry.getAttribute('color')
  const c = new T.Color(hex)
  const indices: number[] = []
  for (let i = 0; i < attr.count; i++) {
    if (Math.abs(attr.getX(i) - c.r) + Math.abs(attr.getY(i) - c.g) + Math.abs(attr.getZ(i) - c.b) < 1e-5) {
      indices.push(i)
    }
  }
  return { attr, indices }
}

// Shared aerodynamic control-surface actuator solver (accurate signs, differential ailerons, speed-scheduled flaps)
function createControlSolver(minSpeed: number, maxSpeed: number, maxFlapRad: number) {
  const state: ControlSurfaceReadout = {
    leftAileron: 0,
    rightAileron: 0,
    elevator: 0,
    rudder: 0,
    flap: 0,
  }
  return {
    state,
    step(t: number, roll: number, pitch: number, speed: number, controls?: ControlInputs) {
      if (controls?.homeShowcase) {
        const targetAil = Math.sin(t * 1.05) * 0.11
        const targetElev = -Math.sin(t * 0.85 + 0.7) * 0.09
        const targetRud = Math.sin(t * 0.72 + 1.4) * 0.12
        const dt = controls.dt ?? 0
        if (dt > 0) {
          state.leftAileron = T.MathUtils.damp(state.leftAileron, targetAil, 8, dt)
          state.rightAileron = T.MathUtils.damp(state.rightAileron, -targetAil, 8, dt)
          state.elevator = T.MathUtils.damp(state.elevator, targetElev, 8, dt)
          state.rudder = T.MathUtils.damp(state.rudder, targetRud, 8, dt)
          state.flap = T.MathUtils.damp(state.flap, 0.08, 4, dt)
        } else {
          state.leftAileron = targetAil
          state.rightAileron = -targetAil
          state.elevator = targetElev
          state.rudder = targetRud
          state.flap = 0.08
        }
        return state
      }

      const speedNorm = T.MathUtils.clamp((speed - minSpeed) / Math.max(1, maxSpeed - minSpeed), 0, 1)
      // Dynamic pressure tightens travel slightly at high airspeed for realistic feel
      const qScale = T.MathUtils.lerp(1.08, 0.78, speedNorm)
      const flutter = Math.sin(t * 21.3) * 0.006 * speedNorm

      // Infer commands when caller uses legacy 7-arg animate() signature
      const steerCmd = controls?.steerCmd ?? T.MathUtils.clamp(-roll / 0.78, -1, 1)
      const liftCmd = controls?.liftCmd ?? T.MathUtils.clamp(pitch / 0.6, -1, 1)
      const flapNorm =
        controls?.flap ?? T.MathUtils.clamp((0.36 - speedNorm) / 0.3, 0, 1)

      // 1. Differential Ailerons:
      //    Left bank (steerCmd < 0, roll > 0) -> rollDrive < 0 -> Left aileron UP (rot.x < 0), Right aileron DOWN (rot.x > 0)
      //    When rolling back toward level (rollRate opposes roll), ailerons deflect opposite to bank and relax at steady bank.
      const targetRoll = -steerCmd * 0.85
      const rollDrive =
        controls?.rollRate !== undefined
          ? T.MathUtils.clamp(-controls.rollRate * 0.48 + steerCmd * 0.18, -1, 1)
          : T.MathUtils.clamp((roll - targetRoll) * 1.15 + steerCmd * 0.22, -1, 1)
      const leftTarget = (rollDrive < 0 ? rollDrive * 0.48 : rollDrive * 0.35) * qScale + flutter
      const rightTarget = (-rollDrive < 0 ? -rollDrive * 0.48 : -rollDrive * 0.35) * qScale - flutter

      // 2. Elevator (Pitch):
      //    Climb (liftCmd > 0, pitch > 0) -> trailing edge UP (rot.x < 0)
      const pitchDrive = T.MathUtils.clamp(liftCmd * 0.72 + pitch * 0.52, -1, 1)
      const flapTrim = flapNorm * 0.055
      const elevTarget = (pitchDrive > 0 ? -pitchDrive * 0.44 : -pitchDrive * 0.34) * qScale + flapTrim + flutter * 0.7

      // 3. Coordinated Rudder (Yaw):
      //    Left turn (steerCmd < 0, roll > 0) -> yawDrive < 0 -> trailing edge LEFT (rot.y < 0)
      const yawDrive =
        controls?.rollRate !== undefined
          ? T.MathUtils.clamp(-controls.rollRate * 0.34 - roll * 0.46 + steerCmd * 0.2, -1, 1)
          : T.MathUtils.clamp(steerCmd * 0.55 - roll * 0.68, -1, 1)
      const rudTarget = yawDrive * 0.44 * qScale + Math.cos(t * 17.7) * 0.005 * speedNorm

      // 4. Inboard High-Lift Flaps (trailing edge DOWN: rot.x > 0)
      const flapTarget = T.MathUtils.clamp(flapNorm, 0, 1) * maxFlapRad

      const dt = controls?.dt ?? 0
      if (dt > 0) {
        state.leftAileron = T.MathUtils.damp(state.leftAileron, leftTarget, 15, dt)
        state.rightAileron = T.MathUtils.damp(state.rightAileron, rightTarget, 15, dt)
        state.elevator = T.MathUtils.damp(state.elevator, elevTarget, 14, dt)
        state.rudder = T.MathUtils.damp(state.rudder, rudTarget, 12, dt)
        state.flap = T.MathUtils.damp(state.flap, flapTarget, 4.5, dt)
      } else {
        state.leftAileron = leftTarget
        state.rightAileron = rightTarget
        state.elevator = elevTarget
        state.rudder = rudTarget
        state.flap = flapTarget
      }
      return state
    },
  }
}

// Sweep the skin around the opening. The sill, inner lining and skin use the
// same rim points so the taper of the fuselage never leaves a gap at the seat.
function openCockpit(body: T.Group, color: number, radius: (z: number) => number, racer: boolean) {
  const start = racer ? -1.93 : -0.18
  const end = racer ? 1.85 : 1.84
  const segments = racer ? 36 : 32
  const centre = racer ? 0.59 : 0.61
  const half = racer ? 0.74 : 0.72
  const front = centre - half, rear = centre + half
  const skin: number[] = [], faces: number[] = []
  const right: T.Vector3[] = [], left: T.Vector3[] = []
  function station(z: number, width: number, opening: boolean) {
    const r = radius(z)
    const a = Math.asin(width / r)
    const base = skin.length / 3
    for (let i = 0; i <= segments; i++) {
      const theta = a + (tau - 2 * a) * i / segments
      const pt = new T.Vector3(r * Math.sin(theta), r * Math.cos(theta), z)
      skin.push(pt.x, pt.y, pt.z)
      if (opening && i === 0) right.push(pt)
      if (opening && i === segments) left.push(pt)
      if (base && i) {
        const k = base + i, prev = k - segments - 1
        faces.push(prev - 1, k - 1, k, prev - 1, k, prev)
      }
    }
  }
  const lead = racer ? 12 : 1
  for (let i = 0; i < lead; i++) station(T.MathUtils.lerp(start, front, i / lead), 0, false)
  for (let i = 0; i <= 28; i++) {
    const u = -Math.cos(i * Math.PI / 28)
    station(centre + half * u, (racer ? 0.404 : 0.425) * Math.sqrt(1 - u ** 4), true)
  }
  for (let i = 1; i <= 5; i++) station(T.MathUtils.lerp(rear, end, i / 5), 0, false)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(skin, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  tag(mesh(body, geo, color), racer ? 'lacquer' : 'fabric')
  const rim = right.concat(left.slice(1, -1).reverse())
  const lip = new T.CatmullRomCurve3(rim, true)
  tag(mesh(body, new T.TubeGeometry(lip, 72, racer ? 0.028 : 0.047, 8, true),
    racer ? 0x222a32 : 0x623421), 'leather')
  const tub: T.Vector3[] = []
  const floor = (p: T.Vector3) => new T.Vector3(p.x * 0.87, 0.08, p.z)
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length]
    tub.push(a, b, floor(b), a, floor(b), floor(a), floor(a), floor(b), new T.Vector3(0, 0.08, centre))
  })
  tag(mesh(body, new T.BufferGeometry().setFromPoints(tub), racer ? 0x303c42 : 0x47261a), 'leather', true)
}

// All cabin furniture except the pivoting control column is baked once.
function flightDeck(plane: T.Group, body: T.Group, id: AircraftId) {
  const marine = id === 'seaplane', racer = id === 'monoplane'
  const trim = marine ? 0xc3cdd0 : racer ? 0x88979e : 0xe0aa59
  const metal = marine || racer ? 'steel' : 'brass'
  const hide = marine ? 0x844b34 : racer ? 0x3d322e : 0x874321
  const inset = marine ? 0xcd9661 : racer ? 0x634736 : 0xae6233
  const frame = 0x263038
  const cabin = group(body, 0, marine ? 0.09 : 0.08, marine ? -1.1 : 0.61)
  const width = marine ? 0.198 : 0.274
  const height = marine ? 0.57 : racer ? 0.75 : 0.81
  const base = marine ? 0.12 : racer ? 0.17 : 0.27
  for (const x of marine ? [-0.25, 0.25] : [0]) {
    const seat = group(cabin, x, base, 0.095)
    tag(box(seat, frame, 0, -base / 2, 0, width * 1.66, base, 0.4), 'iron')
    tag(oval(seat, hide, 0, 0, 0, width, 0.076, 0.26, 16), 'leather')
    const back = group(seat, 0, 0, 0.206)
    back.rotation.x = 0.14
    const h = height - base
    tag(oval(back, hide, 0, h * 0.5, 0, width, h * 0.61, 0.085, 16), 'leather')
    for (let i = -2; i <= 2; i++) {
      tag(oval(back, inset, i * width * 0.3, h * 0.51, -0.062,
        width * 0.163, h * (0.5 - 0.045 * Math.abs(i)), 0.035, 10), 'leather')
    }
    if (racer) {
      tag(oval(back, hide, 0, h + 0.05, 0, 0.17, 0.132, 0.07, 14), 'leather')
    }
    for (const side of [-1, 1]) {
      const u = side * width * 0.53
      tag(box(back, racer ? 0xb44c2b : 0xc4a16c, u, h * 0.5, -0.095, 0.043, h * 0.72, 0.012), 'fabric')
      tag(box(back, trim, u, h * 0.38, -0.11, 0.054, 0.042, 0.013), metal)
      const pedal = group(cabin, x + side * 0.094, 0.09, -0.45)
      pedal.rotation.x = -0.4
      tag(rod(cabin, trim, 0.013, [x + side * 0.094, 0, -0.515], [x + side * 0.094, 0.09, -0.45]), metal)
      tag(box(pedal, frame, 0, 0, 0, 0.107, 0.16, 0.024), 'rubber')
      for (const y of [-0.04, 0, 0.04]) tag(box(pedal, trim, 0, y, 0.014, 0.088, 0.009, 0.005), metal)
    }
  }
  const sill = marine ? 0.3 : 0.45
  for (const side of [-1, 1]) {
    const x = side * (marine ? 0.578 : 0.35)
    tag(box(cabin, frame, x, sill / 2, -0.08, 0.065, sill, 0.78), 'iron')
    tag(box(cabin, hide, x, sill, -0.08, 0.083, 0.037, 0.77), 'leather')
    if (marine) {
      tag(rod(cabin, trim, 0.013, [x,0.29,-0.14], [x,0.29,0.08]), metal)
      tag(box(cabin, 0x315668, x, 0.18, 0, 0.095, 0.14, 0.4), 'fabric')
    }
  }
  const throttleX = marine ? 0 : -0.33
  const throttleY = marine ? 0.285 : racer ? 0.54 : 0.59
  tag(box(cabin, frame, throttleX, throttleY / 2, -0.35, 0.105, throttleY, 0.24), 'iron')
  for (const i of [-1, 1]) {
    const x = throttleX + 0.024 * i
    tag(box(cabin, trim, x, throttleY, -0.35, 0.024, 0.01, 0.192), metal)
    tag(rod(cabin, trim, 0.009, [x, throttleY, -0.35], [x, throttleY + 0.105, -0.35 + i * 0.05]), metal)
    tag(oval(cabin, i > 0 ? 0xbf3c21 : 0x1b2025, x, throttleY + 0.11, -0.35 + i * 0.05, 0.024, 0.024, 0.032, 10), 'lacquer')
  }
  // Close the space under the gauges without blocking the footwell.
  tag(box(cabin, frame, 0, marine ? 0.29 : 0.49, -0.648, marine ? 1.12 : 0.6, 0.31, 0.065), 'iron')
  for (const side of [-1, 1]) {
    const x = side * (marine ? 0.53 : 0.279)
    const high = marine ? 0.32 : 0.54
    tag(box(cabin, frame, x, high / 2, -0.635, 0.044, high, 0.087), 'iron')
    tag(rod(cabin, trim, 0.015, [x, high, -0.61], [side * (marine ? 0.578 : 0.35), sill, -0.38]), metal)
  }
  const column = group(plane, marine ? -0.25 : 0, marine ? 0.105 : 0.09, marine ? -1.408 : 0.276)
  column.name = 'control-column'
  const top = marine ? 0.325 : racer ? 0.494 : 0.562
  tag(tube(column, frame, 0, 0.053, 0, 0.033, 0.078, 0.106, 12), 'rubber')
  tag(rod(column, trim, 0.018, [0,0,0], [0,top,0]), metal)
  if (marine) {
    tag(rod(column, frame, 0.02, [-0.127,top,0], [0.127,top,0]), 'iron')
    for (const x of [-0.127, 0.127]) tag(rod(column, hide, 0.023, [x,top,0], [x,top+0.111,0]), 'leather')
  } else if (racer) {
    tag(rod(column, frame, 0.033, [0,top-0.036,0], [0,top+0.085,0.028]), 'rubber')
    tag(oval(column, 0xd34f29, 0, top+0.092, 0.028, 0.02, 0.015, 0.02, 8), 'lacquer')
  } else {
    tag(ring(column, hide, 0, top, 0, 0.078, 0.016, 8, 24), 'leather')
    tag(rod(column, trim, 0.012, [-0.078,top,0], [0.078,top,0]), metal)
  }
  bakeAircraft(column)
  return (controls?: ControlInputs) => {
    column.rotation.x = (controls?.liftCmd ?? 0) * 0.17
    column.rotation.z = -(controls?.steerCmd ?? 0) * 0.21
  }
}

// Static trim is baked into the fuselage, including the recessed dial sockets.
function dashboard(body: T.Group, id: AircraftId, y: number, z: number) {
  const vintage = id === 'biplane'
  const marine = id === 'seaplane'
  const width = marine ? 0.84 : 0.68
  const trim = vintage ? 0xe8b966 : marine ? 0xcad8dc : 0x82919b
  const finish = vintage ? 'brass' : 'steel'
  const paint = vintage ? 0x71371d : marine ? 0x215463 : 0x29343c
  tag(box(body, paint, 0, y - 0.015, z - 0.085, width, 0.22, 0.12), vintage ? 'wood' : 'iron', true)
  for (const x of [-0.195, 0, 0.195]) {
    tag(ring(body, 0x191c20, x, y, z - 0.013, 0.072, 0.014, 8, 36), 'rubber')
    tag(ring(body, trim, x, y, z - 0.006, 0.068, 0.007, 8, 36), finish)
  }
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.024)
    for (const dy of [-0.097, 0.067]) {
      tag(oval(body, trim, x, y + dy, z - 0.024, 0.007, 0.007, 0.004, 8), finish)
    }
    // Side-mounted switches on the wide marine console, knurled knobs on the narrow panels.
    const u = side * (marine ? 0.33 : 0.303)
    for (const dy of marine ? [-0.046, 0.022] : [-0.018]) {
      tag(ring(body, trim, u, y + dy, z - 0.021, 0.016, 0.004, 6, 16), finish)
      tag(rod(body, trim, 0.007, [u,y+dy,z-0.024], [u,y+dy+0.009,z+0.006]), finish)
      tag(oval(body, side < 0 ? 0xa8371d : 0xe8dabc, u, y+dy+0.009, z+0.006, 0.012, 0.012, 0.01, 10), 'lacquer')
    }
  }
}

function buildCockpitInstruments(plane: T.Group, id: AircraftId, panelY: number, panelFaceZ: number) {
  const updateNavigation = navigationDials(plane, id, panelY, panelFaceZ)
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

          float c = cos(uRoll), s = sin(uRoll);
          vec2 hp = vec2(vP.x * c - vP.y * s, vP.x * s + vP.y * c);
          float hY = hp.y + uPitch * 1.25;

          vec3 sky = mix(vec3(0.32, 0.67, 0.88), vec3(0.14, 0.43, 0.68), clamp(hY * 0.9, 0.0, 1.0));
          vec3 earth = mix(vec3(0.64, 0.39, 0.20), vec3(0.42, 0.23, 0.11), clamp(-hY * 0.9, 0.0, 1.0));
          vec3 col = hY >= 0.0 ? sky : earth;

          float horizLine = 1.0 - smoothstep(0.022, 0.04, abs(hY));
          col = mix(col, vec3(0.98, 0.97, 0.92), horizLine);

          float ax = abs(hp.x);
          float bar10 = (1.0 - smoothstep(0.015, 0.028, abs(abs(hY) - 0.22))) * step(ax, 0.22);
          float bar20 = (1.0 - smoothstep(0.015, 0.028, abs(abs(hY) - 0.44))) * step(ax, 0.36);
          float bar5  = (1.0 - smoothstep(0.012, 0.024, abs(abs(hY) - 0.11))) * step(ax, 0.11);
          float ladder = clamp(bar10 + bar20 + bar5, 0.0, 1.0) * (1.0 - smoothstep(0.72, 0.86, r));
          col = mix(col, vec3(0.96, 0.96, 0.92), ladder * 0.9);

          if (vP.y > 0.25 && r > 0.82 && r < 0.96) {
            float ang = atan(vP.x, vP.y);
            float d0 = abs(ang);
            float d15 = abs(abs(ang) - 0.2618);
            float d30 = abs(abs(ang) - 0.5236);
            float d45 = abs(abs(ang) - 0.7854);
            float tick = step(d0, 0.045) + step(d15, 0.026) + step(d30, 0.032) + step(d45, 0.026);
            if (tick > 0.5) col = mix(col, vec3(1.0, 0.95, 0.8), 0.9);
          }

          float ptrY = hp.y - 0.76;
          if (ptrY > 0.0 && ptrY < 0.14 && abs(hp.x) < (0.14 - ptrY) * 0.7) {
            col = vec3(1.0, 0.72, 0.2);
          }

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

          float rimShade = smoothstep(0.84, 1.0, r);
          col *= 1.0 - rimShade * 0.32;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  )
  horizonDisc.name = 'attitude'
  horizonDisc.position.set(0, panelY, panelFaceZ)
  plane.add(horizonDisc)
  return { updateNavigation, horizonUniforms }
}

function buildPilot(plane: T.Group, yOff: number, zOff: number, scarfColor: number, withScarf: boolean) {
  const helmet = 0x62301f,
    jacket = 0x452b20,
    shearling = 0xe8d9be,
    brass = 0xe4a046
  const pilot = group(plane, 0, yOff, zOff)
  // Aviator leather jacket & warm shearling fleece collar
  tag(oval(pilot, jacket, 0, 0.9, 0.74, 0.37, 0.4, 0.35, 16), 'leather')
  tag(oval(pilot, shearling, 0, 1.045, 0.72, 0.36, 0.11, 0.34, 16), 'fabric')
  // Smooth vintage leather flying helmet + flush stitched center seam + ear cups
  tag(oval(pilot, helmet, 0, 1.26, 0.68, 0.324, 0.32, 0.32, 20), 'leather')
  tag(oval(pilot, 0x3b1f15, 0, 1.266, 0.68, 0.042, 0.326, 0.326, 12), 'leather')
  tag(oval(pilot, 0x2d211d, 0, 1.286, 0.68, 0.338, 0.105, 0.34, 18), 'leather')
  for (const s of [-1, 1]) {
    tag(oval(pilot, brass, s * 0.146, 1.286, 0.405, 0.152, 0.132, 0.082, 16), 'brass')
    tag(oval(pilot, 0x2f5368, s * 0.146, 1.29, 0.358, 0.122, 0.102, 0.068, 16), 'steel')
    tag(oval(pilot, 0x37271f, s * 0.305, 1.22, 0.7, 0.068, 0.16, 0.142, 14), 'leather')
  }
  tag(oval(pilot, scarfColor, 0, 1.015, 0.714, 0.382, 0.105, 0.38, 16), 'fabric')
  bakeAircraft(pilot, 'leather')
  const scarfMat = new T.MeshStandardMaterial({ color: scarfColor, roughness: 0.62, metalness: 0.02 })
  const scarf = withScarf
    ? Array.from({ length: 11 }, (_, i) => {
        const m = new T.Mesh(new T.BoxGeometry(0.18 - i * 0.005, 0.046, 0.175), scarfMat)
        pilot.add(m)
        return m
      })
    : []
  return { pilot, scarf }
}

// ============================================================================
// Chapter 1 Signature Aircraft: 「晨曦号」 Classic Golden-Age Mail Biplane
// ============================================================================
export function biplane(): AircraftCraft {
  const plane = group(),
    body = group(plane)
  const ruby = 0xc32621,
    red = 0xe73824,
    ivory = 0xffedc4,
    iron = 0x26333a,
    steel = 0x9aa8b2,
    chrome = 0xc8d2d9,
    tire = 0x1f2125,
    brass = 0xe6a14a,
    wood = 0x6d3524,
    leather = 0x4b291a,
    navy = 0x184457

  // Smooth C1-continuous fuselage radius curve from nose cowl (-2.48) to tailcone (+4.46)
  function biRadius(z: number): number {
    if (z < -1.85) {
      const t = (z + 2.48) / 0.63
      return 0.73 + 0.08 * Math.sin(t * Math.PI * 0.5)
    }
    if (z < -0.18) {
      const t = (z + 1.85) / 1.67
      return 0.81 - 0.09 * (t * t * (3 - 2 * t))
    }
    const t = T.MathUtils.clamp((z + 0.18) / 4.64, 0, 1)
    return 0.72 * Math.pow(1 - t, 0.82) + 0.145 * t
  }

  // 1. Sculpted Smooth Monocoque Fuselage with Brushed Metal Cowl, Brass Rings & Satin Lacquer Skin
  fuselageBand(body, iron, 'iron', -2.48, -1.94, biRadius, 8, 32, true, false)
  // Rounded brass nose cowl lip & rear brass bulkhead collar
  const noseLip = ring(body, brass, 0, 0, -2.47, 0.725, 0.045, 12, 32)
  tag(noseLip, 'brass')
  const rearCollar = ring(body, brass, 0, 0, -1.91, 0.808, 0.036, 10, 32)
  tag(rearCollar, 'brass')
  // Forward cowling (brushed satin lacquer) & riveted side cooling louvers
  fuselageBand(body, red, 'lacquer', -1.91, -0.18, biRadius, 12, 32)
  openCockpit(body, ruby, biRadius, false)
  fuselageBand(body, ivory, 'lacquer', 1.84, 2.14, biRadius, 4, 32)
  fuselageBand(body, red, 'lacquer', 2.14, 2.36, biRadius, 3, 32)
  fuselageBand(body, ivory, 'lacquer', 2.36, 2.5, biRadius, 3, 32)
  fuselageBand(body, ruby, 'fabric', 2.5, 4.46, biRadius, 12, 32, false, true)
  tag(oval(body, ruby, 0, 0, 4.45, 0.155, 0.155, 0.19, 18), 'lacquer')

  // Forward cowling cooling louvers (7 sculpted side vents on each side) + brass fuel cap
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const lz = -1.68 + k * 0.155
      const r = biRadius(lz)
      const gill = box(body, iron, s * (r - 0.015), 0.12, lz, 0.04, 0.24, 0.032)
      gill.rotation.y = s * 0.14
      tag(gill, 'iron', true)
      const lip = box(body, steel, s * (r + 0.008), 0.12, lz - 0.014, 0.02, 0.24, 0.014)
      lip.rotation.y = s * 0.14
      tag(lip, 'steel', true)
    }
  }
  tag(tube(body, brass, 0, 0.79, -1.32, 0.068, 0.078, 0.055, 16), 'brass')

  // 2. Museum-Grade 9-Cylinder Exposed Radial Piston Engine + Swept Twin Exhaust Pipes
  const crankcase = oval(body, iron, 0, 0, -2.52, 0.36, 0.36, 0.26, 20)
  tag(crankcase, 'iron')
  const hubRing = ring(body, brass, 0, 0, -2.62, 0.22, 0.024, 10, 22)
  tag(hubRing, 'brass')
  const collectorRing = ring(body, iron, 0, 0, -2.35, 0.62, 0.048, 10, 28)
  tag(collectorRing, 'iron')
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    const ca = Math.cos(a),
      sa = Math.sin(a)
    const cyl = group(body, ca * 0.45, sa * 0.45, -2.5)
    cyl.rotation.z = a - Math.PI / 2
    // Cast iron barrel + 4 machined steel cooling fin discs + rocker cover head
    tag(tube(cyl, iron, 0, 0, 0, 0.092, 0.098, 0.34, 12), 'iron')
    for (const fy of [-0.09, -0.02, 0.05, 0.12]) {
      tag(tube(cyl, steel, 0, fy, 0, 0.124, 0.124, 0.022, 14), 'steel')
    }
    tag(oval(cyl, steel, 0, 0.19, 0, 0.095, 0.068, 0.11, 12), 'steel')
    // Twin gleaming brass pushrods along cylinder front
    for (const ps of [-0.042, 0.042]) {
      tag(tube(cyl, brass, ps, 0, -0.088, 0.013, 0.013, 0.32, 8), 'brass')
    }
    // Brass cowling fastener dome around cowl perimeter
    tag(oval(body, brass, ca * 0.785, sa * 0.785, -2.18, 0.036, 0.036, 0.036, 10), 'brass')
  }
  // Twin swept-back bronze-iron side exhaust pipes running cleanly along lower-mid fuselage flanks
  for (const s of [-1, 1]) {
    tag(taperRod(body, iron, 0.052, 0.044, [s * 0.65, -0.18, -2.32], [s * 0.84, -0.15, -1.78], 10), 'iron')
    tag(taperRod(body, iron, 0.044, 0.038, [s * 0.84, -0.15, -1.78], [s * 0.78, -0.16, 0.38], 10), 'iron')
    tag(ring(body, brass, s * 0.81, -0.155, -0.85, 0.048, 0.012, 8, 14), 'brass')
  }
  // Machined brass prop hub & bolt ring
  tag(oval(body, brass, 0, 0, -2.76, 0.29, 0.29, 0.31, 24), 'brass')
  for (let b = 0; b < 8; b++) {
    const ba = (b * tau) / 8
    tag(oval(body, chrome, Math.cos(ba) * 0.17, Math.sin(ba) * 0.17, -2.97, 0.022, 0.022, 0.024, 8), 'steel')
  }

  // 3. Sculpted Cambered Doped-Linen Wings with Recessed Aileron Bays (Stearman-authentic flush trailing edges!)
  const topY = 1.86
  const topZ = -1.06
  for (const top of [false, true]) {
    const y = top ? topY : -0.57,
      z = top ? topZ : -0.48,
      w = top ? 5.65 : 5.27
    const bayIn = top ? 2.6 : 2.54
    const bayOut = top ? 5.04 : 4.66
    const bayY = top ? -0.5 : -0.52 // recessed forward from trailing edge (-0.86)
    const wing = group(body, 0, y, z)
    const path = new T.Shape()
    if (top) {
      path.moveTo(-w + 0.65, -0.86)
      // Left recessed aileron bay
      path.lineTo(-bayOut, -0.86)
      path.lineTo(-bayOut, bayY)
      path.lineTo(-bayIn, bayY)
      path.lineTo(-bayIn, -0.86)
      // Classic semi-circular cockpit trailing-edge cutout
      path.lineTo(-1.18, -0.86)
      path.bezierCurveTo(-0.72, -0.86, -0.62, -0.28, 0, -0.28)
      path.bezierCurveTo(0.62, -0.28, 0.72, -0.86, 1.18, -0.86)
      // Right recessed aileron bay
      path.lineTo(bayIn, -0.86)
      path.lineTo(bayIn, bayY)
      path.lineTo(bayOut, bayY)
      path.lineTo(bayOut, -0.86)
      path.lineTo(w - 0.65, -0.86)
      path.bezierCurveTo(w + 0.24, -0.86, w + 0.24, 0.86, w - 0.65, 0.86)
      path.lineTo(-w + 0.65, 0.86)
      path.bezierCurveTo(-w - 0.24, 0.86, -w - 0.24, -0.86, -w + 0.65, -0.86)
    } else {
      path.moveTo(-w + 0.65, -0.86)
      path.lineTo(-bayOut, -0.86)
      path.lineTo(-bayOut, bayY)
      path.lineTo(-bayIn, bayY)
      path.lineTo(-bayIn, -0.86)
      path.lineTo(bayIn, -0.86)
      path.lineTo(bayIn, bayY)
      path.lineTo(bayOut, bayY)
      path.lineTo(bayOut, -0.86)
      path.lineTo(w - 0.65, -0.86)
      path.bezierCurveTo(w + 0.24, -0.86, w + 0.24, 0.86, w - 0.65, 0.86)
      path.lineTo(-w + 0.65, 0.86)
      path.bezierCurveTo(-w - 0.24, 0.86, -w - 0.24, -0.86, -w + 0.65, -0.86)
    }
    // Airfoil wedge taper: thick rounded leading edge (+0.86) -> sleek thin trailing edge (-0.86)
    addHorizontalPanel(wing, top ? red : ruby, 'fabric', path, 0.165, 0.048, [0.86, -0.86, 0.34])

    // Tight streamlined wing-root fairing tucked cleanly into the lower wing-fuselage crease
    if (!top) {
      for (const side of [-1, 1]) {
        tag(oval(wing, ruby, side * 0.56, 0.075, 0.02, 0.28, 0.135, 0.86, 16), 'lacquer')
      }
    } else {
      // Upper center gravity fuel tank cap
      tag(tube(wing, brass, 0, 0.088, -0.35, 0.065, 0.075, 0.036, 14), 'brass')
    }

    for (const side of [-1, 1]) {
      // Subtle paintable raised fabric rib tapes kept cleanly ahead of the recessed aileron bay
      const ribCol = top ? red : ruby
      for (let i = top ? 3 : 1; i <= 9; i++) {
        const rx = i * 0.52
        const inBay = rx > bayIn - 0.08 && rx < bayOut + 0.08
        const zCenter = inBay ? -0.18 : 0.0
        const ribHalfLen = inBay ? 0.58 : 0.74
        tag(oval(wing, ribCol, side * rx, 0.064, zCenter, 0.022, 0.01, ribHalfLen, 8), 'fabric')
      }
      if (top) {
        // Classic painted aviation roundel & crisp ivory racing stripes hugging the upper airfoil wedge slope
        for (const [i, c] of [ivory, navy, red].entries()) {
          const r = [0.56, 0.39, 0.21][i]
          const disc = tube(wing, c, side * 4.26, 0.068 + 0.004 * i, -0.16, r, r, 0.006, 36)
          disc.rotation.x = 0.032
          tag(disc, 'lacquer')
        }
        for (const [sx, sw] of [[3.16, 0.28], [2.89, 0.09]] as const) {
          const st = box(wing, ivory, side * sx, 0.068, -0.18, sw, 0.006, 1.28)
          st.rotation.x = 0.032
          tag(st, 'lacquer', true)
        }
      } else {
        // Protective curved ash-wood wingtip skid loops underneath lower wingtips
        const skid = ring(wing, wood, side * (w - 0.42), -0.13, 0.04, 0.13, 0.017, 8, 16)
        skid.rotation.y = Math.PI / 2
        tag(skid, 'wood')
      }
    }
  }

  // 4. Streamlined Struts with Brass Mount Ferrules & Tensioned Rigging Wires with Turnbuckles
  for (const s of [-1, 1]) {
    for (const dz of [-0.58, 0.58]) {
      const pBot = [s * 3.85, -0.52, -0.48 + dz]
      const pTop = [s * 4.02, topY - 0.04, topZ + dz]
      tag(rod(body, iron, 0.052, pBot, pTop), 'iron')
      // Polished brass strut socket collars at wing attach points
      tag(oval(body, brass, pBot[0], pBot[1] + 0.05, pBot[2], 0.072, 0.065, 0.072, 12), 'brass')
      tag(oval(body, brass, pTop[0], pTop[1] - 0.05, pTop[2], 0.072, 0.065, 0.072, 12), 'brass')

      const cBot = [s * 0.56, 0.34, -0.82 + dz * 0.85]
      const cTop = [s * 1.24, topY - 0.04, topZ + dz * 0.85]
      tag(rod(body, iron, 0.038, cBot, cTop), 'iron')
      tag(oval(body, brass, cTop[0], cTop[1] - 0.04, cTop[2], 0.058, 0.052, 0.058, 10), 'brass')

      // Bracing flying wires (brushed steel) + brass turnbuckle barrel at midpoint
      tag(rod(body, steel, 0.011, [s * 0.78, -0.47, -0.48 + dz], [s * 4, topY - 0.07, topZ + dz]), 'steel')
      tag(rod(body, steel, 0.011, [s * 3.85, -0.47, -0.48 + dz], [s * 1.24, topY - 0.07, topZ + dz]), 'steel')
      tag(oval(body, brass, s * 2.48, 0.66, -0.77 + dz, 0.034, 0.034, 0.034, 10), 'brass')

      // Main landing gear streamlined V-struts
      tag(taperRod(body, iron, 0.064, 0.052, [s * 0.47, -0.56, -0.85 + dz * 1.45], [s * 1.04, -1.46, -1.25], 10), 'iron')
    }
    tag(rod(body, steel, 0.014, [s * 3.85, -0.52, -1.06], [s * 4.02, topY - 0.04, topZ + 0.58]), 'steel')
    // Rounded balloon rubber wheels with brass rims & ruby dished hubcaps
    addVintageWheel(body, s * 1.06, -1.48, -1.25, 0.415, 0.125, tire, brass, ruby, chrome)
    // Bungee shock-cord wrap at axle/strut junction
    tag(oval(body, leather, s * 0.96, -1.47, -1.25, 0.085, 0.095, 0.11, 12), 'leather')
  }
  tag(rod(body, steel, 0.054, [-1.02, -1.48, -1.25], [1.02, -1.48, -1.25]), 'steel')
  // Tailwheel strut + rubber tailwheel
  tag(rod(body, iron, 0.038, [0, -0.12, 3.9], [0, -0.47, 4.2]), 'iron')
  const tailTread = ring(body, tire, 0, -0.46, 4.2, 0.12, 0.052, 10, 20)
  tailTread.rotation.y = Math.PI / 2
  tag(tailTread, 'rubber')

  // 5. Stearman-Style Co-Arc Rounded Horizontal Tailplane & Full Rounded Vertical Fin (wedge-tapered!)
  const biStabShape = new T.Shape()
  biStabShape.moveTo(-2.04, 0)
  biStabShape.lineTo(2.04, 0)
  biStabShape.bezierCurveTo(2.04, 0.34, 1.72, 0.7, 1.12, 0.82)
  biStabShape.lineTo(0.24, 0.94)
  biStabShape.lineTo(-0.24, 0.94)
  biStabShape.lineTo(-1.12, 0.82)
  biStabShape.bezierCurveTo(-1.72, 0.7, -2.04, 0.34, -2.04, 0)
  biStabShape.closePath()
  const biStab = addHorizontalPanel(body, red, 'fabric', biStabShape, 0.095, 0.022, [0.94, 0, 0.56])
  biStab.position.set(0, 0.06, 4.1)

  // Generous full-dome Stearman vertical fin (slices seamlessly into co-arc rudder at z=4.18)
  const biFinShape = new T.Shape()
  biFinShape.moveTo(-1.04, 0.04)
  biFinShape.bezierCurveTo(-0.82, 0.56, -0.44, 1.24, -0.02, 1.38)
  biFinShape.lineTo(0, 1.38)
  biFinShape.lineTo(0, 0.0)
  biFinShape.closePath()
  const biFin = addVerticalPanel(body, red, 'fabric', biFinShape, 0.1, 0.02, [-1.04, 0, 0.62])
  biFin.position.set(0, 0.06, 4.17)

  for (const s of [-1, 1]) {
    // Under-tailplane steel bracing struts
    tag(rod(body, iron, 0.018, [s * 0.18, -0.18, 3.68], [s * 1.14, 0.04, 3.74]), 'iron')
    // Centered roundel well inside generous Stearman fin
    tag(oval(body, ivory, s * 0.056, 0.64, 3.84, 0.011, 0.21, 0.21, 28), 'lacquer')
    tag(oval(body, navy, s * 0.066, 0.64, 3.84, 0.01, 0.145, 0.145, 28), 'lacquer')
    tag(oval(body, ruby, s * 0.075, 0.64, 3.84, 0.01, 0.076, 0.076, 24), 'lacquer')
  }

  // 6. Tufted Saddle-Leather Cockpit Rim, Mahogany Dashboard, Brass Windscreen & Controls
  const moveStick = flightDeck(plane, body, 'biplane')
  dashboard(body, 'biplane', 0.865, 0.0155)
  tag(oval(body, leather, 0, 0.965, -0.08, 0.35, 0.046, 0.112, 16), 'leather')
  // Faceted brass aero windscreen frame (center + angled winglet sides)
  for (const s of [-1, 1]) {
    tag(rod(body, brass, 0.013, [s * 0.31, 0.95, -0.08], [s * 0.27, 1.07, 0.01]), 'brass')
    tag(rod(body, brass, 0.012, [s * 0.31, 0.95, -0.08], [s * 0.39, 0.86, 0.09]), 'brass')
    tag(rod(body, brass, 0.011, [s * 0.27, 1.07, 0.01], [s * 0.39, 0.86, 0.09]), 'brass')
  }
  tag(rod(body, brass, 0.012, [-0.27, 1.07, 0.01], [0.27, 1.07, 0.01]), 'brass')

  const colors = bakeAircraft(body, 'lacquer').geometry.getAttribute('color')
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

  // Crisp Fresnel reflective wrap-around aero windscreen glass
  const glassMat = createGlassMaterial(0.16)
  const glassPane = new T.Mesh(new T.PlaneGeometry(0.56, 0.16), glassMat)
  glassPane.position.set(0, 1.01, -0.035)
  glassPane.rotation.x = -0.62
  plane.add(glassPane)

  const { updateNavigation, horizonUniforms } = buildCockpitInstruments(plane, 'biplane', 0.865, 0.0155)
  const { pilot, scarf } = buildPilot(plane, 0, 0, 0xffb325, true)

  // Sculpted laminated mahogany 2-blade carved propeller with flush brass tip sheathing
  const prop = group(plane, 0, 0, -2.65)
  const biMainGeo = buildPropBladeGeometry(1.94, 0.165, 0.046, 0.32, 0, 0.84)
  const biStripeGeo = buildPropBladeGeometry(1.94, 0.168, 0.048, 0.32, 0.84, 0.9)
  const biTipGeo = buildPropBladeGeometry(1.94, 0.168, 0.048, 0.32, 0.9, 1.0)
  for (const s of [-1, 1]) {
    const bGroup = group(prop)
    if (s < 0) bGroup.rotation.z = Math.PI
    tag(mesh(bGroup, biMainGeo.clone(), wood), 'wood')
    tag(mesh(bGroup, biStripeGeo.clone(), ivory), 'lacquer')
    tag(mesh(bGroup, biTipGeo.clone(), brass), 'brass')
  }
  biMainGeo.dispose()
  biStripeGeo.dispose()
  biTipGeo.dispose()
  tag(oval(prop, brass, 0, 0, 0, 0.21, 0.21, 0.14, 18), 'brass')
  bakeAircraft(prop, 'wood')

  const blur: T.Mesh = mesh(plane, new T.CircleGeometry(1.96, 48), ivory, 0, 0, -2.64)
  blur.material = new T.MeshBasicMaterial({
    color: ivory,
    transparent: true,
    opacity: 0.095,
    side: T.DoubleSide,
    depthWrite: false,
  })

  // 4-Surface Linked Embedded Biplane Ailerons (tucked flush inside recessed wing bays; authentic no-flap Stearman layout!)
  const upperAilerons = ([-1, 1] as const).map((s) => {
    const piv = group(plane, s * 3.82, topY, topZ + 0.52)
    addHorizontalPanel(piv, ruby, 'fabric', buildTaperedHingeShape(1.18, 0.34, 0.34, s), 0.072, 0.012, [0, -0.34, 0.22])
    tag(tube(piv, iron, 0, 0, 0, 0.022, 0.022, 2.34, 10), 'iron').rotation.z = Math.PI / 2
    tag(rod(piv, brass, 0.011, [-s * 0.55, 0.02, 0.07], [-s * 0.55, 0.12, 0.11]), 'brass')
    bakeAircraft(piv, 'fabric')
    return piv
  })
  const lowerAilerons = ([-1, 1] as const).map((s) => {
    const piv = group(plane, s * 3.6, -0.57, -0.48 + 0.54)
    addHorizontalPanel(piv, ruby, 'fabric', buildTaperedHingeShape(1.03, 0.32, 0.32, s), 0.068, 0.012, [0, -0.32, 0.22])
    tag(tube(piv, iron, 0, 0, 0, 0.02, 0.02, 2.04, 10), 'iron').rotation.z = Math.PI / 2
    bakeAircraft(piv, 'fabric')
    return piv
  })

  // Co-Arc Split Sculpted Elevators (outer arcs continue the exact horizontal stabilizer silhouette!)
  const elevator = group(plane, 0, 0.06, 4.13)
  for (const s of [-1, 1] as const) {
    addHorizontalPanel(elevator, ruby, 'fabric', buildCoArcElevatorShape(0.22, 2.04, 0.45, s), 0.056, 0.012, [0, -0.45, 0.18])
    tag(tube(elevator, iron, s * 1.12, 0, 0, 0.019, 0.019, 1.78, 10), 'iron').rotation.z = Math.PI / 2
    tag(rod(elevator, brass, 0.011, [s * 0.54, -0.02, 0.08], [s * 0.54, -0.12, 0.12]), 'brass')
  }
  bakeAircraft(elevator, 'fabric')

  // Co-Arc Full Rounded Stearman Rudder (smooth unbroken half-oval crown with fin, sharp trailing wedge!)
  const rudder = group(plane, 0, 0.06, 4.2)
  const biRudderShape = new T.Shape()
  biRudderShape.moveTo(0, -0.16)
  biRudderShape.lineTo(0.24, -0.15)
  biRudderShape.bezierCurveTo(0.54, -0.02, 0.62, 0.54, 0.54, 1.06)
  biRudderShape.bezierCurveTo(0.46, 1.38, 0.22, 1.46, 0, 1.38)
  biRudderShape.closePath()
  addVerticalPanel(rudder, ruby, 'fabric', biRudderShape, 0.064, 0.012, [0, 0.58, 0.18])
  tag(tube(rudder, iron, 0, 0.6, 0, 0.022, 0.022, 1.44, 10), 'iron')
  for (const s of [-1, 1]) {
    tag(rod(rudder, brass, 0.01, [0, 0.24, 0.09], [s * 0.12, 0.24, 0.13]), 'brass')
  }
  bakeAircraft(rudder, 'fabric')

  const controlPaintables = [...upperAilerons, ...lowerAilerons, elevator, rudder].map((g) =>
    collectPaintIndices(g.children[0] as T.Mesh, ruby),
  )
  // Authentic vintage biplane: zero inboard flaps (maxFlapRad = 0)
  const solver = createControlSolver(10, 43, 0)

  return {
    id: 'biplane',
    plane,
    cockpitEye: [0, 1.14, 0.61],
    cockpitLookY: 0.34,
    wingCamOffset: [6.45, 2.28, 1.28],
    smokeTips: [
      [-5.55, 1.88, -0.28],
      [5.55, 1.88, -0.28],
    ],
    controlReadout: solver.state,
    paint(palette = [ruby, red]) {
      panels.forEach((indices, j) => {
        const c = new T.Color(palette[j])
        for (const i of indices) colors.setXYZ(i, c.r, c.g, c.b)
      })
      colors.needsUpdate = true
      const c0 = new T.Color(palette[0])
      for (const { attr, indices } of controlPaintables) {
        for (const i of indices) attr.setXYZ(i, c0.r, c0.g, c0.b)
        attr.needsUpdate = true
      }
    },
    setCockpitView(inCockpit: boolean) {
      pilot.visible = !inCockpit
      glassMat.userData.uBaseAlpha.value = inCockpit ? 0.05 : 0.16
      glassMat.userData.uFresnelBoost.value = inCockpit ? 0.22 : 0.56
    },
    horizonUniforms,
    animate(
      t: number,
      propeller = t * 37,
      roll = 0,
      pitch = 0,
      speed = 23,
      yaw = 0,
      visualRoll = roll,
      controls?: ControlInputs,
    ) {
      prop.rotation.z = propeller
      const cs = solver.step(t, roll, pitch, speed, controls)
      upperAilerons[0].rotation.x = cs.leftAileron
      upperAilerons[1].rotation.x = cs.rightAileron
      lowerAilerons[0].rotation.x = cs.leftAileron
      lowerAilerons[1].rotation.x = cs.rightAileron
      elevator.rotation.x = cs.elevator
      rudder.rotation.y = cs.rudder
      moveStick(controls)
      updateNavigation(speed, yaw)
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
  const accent = MONOPLANE_DEFAULT_PALETTE[0],
    skin = MONOPLANE_DEFAULT_PALETTE[1],
    cream = 0xfff4dc,
    iron = 0x25323a,
    steel = 0x8e9da8,
    chrome = 0xcfd9e0,
    tire = 0x1f2125,
    brass = 0xdc9a42,
    leather = 0x4a291b,
    navy = 0x1a4256

  // Smooth C1-continuous streamlined 1930s racing monocoque radius curve (-2.80 nose lip to +4.68 tail)
  function monoRadius(z: number): number {
    if (z < -2.42) {
      const t = T.MathUtils.clamp((z + 2.8) / 0.38, 0, 1)
      return 0.63 + 0.17 * Math.sin(t * Math.PI * 0.5)
    }
    if (z < -1.9) {
      const t = (z + 2.42) / 0.52
      return 0.8 + 0.025 * Math.sin(t * Math.PI * 0.5)
    }
    if (z < -0.25) {
      const t = (z + 1.9) / 1.65
      return 0.825 - 0.075 * (t * t * (3 - 2 * t))
    }
    const t = T.MathUtils.clamp((z + 0.25) / 4.93, 0, 1)
    return 0.75 * Math.pow(1 - t, 0.88) + 0.135 * t
  }

  // 1. Sculpted Aerodynamic NACA Cowling + Recessed 9-Cylinder Radial Engine + Exhaust Stacks
  fuselageBand(body, accent, 'lacquer', -2.8, -1.94, monoRadius, 12, 36)
  // Rolled NACA intake ring + polished brass cowl bulkhead band
  tag(ring(body, accent, 0, 0, -2.79, 0.635, 0.048, 12, 36), 'lacquer')
  tag(ring(body, brass, 0, 0, -1.93, 0.822, 0.038, 12, 36), 'brass')
  // Sleek recessed trailing-edge engine cowl cooling louvers tucked neatly behind the brass ring
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    const louver = box(body, iron, Math.cos(a) * 0.818, Math.sin(a) * 0.818, -1.99, 0.115, 0.016, 0.11)
    louver.rotation.z = a + Math.PI / 2
    tag(louver, 'iron', true)
  }
  // Recessed dark engine baffle + crankcase + 9 finned radial cylinders + brass pushrods
  const baffle = tube(body, iron, 0, 0, -2.56, 0.57, 0.55, 0.34, 24)
  baffle.rotation.x = Math.PI / 2
  tag(baffle, 'iron')
  tag(oval(body, iron, 0, 0, -2.68, 0.28, 0.28, 0.22, 18), 'iron')
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    const cyl = group(body, Math.cos(a) * 0.43, Math.sin(a) * 0.43, -2.65)
    cyl.rotation.z = a - Math.PI / 2
    tag(tube(cyl, iron, 0, 0, 0, 0.086, 0.095, 0.32, 12), 'iron')
    for (const fy of [-0.07, 0.0, 0.07, 0.13]) {
      tag(tube(cyl, steel, 0, fy, 0, 0.115, 0.115, 0.02, 12), 'steel')
    }
    for (const ps of [-0.036, 0.036]) {
      tag(tube(cyl, brass, ps, 0, -0.075, 0.011, 0.011, 0.28, 8), 'brass')
    }
  }
  // Twin swept 3-port brushed-steel piston exhaust stacks tucked cleanly along lower cowl flanks
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      tag(
        taperRod(
          body,
          steel,
          0.044,
          0.032,
          [s * 0.72, -0.28 + k * 0.068, -2.18 + k * 0.2],
          [s * 0.9, -0.32 + k * 0.068, -1.86 + k * 0.2],
          10,
        ),
        'steel',
      )
    }
  }
  // Under-chin oil cooler intake scoop with brass lip & dark radiator louver core
  tag(oval(body, accent, 0, -0.78, -2.28, 0.22, 0.175, 0.62, 18), 'lacquer')
  tag(oval(body, iron, 0, -0.78, -2.79, 0.165, 0.125, 0.08, 14), 'iron')
  for (let g = -1; g <= 1; g++) {
    tag(box(body, brass, 0, -0.78 + g * 0.048, -2.84, 0.28, 0.014, 0.025), 'brass', true)
  }

  // 2. Silky Smooth Riveted Teardrop Monocoque Fuselage + Dorsal Spine & Side Speed Spears
  openCockpit(body, skin, monoRadius, true)
  fuselageBand(body, accent, 'lacquer', 1.85, 2.08, monoRadius, 4, 36)
  fuselageBand(body, cream, 'lacquer', 2.08, 2.24, monoRadius, 3, 36)
  fuselageBand(body, skin, 'lacquer', 2.24, 4.68, monoRadius, 16, 36, false, true)
  tag(oval(body, skin, 0, 0, 4.66, 0.142, 0.142, 0.2, 18), 'lacquer')
  // Smooth dorsal headrest & turtledeck spine flowing cleanly into vertical stabilizer fin
  tag(taperRod(body, skin, 0.37, 0.105, [0, 0.62, 1.38], [0, 0.26, 4.28], 18), 'lacquer')
  tag(oval(body, leather, 0, 0.85, 1.24, 0.19, 0.18, 0.14, 14), 'leather')
  // Sleek side speed-spear stripes with polished brass pinstripe accents
  for (const s of [-1, 1]) {
    tag(taperRod(body, accent, 0.105, 0.042, [s * 0.77, 0.05, -1.9], [s * 0.43, 0.02, 2.1], 12), 'lacquer')
    tag(taperRod(body, brass, 0.036, 0.016, [s * 0.79, 0.14, -1.9], [s * 0.45, 0.08, 2.1], 10), 'brass')
  }
  // Slender dorsal radio mast behind cockpit
  tag(taperRod(body, chrome, 0.018, 0.01, [0, 0.56, 2.55], [0, 1.06, 2.66], 8), 'steel')

  // 3. Cantilever Elliptical Low Monoplane Wings with Recessed Outboard Aileron Bays & Smooth Unbroken Inboard Skin
  //    (Authentic Spartan 7W / T-6 Texan layout: embedded flush outboard ailerons + under-wing split flaps!)
  const dihedral = 0.078
  const span = 5.35
  // Analytical elliptical trailing edge in wing Shape Y (+Y = leading -Z, -Y = trailing +Z)
  const monoTrailY = (xAbs: number) => -0.96 + 0.78 * Math.pow(T.MathUtils.clamp(xAbs / span, 0, 1), 2.0)
  const ailIn = 2.48
  const ailOut = 4.64
  const ailHingeInY = monoTrailY(ailIn) + 0.31
  const ailHingeOutY = monoTrailY(ailOut) + 0.23
  const ailSweep = Math.atan2(ailHingeOutY - ailHingeInY, ailOut - ailIn)
  const ailHingeLen = Math.hypot(ailOut - ailIn, ailHingeOutY - ailHingeInY)

  for (const s of [-1, 1]) {
    const wg = group(body, s * 0.55, -0.34, -0.78)
    wg.rotation.z = s * dihedral
    const pts: [number, number][] = []
    // Build right-wing CCW outline: root TE -> inboard TE -> recessed aileron bay -> outer TE -> elliptical tip -> LE -> root LE
    for (let i = 0; i <= 10; i++) {
      const x = (ailIn * i) / 10
      pts.push([x, monoTrailY(x)])
    }
    // Recessed straight aileron bay cut cleanly inward into trailing edge
    pts.push([ailIn, ailHingeInY])
    pts.push([ailOut, ailHingeOutY])
    pts.push([ailOut, monoTrailY(ailOut)])
    // Outer wingtip trailing curve -> rounded elliptical tip -> leading edge
    pts.push([5.02, monoTrailY(5.02)])
    pts.push([5.28, -0.06])
    pts.push([5.4, 0.14])
    pts.push([5.32, 0.38])
    pts.push([5.04, 0.56])
    pts.push([4.1, 0.76])
    pts.push([2.35, 0.91])
    pts.push([0, 0.96])

    const ordered = s > 0 ? pts : pts.slice().reverse().map(([x, y]) => [-x, y] as [number, number])
    const wShape = new T.Shape()
    wShape.moveTo(ordered[0][0], ordered[0][1])
    for (let i = 1; i < ordered.length; i++) wShape.lineTo(ordered[i][0], ordered[i][1])
    wShape.closePath()
    // Airfoil wedge taper: thick streamlined leading edge -> sleek thin trailing edge
    addHorizontalPanel(wg, skin, 'lacquer', wShape, 0.18, 0.052, [0.96, -0.96, 0.28])

    // Tight sculpted aerodynamic wing-root fillet blending cleanly into fuselage flanks
    tag(oval(wg, accent, s * 0.13, 0.072, 0.06, 0.34, 0.13, 0.96, 16), 'lacquer')
    tag(oval(wg, skin, s * 0.26, 0.052, 0.1, 0.34, 0.09, 0.84, 14), 'lacquer')

    // Wing racing bands & classic roundel hugging the wedge-tapered upper wing surface
    for (const [sx, sw, col, fin] of [
      [2.26, 0.32, accent, 'lacquer'],
      [1.98, 0.095, brass, 'brass'],
    ] as const) {
      const st = box(wg, col, s * sx, 0.069, -0.08, sw, 0.006, 1.52)
      st.rotation.x = 0.036
      tag(st, fin, true)
    }
    for (const [i, c] of [cream, navy, accent].entries()) {
      const r = [0.5, 0.34, 0.18][i]
      const disc = tube(wg, c, s * 3.72, 0.072 + 0.004 * i, -0.18, r, r, 0.006, 36)
      disc.rotation.x = 0.036
      tag(disc, 'lacquer')
    }
    // Recessed leading-edge chrome landing light housing + clear glass bezel
    const lamp = tube(wg, chrome, s * 1.92, 0.0, -0.92, 0.072, 0.072, 0.06, 16)
    lamp.rotation.x = Math.PI / 2
    tag(lamp, 'steel')
    tag(oval(wg, cream, s * 1.92, 0.0, -0.95, 0.056, 0.056, 0.022, 12), 'lacquer')
    // Dark recessed under-wing split-flap bay cavity (revealed cleanly when split flaps open downward!)
    const well = box(wg, iron, s * 1.44, -0.044, 0.68, 1.88, 0.012, 0.32)
    well.rotation.y = s * 0.065
    tag(well, 'iron', true)
    // Brass under-wing Pitot airspeed probe on left wing
    if (s < 0) {
      tag(rod(wg, chrome, 0.014, [-3.1, -0.06, -0.42], [-3.1, -0.22, -0.45]), 'steel')
      tag(taperRod(wg, brass, 0.016, 0.008, [-3.1, -0.22, -0.35], [-3.1, -0.22, -1.06], 8), 'brass')
    }
  }

  // 4. Sculpted 1930s Teardrop Aerodynamic Wheel Pants (Spats) + Fairing Struts + Tailwheel
  for (const s of [-1, 1]) {
    // Aerodynamic leg fairing + under-wing root cuff collar (kept cleanly beneath lower wing skin!)
    tag(taperRod(body, skin, 0.13, 0.095, [s * 1.48, -0.32, -1.22], [s * 1.62, -1.36, -1.28], 14), 'lacquer')
    tag(oval(body, accent, s * 1.49, -0.37, -1.22, 0.19, 0.11, 0.3, 14), 'lacquer')
    tag(taperRod(body, chrome, 0.05, 0.04, [s * 0.72, -0.44, -1.05], [s * 1.54, -1.16, -1.26], 10), 'steel')
    // Teardrop wheel pant fairing sculpted via smooth Lathe + brass flank dart + chrome hubcap
    const spat = group(body, s * 1.64, -1.42, -1.28)
    const spatR = (z: number) => {
      const u = T.MathUtils.clamp((z + 0.82) / 1.84, 0, 1)
      return 0.265 * Math.sin(Math.pow(u, 0.65) * Math.PI)
    }
    const spatMesh = fuselageBand(spat, accent, 'lacquer', -0.82, 1.02, spatR, 14, 24, true, true)
    spatMesh.scale.set(0.92, 1.32, 1.0)
    spatMesh.position.y = 0.08
    tag(oval(spat, brass, 0, 0.08, 0.12, 0.255, 0.048, 0.82, 16), 'brass')
    tag(oval(spat, chrome, s * 0.23, -0.02, -0.06, 0.045, 0.11, 0.11, 14), 'steel')
    // Rounded protruding lower rubber tire
    const spatTread = ring(spat, tire, 0, -0.14, -0.06, 0.235, 0.108, 12, 24)
    spatTread.rotation.y = Math.PI / 2
    tag(spatTread, 'rubber')
  }
  tag(rod(body, iron, 0.04, [0, -0.1, 4.1], [0, -0.46, 4.38]), 'iron')
  const monoTailTread = ring(body, tire, 0, -0.46, 4.38, 0.11, 0.048, 10, 20)
  monoTailTread.rotation.y = Math.PI / 2
  tag(monoTailTread, 'rubber')

  // 5. Spartan 7W-Inspired Co-Arc Elliptical Tailplane & Full Rounded Vertical Fin (wedge-tapered!)
  const monoStabShape = new T.Shape()
  monoStabShape.moveTo(-2.22, 0)
  monoStabShape.lineTo(2.22, 0)
  monoStabShape.bezierCurveTo(2.22, 0.34, 1.86, 0.72, 1.22, 0.84)
  monoStabShape.lineTo(0.22, 0.96)
  monoStabShape.lineTo(-0.22, 0.96)
  monoStabShape.lineTo(-1.22, 0.84)
  monoStabShape.bezierCurveTo(-1.86, 0.72, -2.22, 0.34, -2.22, 0)
  monoStabShape.closePath()
  const monoStab = addHorizontalPanel(body, skin, 'lacquer', monoStabShape, 0.09, 0.022, [0.96, 0, 0.54])
  monoStab.position.set(0, 0.08, 4.26)

  // Generous full-dome Spartan/T-6 vertical fin slicing seamlessly into co-arc rudder at z=4.33
  const monoFinShape = new T.Shape()
  monoFinShape.moveTo(-1.16, 0.04)
  monoFinShape.bezierCurveTo(-0.88, 0.58, -0.46, 1.28, -0.02, 1.44)
  monoFinShape.lineTo(0, 1.44)
  monoFinShape.lineTo(0, 0.0)
  monoFinShape.closePath()
  const monoFin = addVerticalPanel(body, skin, 'lacquer', monoFinShape, 0.094, 0.02, [-1.16, 0, 0.6])
  monoFin.position.set(0, 0.08, 4.32)

  for (const s of [-1, 1]) {
    // Centered roundel well inside generous rounded vertical fin
    tag(oval(body, cream, s * 0.052, 0.66, 3.96, 0.011, 0.21, 0.21, 24), 'lacquer')
    tag(oval(body, navy, s * 0.062, 0.66, 3.96, 0.01, 0.145, 0.145, 24), 'lacquer')
    tag(oval(body, accent, s * 0.071, 0.66, 3.96, 0.01, 0.075, 0.075, 20), 'lacquer')
  }

  // 6. Leather Cockpit Coaming, Gunmetal 3-Gauge Panel & Framed Canopy Arch
  const moveStick = flightDeck(plane, body, 'monoplane')
  dashboard(body, 'monoplane', 0.795, -0.0445)
  tag(oval(body, leather, 0, 0.895, -0.14, 0.35, 0.045, 0.11, 16), 'leather')
  // Curved brushed-steel & brass teardrop canopy bows hugging the glass bubble contour
  // (Front arch sits cleanly ABOVE cockpit eye height y=1.06 for an unobstructed forward horizon!)
  function addCanopyArch(zPos: number, color: number, finish: AircraftFinish, tubeR = 0.014) {
    const dz = (zPos - 0.62) / 1.06
    const k = Math.sqrt(Math.max(0.05, 1 - dz * dz))
    const rx = 0.462 * k,
      ry = 0.762 * k
    const pts: T.Vector3[] = []
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI
      pts.push(new T.Vector3(Math.cos(a) * rx, 0.6 + Math.sin(a) * ry, zPos))
    }
    const curve = new T.CatmullRomCurve3(pts)
    tag(mesh(body, new T.TubeGeometry(curve, 18, tubeR, 8, false), color), finish)
  }
  addCanopyArch(0.18, brass, 'brass', 0.013) // curved front windscreen bow (peak y ≈ 1.30, well above pilot eyes!)
  addCanopyArch(0.76, steel, 'steel', 0.014) // curved center sliding-canopy hoop
  for (const s of [-1, 1]) {
    // Sleek lower sill brass rail + curved upper side longeron hugging the bubble
    tag(rod(body, brass, 0.013, [s * 0.44, 0.61, -0.08], [s * 0.4, 0.62, 1.56]), 'brass')
    const sidePts = [
      new T.Vector3(s * 0.36, 0.9, -0.02),
      new T.Vector3(s * 0.39, 1.04, 0.18),
      new T.Vector3(s * 0.39, 1.08, 0.76),
      new T.Vector3(s * 0.33, 0.88, 1.32),
    ]
    tag(mesh(body, new T.TubeGeometry(new T.CatmullRomCurve3(sidePts), 14, 0.011, 8, false), steel), 'steel')
  }

  const colors = bakeAircraft(body, 'lacquer').geometry.getAttribute('color')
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

  // Crisp Fresnel-reflective teardrop glass bubble canopy (ample headroom above pilot helmet)
  const canopyMat = createGlassMaterial(0.18)
  const canopyGlass = new T.Mesh(new T.SphereGeometry(1, 28, 18, 0, tau, 0, Math.PI * 0.54), canopyMat)
  canopyGlass.scale.set(0.46, 0.76, 1.06)
  canopyGlass.position.set(0, 0.6, 0.62)
  plane.add(canopyGlass)

  const { updateNavigation, horizonUniforms } = buildCockpitInstruments(plane, 'monoplane', 0.795, -0.0445)
  const { pilot } = buildPilot(plane, -0.33, 0.02, 0xd96b27, false)

  // Pointed Ogive Polished Brass Spinner Cone + 3-Blade Twisted Brushed-Metal Constant-Speed Propeller
  const prop = group(plane, 0, 0, -2.86)
  const spinnerR = (z: number) => {
    const u = T.MathUtils.clamp((z + 0.56) / 0.62, 0, 1)
    return 0.35 * Math.pow(u, 0.58)
  }
  fuselageBand(prop, brass, 'brass', -0.56, 0.06, spinnerR, 12, 28, true, true)
  const backplate = tube(prop, chrome, 0, 0, 0.05, 0.365, 0.365, 0.035, 24)
  backplate.rotation.x = Math.PI / 2
  tag(backplate, 'steel')

  const monoMainGeo = buildPropBladeGeometry(1.9, 0.155, 0.038, 0.36, 0, 0.83)
  const monoStripeGeo = buildPropBladeGeometry(1.9, 0.157, 0.04, 0.36, 0.83, 0.89)
  const monoTipGeo = buildPropBladeGeometry(1.9, 0.157, 0.04, 0.36, 0.89, 1.0)
  for (let b = 0; b < 3; b++) {
    const blade = group(prop)
    blade.rotation.z = (b * tau) / 3
    // Blade root cuff + flush sculpted gunmetal airfoil blade + cream & brass safety tip bands
    tag(tube(blade, chrome, 0, 0.31, 0, 0.06, 0.07, 0.16, 12), 'steel')
    tag(mesh(blade, monoMainGeo.clone(), iron), 'iron')
    tag(mesh(blade, monoStripeGeo.clone(), cream), 'lacquer')
    tag(mesh(blade, monoTipGeo.clone(), brass), 'brass')
  }
  monoMainGeo.dispose()
  monoStripeGeo.dispose()
  monoTipGeo.dispose()
  bakeAircraft(prop, 'steel')

  const blur: T.Mesh = mesh(plane, new T.CircleGeometry(1.92, 48), cream, 0, 0, -2.84)
  blur.material = new T.MeshBasicMaterial({
    color: cream,
    transparent: true,
    opacity: 0.095,
    side: T.DoubleSide,
    depthWrite: false,
  })

  // Animated control surfaces:
  // 1) Embedded flush outboard elliptical ailerons sitting inside recessed wing bays
  // 2) Authentic 1930s under-wing Split Flaps (T-6 Texan / Spitfire style: completely flush underneath when retracted,
  //    hinging cleanly down from the lower wing surface at slow speeds while upper wing stays seamless!)
  // 3) Co-arc split elliptical elevators & co-arc full-dome rudder
  const wingFrame = ([-1, 1] as const).map((s) => {
    const wf = group(plane, s * 0.55, -0.34, -0.78)
    wf.rotation.z = s * dihedral
    return wf
  })

  // Outboard embedded elliptical ailerons filling the exact recessed bays flush with monoTrailY(x)
  const ailerons = ([-1, 1] as const).map((s, idx) => {
    const midX = (ailIn + ailOut) * 0.5
    const midZ = -(ailHingeInY + ailHingeOutY) * 0.5
    const holder = group(wingFrame[idx], s * midX, 0.0, midZ)
    holder.rotation.y = s * ailSweep
    const piv = group(holder)
    addHorizontalPanel(
      piv,
      accent,
      'lacquer',
      buildTaperedHingeShape(ailHingeLen * 0.49, 0.3, 0.22, s),
      0.068,
      0.011,
      [0, -0.3, 0.2],
    )
    tag(tube(piv, iron, 0, 0, 0, 0.018, 0.018, ailHingeLen * 0.96, 10), 'iron').rotation.z = Math.PI / 2
    bakeAircraft(piv, 'lacquer')
    return piv
  })

  // Authentic Under-Wing Split Flaps: tucked flush under inboard wing belly (y=-0.056) when retracted,
  // hinged forward along z=+0.52 so opening downward (+rot.x up to 48°) exposes crisp structural stiffener ribs!
  const monoFlaps = ([-1, 1] as const).map((s, idx) => {
    const holder = group(wingFrame[idx], s * 1.44, -0.056, 0.52)
    holder.rotation.y = s * 0.065
    const piv = group(holder)
    addHorizontalPanel(piv, accent, 'lacquer', buildTaperedHingeShape(0.94, 0.34, 0.31, s), 0.022, 0.006, [0, -0.34, 0.55])
    // Internal sheet-metal structural stiffener ribs visible inside the split flap when deployed
    for (const rx of [-0.66, -0.22, 0.22, 0.66]) {
      tag(box(piv, steel, rx, 0.014, 0.16, 0.018, 0.014, 0.26), 'steel', true)
    }
    bakeAircraft(piv, 'lacquer')
    return piv
  })

  // Co-Arc Split Elliptical Elevators (outer tips continue exact horizontal stabilizer curve!)
  const elevator = group(plane, 0, 0.08, 4.29)
  for (const s of [-1, 1] as const) {
    addHorizontalPanel(elevator, accent, 'lacquer', buildCoArcElevatorShape(0.2, 2.22, 0.46, s), 0.052, 0.011, [0, -0.46, 0.18])
    tag(tube(elevator, iron, s * 1.18, 0, 0, 0.018, 0.018, 1.94, 10), 'iron').rotation.z = Math.PI / 2
    tag(rod(elevator, brass, 0.01, [s * 0.56, -0.02, 0.08], [s * 0.56, -0.11, 0.12]), 'brass')
  }
  bakeAircraft(elevator, 'lacquer')

  // Co-Arc Full Rounded Spartan/T-6 Rudder (unbroken crown dome with fin, sharp tapered trailing wedge!)
  const rudder = group(plane, 0, 0.08, 4.35)
  const monoRudderShape = new T.Shape()
  monoRudderShape.moveTo(0, -0.15)
  monoRudderShape.lineTo(0.26, -0.13)
  monoRudderShape.bezierCurveTo(0.54, 0.02, 0.6, 0.58, 0.5, 1.14)
  monoRudderShape.bezierCurveTo(0.42, 1.44, 0.2, 1.52, 0, 1.44)
  monoRudderShape.closePath()
  addVerticalPanel(rudder, accent, 'lacquer', monoRudderShape, 0.06, 0.011, [0, 0.56, 0.18])
  tag(tube(rudder, iron, 0, 0.64, 0, 0.02, 0.02, 1.5, 10), 'iron')
  for (const s of [-1, 1]) {
    tag(rod(rudder, brass, 0.01, [0, 0.26, 0.09], [s * 0.11, 0.26, 0.13]), 'brass')
  }
  bakeAircraft(rudder, 'lacquer')

  const controlPaintables = [
    ...ailerons,
    ...monoFlaps,
    elevator,
    rudder,
  ].map((g) => collectPaintIndices(g.children[0] as T.Mesh, accent))
  // Authentic split-flap travel up to ~48° (0.84 rad) at low approach speeds
  const solver = createControlSolver(11, 54, 0.84)

  // Suppress unused helper warning if tagTree is reserved for future attachments
  void tagTree

  return {
    id: 'monoplane',
    plane,
    cockpitEye: [0, 1.06, 0.55],
    cockpitLookY: 0.36,
    wingCamOffset: [6.85, 1.35, 1.4],
    smokeTips: [
      [-5.82, 0.08, -0.62],
      [5.82, 0.08, -0.62],
    ],
    controlReadout: solver.state,
    paint(palette = MONOPLANE_DEFAULT_PALETTE) {
      panels.forEach((indices, j) => {
        const c = new T.Color(palette[j])
        for (const i of indices) colors.setXYZ(i, c.r, c.g, c.b)
      })
      colors.needsUpdate = true
      const c0 = new T.Color(palette[0])
      for (const { attr, indices } of controlPaintables) {
        for (const i of indices) attr.setXYZ(i, c0.r, c0.g, c0.b)
        attr.needsUpdate = true
      }
    },
    setCockpitView(inCockpit: boolean) {
      pilot.visible = !inCockpit
      canopyMat.userData.uBaseAlpha.value = inCockpit ? 0.035 : 0.18
      canopyMat.userData.uFresnelBoost.value = inCockpit ? 0.18 : 0.56
    },
    horizonUniforms,
    animate(
      t: number,
      propeller = t * 46,
      roll = 0,
      pitch = 0,
      speed = 28,
      yaw = 0,
      visualRoll = roll,
      controls?: ControlInputs,
    ) {
      prop.rotation.z = propeller
      const cs = solver.step(t, roll, pitch, speed, controls)
      ailerons[0].rotation.x = cs.leftAileron
      ailerons[1].rotation.x = cs.rightAileron
      // Under-wing Split Flaps: hinge purely downward from the lower wing belly (flush when retracted!)
      monoFlaps[0].rotation.x = cs.flap
      monoFlaps[1].rotation.x = cs.flap
      elevator.rotation.x = cs.elevator
      rudder.rotation.y = cs.rudder
      moveStick(controls)
      updateNavigation(speed, yaw)
      horizonUniforms.uRoll.value = visualRoll
      horizonUniforms.uPitch.value = pitch
    },
  }
}

// ============================================================================
// Aircraft 3: 「海燕号」Volmer VJ-22 Sportsman Vintage Small Seaplane
// Inspired by docs/references/gen_volmer_vj22_turnaround_sheet.jpg:
// - Warm ivory-white hull/wings/pod with crimson-red bow cap & cheatline stripe
// - Sculpted slate-grey V-bottom boat hull with crisp mid-hull takeoff step
// - Angular multi-pane 2-seat cabin with cockpit gauges & pilot
// - Strut-braced high monoplane wing (11.1m span) with wingtip stabilizing floats
// - Overhead teardrop tractor engine nacelle on V-struts w/ 2-blade metal prop
// - Braced cruciform tail with animated rudder & split elevators
// ============================================================================
export const SEAPLANE_DEFAULT_PALETTE: [number, number] = [0xc63226, 0xf3ecd8]

export function seaplane(): AircraftCraft {
  const plane = group()
  plane.name = 'seaplane'
  const body = group(plane)

  const [accent, skin] = SEAPLANE_DEFAULT_PALETTE
  const hullBottom = 0x5c6872
  const darkMetal = 0x2c363f
  const chrome = 0xcad4dc
  const brass = 0xd69f42
  const cream = 0xfff3dc
  const interior = 0x332b24
  const seatLeather = 0x6b4128

  // Sections run bow to stern. Keep the planing step sharp by placing two frames
  // at almost the same station. Both the paint bands and the chine follow the beam.
  type Section = [z: number, beam: number, keel: number, chine: number, stripe: number, crown: number]
  function hull(parent: T.Group, frames: Section[], main: boolean) {
    for (const sign of [-1, 1]) {
      const rows = frames.map(([z, w, k, c, stripe, top]) => {
        const band = main ? Math.min(0.126, (top - c) * 0.36) : 0
        return [
          [0, k, z], [sign*w*0.64, k+(c-k)*0.52, z], [sign*w*0.985,c,z],
          [sign*w, stripe, z], [sign*w, stripe+band*0.72,z],
          [sign*w*0.998,stripe+band*0.86,z], [sign*w*(main ? 0.996 : 1),stripe+band,z],
          [sign*w*0.96, top-(top-stripe-band)*0.24,z], [sign*w*0.77,top-0.012,z], [0,top,z],
        ]
      })
      const strips = new Map<number, number[]>()
      const add = (color: number, a: number[], b: number[], c: number[]) => {
        if (!strips.has(color)) strips.set(color, [])
        const vertices = strips.get(color)!
        if (sign > 0) vertices.push(...a,...b,...c)
        else vertices.push(...a,...c,...b)
      }
      rows.forEach((row, i) => {
        if (i === 0 || i === rows.length-1) {
          for (let j = 1; j < row.length-1; j++) {
            if (!main && j >= 3 && j <= 5) continue
            add(main && !i ? accent : skin, row[0],row[i ? j : j+1],row[i ? j+1 : j])
          }
        }
        if (!i) return
        const prev = rows[i-1], z = frames[i][0]
        for (let j = 0; j < row.length-1; j++) {
          if (!main && j >= 3 && j <= 5) continue
          if (main && j >= 7 && z > -1.8 && z <= -0.48) continue
          const color = j < 2 ? hullBottom : !main ? skin :
            z <= -3.13 || j === 3 || j === 5 ? accent :
            j >= 7 && (z <= -2.28 || z >= 0.88) ? 0xa9b0b2 : skin
          add(color, prev[j],prev[j+1],row[j])
          add(color, row[j],prev[j+1],row[j+1])
        }
      })
      for (const [color, vertices] of strips) {
        const geo = new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
        tag(mesh(parent,geo,color),'lacquer')
      }
    }
  }
  hull(body, [
    [-3.36,0.014,0.005,0.022,0.035,0.094],[-3.31,0.115,-0.056,-0.015,0.055,0.164],
    [-3.13,0.286,-0.21,-0.072,0.094,0.25],[-2.86,0.46,-0.39,-0.19,0.118,0.32],
    [-2.55,0.582,-0.54,-0.29,0.135,0.39],[-2.28,0.66,-0.62,-0.36,0.139,0.43],
    [-1.8,0.715,-0.71,-0.46,0.14,0.44],[-1.2,0.73,-0.773,-0.52,0.14,0.44],
    [-0.48,0.718,-0.79,-0.55,0.14,0.44],[-0.19,0.692,-0.79,-0.56,0.14,0.44],
    [-0.185,0.692,-0.62,-0.45,0.14,0.44],[0.18,0.632,-0.55,-0.4,0.14,0.45],
    [0.88,0.495,-0.424,-0.31,0.15,0.53],[1.42,0.39,-0.33,-0.23,0.16,0.45],
    [2.4,0.26,-0.15,-0.064,0.175,0.425],[3.3,0.16,0.012,0.075,0.19,0.446],
    [3.92,0.086,0.105,0.135,0.205,0.46],
  ],true)

  for (const side of [-1, 1]) {
    tag(box(body, interior, side * 0.644, 0.235, -1.14, 0.1, 0.35, 1.32), 'leather')
  }
  for (const z of [-1.8, -0.48]) tag(box(body, interior, 0, 0.265, z, 1.36, 0.35, 0.032), 'leather')
  // 2. Angular Panoramic 2-Seat Cabin, Marine Dashboard & Leather Coaming
  const moveStick = flightDeck(plane, body, 'seaplane')
  tag(box(body, interior, 0, 0.05, -1.14, 1.24, 0.08, 1.32), 'leather', true)
  const panelZ = -1.775
  dashboard(body, 'seaplane', 0.575, panelZ + 0.086)
  tag(oval(body, seatLeather, 0, 0.675, panelZ, 0.44, 0.04, 0.095, 16), 'leather')
  // Split windshield, two side lights and the sloping rear fairing use common seams.
  const canopyMat = createGlassMaterial(0.48)
  canopyMat.color.setHex(0x648395)
  function pane(points: number[][], glass = true) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    geo.setIndex(points.some(p => p[0] < 0) ? [0,2,1,0,3,2] : [0,1,2,0,2,3])
    geo.computeVertexNormals()
    if (glass) plane.add(new T.Mesh(geo,canopyMat))
    else tag(mesh(body,geo,skin),'lacquer')
  }
  for (const s of [-1,1]) {
    const sill = [s*0.634,0.408,-2.28], brow = [s*0.56,0.962,-1.57]
    const front = [0,0.43,-2.28], roof = [0,1.02,-1.59]
    const belt = [s*0.69,0.409,-1.57], middle = [s*0.681,0.409,-0.9]
    const pillar = [s*0.584,0.98,-0.9], rear = [s*0.67,0.409,-0.46]
    const back = [s*0.56,0.98,-0.46], ridge = [0,1.04,-0.46]
    pane([front,roof,brow,sill])
    pane([sill,brow,pillar,middle])
    pane([middle,pillar,back,rear])
    pane([roof,ridge,back,brow],false)
    pane([rear,back,[s*0.42,0.53,0.88],[s*0.475,0.41,0.88]],false)
    pane([back,ridge,[0,0.53,0.88],[s*0.42,0.53,0.88]],false)
    pane([rear,back,ridge,[0,0.41,-0.46]],false)
    for (const [a,b] of [[front,sill],[sill,brow],[brow,roof],[brow,pillar],[pillar,back],
      [belt,brow],[middle,pillar],[rear,back],[sill,belt],[belt,middle],[middle,rear]]) {
      tag(rod(body,chrome,0.027,a,b),'steel')
    }
    tag(rod(body,skin,0.048,back,[s*0.42,0.51,0.88]),'lacquer')
  }
  const divider = tag(rod(plane,chrome,0.018,[0,0.43,-2.28],[0,1.02,-1.59]),'steel')
  const dihedral = 0.036
  const wingChord = 1.65
  const halfSpan = 5.55
  const wingY = 1.025
  const wingZ = 0.09
  const ailIn = 2.95,
    ailOut = 4.96
  const flapIn = 0.72,
    flapOut = 2.68

  for (const s of [-1, 1] as const) {
    const wf = group(body, 0, wingY, wingZ)
    wf.rotation.z = s * dihedral
    const wShape = new T.Shape()
    const tipR = 0.58
    // Planform (+Y forward -> -Z forward after rotation.x = -PI/2)
    if (s > 0) {
      wShape.moveTo(0, wingChord * 0.5)
      wShape.lineTo(halfSpan - tipR, wingChord * 0.5)
      wShape.quadraticCurveTo(halfSpan, wingChord * 0.5, halfSpan, 0)
      wShape.quadraticCurveTo(halfSpan, -wingChord * 0.5, halfSpan - tipR, -wingChord * 0.5)
      wShape.lineTo(ailOut, -wingChord * 0.5)
      wShape.lineTo(ailOut, -wingChord * 0.24)
      wShape.lineTo(ailIn, -wingChord * 0.24)
      wShape.lineTo(ailIn, -wingChord * 0.5)
      wShape.lineTo(flapOut, -wingChord * 0.5)
      wShape.lineTo(flapOut, -wingChord * 0.24)
      wShape.lineTo(flapIn, -wingChord * 0.24)
      wShape.lineTo(flapIn, -wingChord * 0.5)
      wShape.lineTo(0, -wingChord * 0.5)
    } else {
      wShape.moveTo(0, wingChord * 0.5)
      wShape.lineTo(0, -wingChord * 0.5)
      wShape.lineTo(-flapIn, -wingChord * 0.5)
      wShape.lineTo(-flapIn, -wingChord * 0.24)
      wShape.lineTo(-flapOut, -wingChord * 0.24)
      wShape.lineTo(-flapOut, -wingChord * 0.5)
      wShape.lineTo(-ailIn, -wingChord * 0.5)
      wShape.lineTo(-ailIn, -wingChord * 0.24)
      wShape.lineTo(-ailOut, -wingChord * 0.24)
      wShape.lineTo(-ailOut, -wingChord * 0.5)
      wShape.lineTo(-(halfSpan - tipR), -wingChord * 0.5)
      wShape.quadraticCurveTo(-halfSpan, -wingChord * 0.5, -halfSpan, 0)
      wShape.quadraticCurveTo(-halfSpan, wingChord * 0.5, -(halfSpan - tipR), wingChord * 0.5)
    }
    wShape.closePath()
    addHorizontalPanel(wf, skin, 'fabric', wShape, 0.145, 0.025, [wingChord * 0.5, -wingChord * 0.5, 0.3])

    // Subtle fabric-wing structural rib hint strips on upper wing
    for (let rx = 1.0; rx < halfSpan - 0.5; rx += 0.62) {
      tag(box(wf, skin, s * rx, 0.072, -0.08, 0.024, 0.012, wingChord * 0.68), 'fabric', true)
    }
    // Navigation light bead at wingtip
    tag(oval(wf, s < 0 ? 0xdc3628 : 0x26b462, s * (halfSpan - 0.05), 0.02, -0.18, 0.045, 0.045, 0.07, 8), 'lacquer')

    // The floats are narrow stepped boats, carried by two struts and crossed wires.
    const fx = s * 3.54, fy = -0.155, fz = wingZ
    const top = wingY + 3.37 * Math.sin(dihedral) - 0.04
    const float = group(body,fx,fy,fz)
    hull(float, [
      [-0.91,0.012,0.04,0.066,0.074,0.097],[-0.77,0.119,-0.074,0,0.08,0.161],
      [-0.45,0.211,-0.18,-0.085,0.086,0.207],[-0.1,0.23,-0.228,-0.111,0.086,0.221],
      [0.21,0.219,-0.229,-0.106,0.074,0.193],[0.22,0.219,-0.17,-0.065,0.074,0.192],
      [0.64,0.145,-0.08,-0.032,0.045,0.128],[0.89,0.049,-0.02,0.006,0.032,0.074],
    ],false)
    for (const j of [-1,1]) {
      const joint = [s*3.38,top,fz+j*0.39]
      tag(rod(body,hullBottom,0.036,[s*0.59,-0.365,fz+j*0.39],joint),'steel')
      tag(rod(body,hullBottom,0.033,[fx,fy+0.14,fz+j*0.33],joint),'steel')
      tag(rod(body,darkMetal,0.008,[fx,fy+0.14,fz-j*0.33],joint),'iron')
    }
    tag(rod(body,hullBottom,0.019,[s*2.08,0.47,fz-0.39],[s*2.08,wingY+0.065,fz-0.39]),'steel')
  }

  // Raised tractor engine with an open tubular cradle and paired cooling ducts.
  const podY = 2.055, podZ = 0.02
  const pod = group(body,0,podY,podZ)
  const profile = [[-0.65,0.205],[-0.61,0.251],[-0.49,0.292],[-0.25,0.322],
    [0.1,0.31],[0.34,0.253],[0.52,0.163],[0.63,0.061],[0.656,0.003]]
  tag(mesh(pod,new T.LatheGeometry(profile.map(([z,r])=>new T.Vector2(r,z)),32),skin),'lacquer').rotation.x = Math.PI/2
  tag(oval(pod,skin,0,0,-0.646,0.204,0.204,0.036,22),'lacquer')
  for (const s of [-1,1]) {
    tag(oval(pod,darkMetal,s*0.205,-0.012,-0.593,0.065,0.084,0.05,16),'iron')
    for (const j of [-1,1]) {
      tag(rod(body,hullBottom,0.042,[s*0.48,wingY,-0.44*j],[s*0.183,podY-0.19,-0.34*j]),'steel')
    }
    tag(rod(body,hullBottom,0.031,[s*0.48,wingY,-0.44],[s*0.183,podY-0.19,0.34]),'steel')
  }
  tag(ring(pod,hullBottom,0,0,-0.49,0.293,0.006,5,32),'steel')
  tag(ring(pod,hullBottom,0,0,0.1,0.311,0.006,5,32),'steel')
  tag(oval(pod,hullBottom,0,-0.265,0.04,0.146,0.14,0.265,12),'iron')

  const finShape = new T.Shape()
  finShape.moveTo(2.19,0.39)
  finShape.quadraticCurveTo(2.4,0.42,2.56,0.63)
  finShape.lineTo(3.64,1.77)
  finShape.quadraticCurveTo(3.75,1.9,3.92,1.88)
  finShape.lineTo(3.92,0.24)
  finShape.closePath()
  addVerticalPanel(body, skin, 'fabric', finShape, 0.09, 0.014, [2.19,3.92,0.6])

  // High-mounted horizontal stabilizer (y = 0.96, span ±1.72) + diagonal tail brace struts
  const hStabY = 0.96
  const hStabZ = 3.64
  for (const s of [-1, 1] as const) {
    const hs = new T.Shape()
    if (s > 0) {
      hs.moveTo(0, 0.59)
      hs.lineTo(1.52, 0.36)
      hs.quadraticCurveTo(1.72, 0.2, 1.72, 0)
      hs.lineTo(0, 0)
    } else {
      hs.moveTo(0, 0.59)
      hs.lineTo(0, 0)
      hs.lineTo(-1.72, 0)
      hs.quadraticCurveTo(-1.72, 0.2, -1.52, 0.36)
    }
    hs.closePath()
    const stGrp = group(body, 0, hStabY, hStabZ)
    addHorizontalPanel(stGrp, skin, 'fabric', hs, 0.068, 0.014, [0.42, 0, 0.38])
    tag(rod(body, darkMetal, 0.018, [s * 0.14, 0.42, 3.68], [s * 1.18, hStabY - 0.02, hStabZ - 0.08]), 'iron')
  }

  // Color-tag paintable regions & bake main fuselage/wings
  const colors = bakeAircraft(body, 'lacquer').geometry.getAttribute('color')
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

  const { updateNavigation, horizonUniforms } = buildCockpitInstruments(plane, 'seaplane', 0.575, panelZ + 0.086)
  const { pilot } = buildPilot(plane, 0, 0, 0xc63226, false)
  pilot.scale.setScalar(0.69)
  pilot.position.set(-0.25,-0.155,-1.48)

  // Overhead 2-Blade Twisted Tractor Propeller & Brushed-Metal Spinner
  const prop = group(plane, 0, podY, podZ - 0.714)
  const spR = (z: number) => {
    const u = T.MathUtils.clamp((z + 0.26) / 0.3, 0, 1)
    return 0.155 * Math.pow(u, 0.56)
  }
  fuselageBand(prop, chrome, 'steel', -0.26, 0.04, spR, 10, 22, true, true)
  const bp = tube(prop, brass, 0, 0, 0.04, 0.16, 0.16, 0.03, 20)
  bp.rotation.x = Math.PI / 2
  tag(bp, 'brass')

  const spMainGeo = buildPropBladeGeometry(0.835, 0.084, 0.026, 0.2, 0, 0.84)
  const spTipGeo = buildPropBladeGeometry(0.835, 0.085, 0.027, 0.2, 0.84, 1.0)
  for (let b = 0; b < 2; b++) {
    const blade = group(prop)
    blade.rotation.z = b * Math.PI
    tag(mesh(blade, spMainGeo.clone(), darkMetal), 'iron')
    tag(mesh(blade, spTipGeo.clone(), hullBottom), 'lacquer')
  }
  spMainGeo.dispose()
  spTipGeo.dispose()
  bakeAircraft(prop, 'steel')

  const blur: T.Mesh = mesh(plane, new T.CircleGeometry(0.84, 40), cream, 0, podY, podZ - 0.714)
  blur.material = new T.MeshBasicMaterial({
    color: cream,
    transparent: true,
    opacity: 0.09,
    side: T.DoubleSide,
    depthWrite: false,
  })

  // Animated Control Surfaces (Outboard Ailerons, Inboard Flaps, Split Elevators, Rudder)
  const wingFrame = ([-1, 1] as const).map((s) => {
    const wf = group(plane, 0, wingY, wingZ)
    wf.rotation.z = s * dihedral
    return wf
  })

  const ailerons = ([-1, 1] as const).map((s, idx) => {
    const midX = (ailIn + ailOut) * 0.5
    const holder = group(wingFrame[idx], s * midX, 0.0, wingChord * 0.24)
    const piv = group(holder)
    addHorizontalPanel(
      piv,
      skin,
      'fabric',
      buildTaperedHingeShape((ailOut - ailIn) * 0.49, 0.407, 0.407, s),
      0.068,
      0.012,
      [0, -0.407, 0.22],
    )
    tag(tube(piv, darkMetal, 0, 0, 0, 0.016, 0.016, (ailOut - ailIn) * 0.96, 8), 'iron').rotation.z = Math.PI / 2
    bakeAircraft(piv, 'fabric')
    return piv
  })

  const flaps = ([-1, 1] as const).map((s, idx) => {
    const midX = (flapIn + flapOut) * 0.5
    const holder = group(wingFrame[idx], s * midX, 0.0, wingChord * 0.24)
    const piv = group(holder)
    addHorizontalPanel(
      piv,
      skin,
      'fabric',
      buildTaperedHingeShape((flapOut - flapIn) * 0.49, 0.407, 0.407, s),
      0.068,
      0.012,
      [0, -0.407, 0.22],
    )
    tag(tube(piv, darkMetal, 0, 0, 0, 0.016, 0.016, (flapOut - flapIn) * 0.96, 8), 'iron').rotation.z = Math.PI / 2
    bakeAircraft(piv, 'fabric')
    return piv
  })

  const elevator = group(plane, 0, hStabY, hStabZ)
  for (const s of [-1, 1] as const) {
    addHorizontalPanel(elevator, skin, 'fabric', buildCoArcElevatorShape(0.08, 1.72, 0.38, s), 0.052, 0.01, [0, -0.38, 0.2])
    tag(tube(elevator, darkMetal, s * 0.88, 0, 0, 0.015, 0.015, 1.56, 8), 'iron').rotation.z = Math.PI / 2
  }
  bakeAircraft(elevator, 'fabric')

  const rudder = group(plane, 0, 0.28, 3.92)
  const rShape = new T.Shape()
  rShape.moveTo(0,0)
  rShape.lineTo(0.515,0.15)
  rShape.lineTo(0.315,1.49)
  rShape.quadraticCurveTo(0.3,1.6,0,1.6)
  rShape.closePath()
  addVerticalPanel(rudder,skin,'fabric',rShape,0.058,0.012,[0,0.515,0.22])
  tag(tube(rudder,hullBottom,0,0.79,0,0.013,0.013,1.57,8),'steel')
  bakeAircraft(rudder, 'fabric')
  const skinPaintables = [...ailerons, ...flaps, elevator, rudder].map((g) =>
    collectPaintIndices(g.children[0] as T.Mesh, skin),
  )
  const solver = createControlSolver(9.5, 45, 0.68)

  return {
    id: 'seaplane',
    plane,
    cockpitEye: [0, 0.84, -1.1],
    cockpitLookY: 0.48,
    wingCamOffset: [6.45, 1.75, 1.25],
    smokeTips: [
      [-5.48, 1.22, 0.19],
      [5.48, 1.22, 0.19],
    ],
    controlReadout: solver.state,
    paint(palette = SEAPLANE_DEFAULT_PALETTE) {
      panels.forEach((indices, j) => {
        const c = new T.Color(palette[j])
        for (const i of indices) colors.setXYZ(i, c.r, c.g, c.b)
      })
      colors.needsUpdate = true
      const c1 = new T.Color(palette[1])
      for (const { attr, indices } of skinPaintables) {
        for (const i of indices) attr.setXYZ(i, c1.r, c1.g, c1.b)
        attr.needsUpdate = true
      }
    },
    setCockpitView(inCockpit: boolean) {
      pilot.visible = !inCockpit
      divider.visible = !inCockpit
      canopyMat.userData.uBaseAlpha.value = inCockpit ? 0.03 : 0.48
      canopyMat.userData.uFresnelBoost.value = inCockpit ? 0.14 : 0.52
    },
    horizonUniforms,
    animate(
      t: number,
      propeller = t * 40,
      roll = 0,
      pitch = 0,
      speed = 22,
      yaw = 0,
      visualRoll = roll,
      controls?: ControlInputs,
    ) {
      prop.rotation.z = propeller
      const cs = solver.step(t, roll, pitch, speed, controls)
      ailerons[0].rotation.x = cs.leftAileron
      ailerons[1].rotation.x = cs.rightAileron
      flaps[0].rotation.x = cs.flap
      flaps[1].rotation.x = cs.flap
      elevator.rotation.x = cs.elevator
      rudder.rotation.y = cs.rudder
      moveStick(controls)
      updateNavigation(speed, yaw)
      horizonUniforms.uRoll.value = visualRoll
      horizonUniforms.uPitch.value = pitch
    },
  }
}

export function createAircraft(id: AircraftId): AircraftCraft {
  if (id === 'monoplane') return monoplane()
  if (id === 'seaplane') return seaplane()
  return biplane()
}
