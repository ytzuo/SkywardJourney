import { rainField } from './particles'
import { detailTexture } from './detailTexture'
import { extent } from './frontier'
import { detailLayer } from './water'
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

export function climate(scene: T.Scene, worldExtent = extent, allowAurora = true, region: 'valley'|'salt'|'islands'='valley') {
  const palette = {
    valley: {horizon:0xc7dfed, ground:0xb99771, density:.00068, zenith:0x347bc3},
    salt: {horizon:0xf4d8b4, ground:0xd89966, density:.00057, zenith:0x467db2},
    islands: {horizon:0xb3dedf, ground:0x85ac94, density:.00059, zenith:0x1678aa},
  }[region]
  const options = { period: 0, forecast: 0 }
  const light = new T.DirectionalLight()
  light.castShadow = true
  light.shadow.autoUpdate = false
  const shadowSize = 1536
  const shadowRange = 360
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
  light.shadow.radius = 2.25
  const hemi = new T.HemisphereLight()
  const fog = new T.FogExp2(0xffebd0)
  scene.fog = fog
  const uniforms = {
    vapourMap: {value:detailTexture},
    highSky: {value:new T.Color(palette.zenith).convertLinearToSRGB()},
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
    uniform vec3 sunDir,haze,highSky; uniform sampler2D vapourMap;
    uniform float daylight,sunset,cloud,windTime,auroraOn;
    void main(){
      vec3 dir=normalize(v);float h=max(0.,dir.y);
      vec3 zenith=mix(vec3(.025,.047,.155),highSky,daylight);
      vec3 mid=mix(vec3(.115,.19,.36),vec3(.26,.69,.88),daylight);
      mid=mix(mid,vec3(.79,.35,.41),sunset*.72);
      mid=mix(mid,vec3(.49,.56,.62)*(.28+.72*daylight),cloud*.92);
      vec3 col=mix(haze,mid,smoothstep(-.02,.36,h));
      col=mix(col,zenith,smoothstep(.29,.95,h));
      vec2 air=dir.xz/(h+.085)*vec2(.12,.34)+windTime*vec2(.0012,.0004);
      vec4 veil=texture2D(vapourMap,air);
      float wisp=smoothstep(.43,.74,veil.r*.68+texture2D(vapourMap,air*2.8+veil.g*.11).g*.32);
      col=mix(col,mix(vec3(.94,.96,1.),vec3(1.,.72,.53),sunset),
        wisp*smoothstep(.035,.28,h)*(.33+.24*cloud)*daylight);
      float scatter=pow(max(0.,dot(dir,sunDir)),5.);
      col+=vec3(1.,.61,.29)*scatter*(.12+.17*sunset)*(1.-cloud)*daylight;
      vec2 st=vec2(atan(dir.z,dir.x),asin(dir.y))*117.;
      float seed=fract(sin(dot(floor(st),vec2(47.6,12.79)))*3456.);
      float star=smoothstep(.968,1.,seed)*(1.-smoothstep(.01,.19,length(fract(st)-.5)));
      col+=star*(1.-daylight)*(1.-cloud)*smoothstep(.02,.23,h);
      float polar=auroraOn*smoothstep(870.,1330.,-cameraPosition.z)*(1.-cloud)*(1.-daylight);
      float ribbon=h-.33-.082*sin(6.*dir.x+windTime*.18)-.044*cos(11.*dir.x+dir.z*5.);
      float curtain=exp(-abs(ribbon)*9.)*smoothstep(-.036,.015,ribbon);
      col+=polar*curtain*mix(vec3(.05,.84,.66),vec3(.57,.22,.84),smoothstep(.01,.12,ribbon))*(.7+.13*sin(107.*dir.x+windTime));
      col*=1.-.16*sunset;
      float d=distance(dir,sunDir);
      vec3 glow=mix(vec3(.17,.26,.45),vec3(.55,.34,.12),daylight);
      col+=(glow*exp(-d*7.5)+vec3(.94,.89,.76)*(1.-smoothstep(.054,.058,d)))*(1.-cloud*.94);
      gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
      #include <colorspace_fragment>
    }`,
    }),
  )
  scene.add(light, light.target, hemi, sky)
  const cloudMaterial = matte.clone()
  cloudMaterial.transparent=true
  cloudMaterial.depthWrite=false
  cloudMaterial.side=T.FrontSide
  cloudMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms,uniforms,{detailTex:{value:detailTexture}})
    shader.vertexShader='varying vec3 vCloudPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvCloudPos=position;')
    shader.fragmentShader='varying vec3 vCloudPos; uniform sampler2D detailTex; uniform vec3 sunDir; uniform float windTime,daylight;\n'+
      shader.fragmentShader.replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 st=(vCloudPos.xz+vec2(.63,-.76)*vCloudPos.y)/112.;
        vec4 vapour=texture2D(detailTex,st+windTime*.002);
        float silver=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
        float forward=pow(max(0.,dot(-normalize(vViewPosition),mat3(viewMatrix)*sunDir)),4.);
        float facing=abs(dot(normal,normalize(vViewPosition)));
        diffuseColor.a*=smoothstep(.02,.58,facing+.32*(vapour.g-.5))*(.58+.34*vapour.r);
        diffuseColor.rgb*=.82+.34*vapour.b;
        normal=normalize(mix(normal,mat3(viewMatrix)*vec3(0.,1.,0.),.27));
        totalEmissiveRadiance+=vec3(1.,.91,.76)*silver*(.36+forward*1.15)*daylight;
      `)
  }
  const foliage = matte.clone()
  foliage.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying vec3 vLeaf; uniform float windTime, rain;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      vLeaf=position+root;
      float sway=sin(root.x*.09+root.z*.07+windTime*1.8)+.34*cos(windTime*3.+root.z);
      float stem=smoothstep(0.,4.,position.y);
      float lean=sway*min(90.,position.y*position.y)*(.003+.005*rain);
      float flutter=.053*sin(dot(position,vec3(3.,2.,1.))+windTime*3.+root.x);
      transformed.xz+=stem*(lean+flutter)*vec2(.82,.39);
    `,
      )
    shader.uniforms.detailTex={value:detailTexture}
    shader.fragmentShader='varying vec3 vLeaf; uniform sampler2D detailTex; uniform float rain,daylight; uniform vec3 sunDir;\n'+
      shader.fragmentShader.replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 leafUV=(vLeaf.xz+vec2(.67,-.8)*vLeaf.y)*.13;
        float nearLeaf=1.-smoothstep(80.,260.,length(vViewPosition));
        float backLight=max(0.,dot(-normalize(vViewPosition),mat3(viewMatrix)*sunDir));
        if(nearLeaf>.001){
          vec4 fleck=texture2D(detailTex,leafUV);
          vec4 speck=texture2D(detailTex,leafUV*2.93);
          float lightPatch=smoothstep(.37,.66,.64*fleck.r+.36*speck.g);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.68,.74,.84),vec3(1.32,1.23,.94),lightPatch),nearLeaf);
          diffuseColor.rgb*=1.+nearLeaf*.41*(fleck.g-.5);
        }
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.28,1.15,.64)*daylight*.21*pow(backLight,3.);
        roughnessFactor=.83-.36*rain;
      `)
  }
  const drops = rainField(uniforms)
  drops.layers.set(detailLayer)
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
  // Reuse each secondary pass for at most one frame. Camera cuts, paused
  // photo framing and changes to the sky need both passes immediately.
  const previousEye = new T.Vector3()
  const previousRotation = new T.Quaternion()
  let previousScale = 0
  let previousTime = -Infinity, previousPeriod = -1, previousForecast = -1
  let shadowTurn = false
  let previousWallTime = -Infinity
  function update(t: number, camera: T.Camera) {
    camera.layers.enable(detailLayer)
    // Simulation dt is capped at 60 ms. Detect long suspensions independently.
    const now = performance.now()
    const steady = t > previousTime && t - previousTime <= 0.1 &&
      now - previousWallTime < 500 &&
      previousEye.distanceToSquared(camera.position) < 64 &&
      Math.abs(previousRotation.dot(camera.quaternion)) > 0.992 &&
      Math.abs(previousScale - camera.projectionMatrix.elements[5]) < 0.02 &&
      previousPeriod === options.period && previousForecast === options.forecast
    shadowTurn = steady && !shadowTurn
    if (!steady || shadowTurn) light.shadow.needsUpdate = true
    const refreshReflection = !shadowTurn
    previousEye.copy(camera.position)
    previousRotation.copy(camera.quaternion)
    previousScale = camera.projectionMatrix.elements[5]
    previousTime = t
    previousWallTime = now
    previousPeriod = options.period
    previousForecast = options.forecast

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
    lightDir.y = max(0.17, lightDir.y)
    lightDir.normalize()
    camera.updateMatrixWorld()
    camera.getWorldDirection(camFwd)
    camFwd.y = 0
    if (camFwd.lengthSq() > 1e-4) camFwd.normalize()
    else camFwd.set(0, 0, -1)
    focus.set(
      camera.position.x + camFwd.x * 145,
      T.MathUtils.clamp(camera.position.y * 0.35, 0, 140),
      camera.position.z + camFwd.z * 145,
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

    light.intensity = (0.38 + d * 2.74) * (1 - 0.68 * c)
    light.color.setHex(0x9fc4ff).lerp(tint.setHex(0xfff5db), d).lerp(tint.setHex(0xffad68), s)
    // Daylight switches on early for sky visibility. Diffuse sky irradiance
    // rises more slowly with elevation and retains some fill under clouds.
    const highSun = smoothstep(sin(phase), .12, .84)
    const lowSun = d * (1-highSun)
    hemi.intensity = .29 + d * (.30 + .72*highSun + .29*c)
    hemi.color
      .setHex(0x6b8fd8)
      .lerp(tint.setHex(0xacd5ff), d)
      .lerp(tint.setHex(0xb7a6dc), s * 0.55)
    hemi.groundColor.setHex(0x283052).lerp(tint.setHex(palette.ground), d).multiplyScalar(1-.28*lowSun)
    fog.color.setHex(0x284178).lerp(tint.setHex(palette.horizon), d).lerp(tint.setHex(0xffad87), s*.74)
    fog.color.lerp(tint.setHex(0x354565).lerp(mistTint, d), Math.min(1, c * 0.85 + mist))
    const baseFog = palette.density*(1-.12*lowSun)
    fog.density = baseFog + 0.00085 * c + 0.0026 * mist
    uniforms.fogDensity.value=fog.density
    uniforms.haze.value.copy(fog.color).convertLinearToSRGB()
    cloudMaterial.emissive
      .setHex(0x111629)
      .lerp(tint.setHex(0x8296ae), d)
      .multiplyScalar((1 - 0.82 * c)*(1-.34*lowSun))
    cloudMaterial.color.setScalar(1 - c * 0.51)
    sky.position.copy(camera.position)
    drops.visible = r > 0.001
    drops.geometry.instanceCount=Math.ceil(3200*r)

    return { dark: 1 - d, rain: r, cloud: c, mist, step, refreshReflection }
  }
  return { options, uniforms, foliage, cloudMaterial, update }
}
