import { extent } from './frontier'
import * as T from 'three'
import { matte, tau } from './shapes'

export const times = ['自动', '清晨', '正午', '黄昏', '夜晚']
export const skies = ['自动', '晴朗', '多云', '阵雨', '薄雾']
export const cycle = 480
const { smoothstep, lerp } = T.MathUtils
const { sin, cos, max } = Math
const weather = [
  [0, 0, 0],
  [0.85, 0, 0.14],
  [1, 1, 0.26],
  [0.36, 0, 1],
  [0, 0, 0],
  [0.5, 0, 0.12],
]
export function conditions(t: number, period: number, forecast: number) {
  const hour = period === 0 ? (7 + (t * 24) / cycle) % 24 : [0, 7, 12, 17.5, 23][period]
  const phase = ((hour - 6) * tau) / 24
  const altitude = sin(phase)
  const daylight = smoothstep(altitude, -0.18, 0.32)
  const sunset = (1 - smoothstep(Math.abs(altitude), 0.04, 0.52)) * smoothstep(altitude, -0.21, 0.08)
  const segment = t / 63
  const index = Math.floor(segment) % weather.length
  const [cloud, rain, mist] = weather[index].map((v, i) =>
    forecast
      ? weather[forecast - 1][i]
      : lerp(v, weather[(index + 1) % weather.length][i], smoothstep(segment % 1, 0.62, 1)),
  )
  return { hour, phase, daylight, sunset, cloud, rain, mist }
}

export function climate(scene: T.Scene, worldExtent = extent, allowAurora = true) {
  const options = { period: 0, forecast: 0 }
  const light = new T.DirectionalLight()
  light.castShadow = true
  const shadowSize = 2048
  const shadowRange = 460
  light.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(light.shadow.camera, {
    left: -shadowRange,
    right: shadowRange,
    top: shadowRange,
    bottom: -shadowRange,
    near: 50,
    far: 2600,
  })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias = -0.0002
  light.shadow.normalBias = 0.18
  light.shadow.radius = 2.0
  const hemi = new T.HemisphereLight()
  const fog = new T.FogExp2(0xffebd0)
  scene.fog = fog
  const uniforms = {
    sunDir: { value: new T.Vector3() },
    daylight: { value: 1 },
    sunset: { value: 0 },
    cloud: { value: 0 },
    rain: { value: 0 },
    fogDensity: {value:fog.density},
    haze: { value: new T.Color() },
    windTime: { value: 0 },
    auroraOn: { value: allowAurora ? 1 : 0 },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(Math.max(2900, worldExtent * 1.48), 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;
    uniform vec3 sunDir,haze;
    uniform float daylight,sunset,cloud,windTime,auroraOn;
    void main(){
      vec3 dir=normalize(v);float h=max(0.,dir.y);
      vec3 zenith=mix(vec3(.025,.047,.155),vec3(.087,.39,.71),daylight);
      vec3 mid=mix(vec3(.115,.19,.36),vec3(.26,.69,.88),daylight);
      mid=mix(mid,vec3(.79,.35,.41),sunset*.72);
      mid=mix(mid,vec3(.49,.56,.62)*(.28+.72*daylight),cloud*.92);
      vec3 col=mix(haze,mid,smoothstep(-.02,.36,h));
      col=mix(col,zenith,smoothstep(.29,.95,h));
      float veil=sin(42.*h+dir.x*6.+sin(dir.z*10.)+windTime*.22)+.42*sin(h*119.+dir.x*11.-windTime*.14);
      col+=vec3(.21,.16,.115)*smoothstep(.65,1.4,veil)*smoothstep(.12,.35,h)*(1.-smoothstep(.4,.78,h))*daylight;
      vec2 st=vec2(atan(dir.z,dir.x),asin(dir.y))*117.;
      float seed=fract(sin(dot(floor(st),vec2(47.6,12.79)))*3456.);
      float star=smoothstep(.968,1.,seed)*(1.-smoothstep(.01,.19,length(fract(st)-.5)));
      col+=star*(1.-daylight)*(1.-cloud)*smoothstep(.02,.23,h);
      float polar=auroraOn*smoothstep(870.,1330.,-cameraPosition.z)*(1.-cloud)*(1.-daylight);
      float ribbon=h-.33-.082*sin(6.*dir.x+windTime*.18)-.044*cos(11.*dir.x+dir.z*5.);
      float curtain=exp(-abs(ribbon)*9.)*smoothstep(-.036,.015,ribbon);
      col+=polar*curtain*mix(vec3(.05,.84,.66),vec3(.57,.22,.84),smoothstep(.01,.12,ribbon))*(.7+.13*sin(107.*dir.x+windTime));
      float d=distance(dir,sunDir);
      vec3 glow=mix(vec3(.17,.26,.45),vec3(.55,.34,.12),daylight);
      col+=(glow*exp(-d*5.)+vec3(.94,.89,.76)*(1.-smoothstep(.054,.058,d)))*(1.-cloud*.94);
      gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
      #include <colorspace_fragment>
    }`,
    }),
  )
  scene.add(light, light.target, hemi, sky)
  const cloudMaterial = matte.clone()
  const foliage = matte.clone()
  foliage.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'uniform float windTime, rain;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      float sway=sin(root.x*.09+root.z*.07+windTime*1.8)+.34*cos(windTime*3.+root.z);
      transformed.x+=sway*position.y*position.y*(.004+.006*rain);
    `,
      )
  }
  const streaks = new Float32Array(1500 * 6)
  for (let i = 0; i < streaks.length; i += 6) {
    const x = 31 * sin(i * 11.23) * cos(i * 0.323),
      y = 38 * ((i * 0.618034) % 1),
      z = 31 * cos(i * 3.321) * sin(i * 1.13)
    streaks.set([x, y, z, x, y, z], i)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(streaks, 3))
  const drops = new T.LineSegments(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `uniform float windTime; varying float opacity;
    void main(){
      vec3 p=position;
      p.y=mod(p.y-23.*windTime,38.)-19.;
      p.x+=p.y*-.16;
      p+=vec3(.15,-.94,0.)*float(gl_VertexID%2);
      opacity=smoothstep(2.,8.,length(p))*(1.-smoothstep(18.,31.,length(p)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `uniform float rain;varying float opacity;
      void main(){gl_FragColor=vec4(.77,.87,1.,rain*opacity*.44);}`,
    }),
  )
  drops.frustumCulled = false
  scene.add(drops)
  const tint = new T.Color(),
    mistTint = new T.Color(0xc1d1df)
  const moonDirection = new T.Vector3(0.39, 0.29, -1).normalize()
  const lightDir = new T.Vector3()
  const lightX = new T.Vector3()
  const lightY = new T.Vector3()
  const worldUp = new T.Vector3(0, 1, 0)
  const camFwd = new T.Vector3()
  const focus = new T.Vector3()
  const texelWorld = (shadowRange * 2) / shadowSize
  function update(t: number, camera: T.Camera) {
    const {
      phase,
      daylight: d,
      sunset: s,
      cloud: c,
      rain: r,
      mist,
      hour,
    } = conditions(t, options.period, options.forecast)
    uniforms.daylight.value = d
    uniforms.sunset.value = s
    uniforms.cloud.value = c
    uniforms.rain.value = r
    uniforms.windTime.value = t
    const sun = uniforms.sunDir.value
    sun.set(0.55 * cos(phase), sin(phase), -1 + 0.72 * sin(phase)).normalize()
    const moon = smoothstep(-sin(phase), 0.015, 0.19)
    sun.lerp(moonDirection, moon).normalize()
    const step = moon === 1 ? -2 : Math.floor(hour * 60)

    // Follow camera with a focused shadow frustum snapped to light-space texels
    // so mid/small buildings cast crisp, swim-free shadows across the whole map.
    lightDir.copy(sun)
    lightDir.y = max(0.32, lightDir.y)
    lightDir.normalize()
    camera.updateMatrixWorld()
    camera.getWorldDirection(camFwd)
    camFwd.y = 0
    if (camFwd.lengthSq() > 1e-4) camFwd.normalize()
    else camFwd.set(0, 0, -1)
    focus.set(
      camera.position.x + camFwd.x * 180,
      T.MathUtils.clamp(camera.position.y * 0.35, 0, 140),
      camera.position.z + camFwd.z * 180,
    )
    if (Math.abs(lightDir.y) > 0.999) lightX.set(1, 0, 0)
    else lightX.crossVectors(worldUp, lightDir).normalize()
    lightY.crossVectors(lightDir, lightX).normalize()
    const sx = Math.floor(focus.dot(lightX) / texelWorld) * texelWorld
    const sy = Math.floor(focus.dot(lightY) / texelWorld) * texelWorld
    const sz = focus.dot(lightDir)
    light.target.position
      .set(0, 0, 0)
      .addScaledVector(lightX, sx)
      .addScaledVector(lightY, sy)
      .addScaledVector(lightDir, sz)
    light.position.copy(light.target.position).addScaledVector(lightDir, 1100)
    light.target.updateMatrixWorld()
    light.updateMatrixWorld()

    light.intensity = (0.42 + d * 2.78) * (1 - 0.68 * c)
    light.color.setHex(0x9fc4ff).lerp(tint.setHex(0xfff5db), d).lerp(tint.setHex(0xffad68), s)
    hemi.intensity = 0.44 + d * 0.78 + c * 0.2 * d
    hemi.color
      .setHex(0x799ee6)
      .lerp(tint.setHex(0xfff8f1), d)
      .lerp(tint.setHex(0xffbac5), s * 0.48)
    hemi.groundColor.setHex(0x3c4678).lerp(tint.setHex(0xa39aad), d)
    fog.color.setHex(0x284178).lerp(tint.setHex(0xffebd0), d).lerp(tint.setHex(0xff9766), s)
    fog.color.lerp(tint.setHex(0x354565).lerp(mistTint, d), Math.min(1, c * 0.85 + mist))
    const baseFog = worldExtent > extent ? 0.00068 : 0.00088
    fog.density = baseFog + 0.00085 * c + 0.0026 * mist
    uniforms.fogDensity.value=fog.density
    uniforms.haze.value.copy(fog.color).convertLinearToSRGB()
    cloudMaterial.emissive
      .setHex(0x111629)
      .lerp(tint.setHex(0x776859), d)
      .multiplyScalar(1 - 0.82 * c)
    cloudMaterial.color.setScalar(1 - c * 0.51)
    sky.position.copy(camera.position)
    drops.visible = r > 0.001
    drops.position.copy(camera.position)
    return { dark: 1 - d, rain: r, cloud: c, mist, step }
  }
  return { options, uniforms, foliage, cloudMaterial, update }
}
