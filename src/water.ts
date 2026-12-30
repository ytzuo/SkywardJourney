import { detailTexture } from './detailTexture'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { extent } from './frontier'

export const detailLayer = 1

// PlaneGeometry uses the same triangle diagonal as the terrain. Keep the last
// shoreline row intact and add a separate outer row for the open ocean.
function waterGeometry(heights: Float32Array, eastSea: boolean, worldExtent = extent, allAroundSea = false) {
  const cells = worldExtent / 5,
    stride = cells + 1
  const lake = new T.PlaneGeometry(2 * worldExtent, 2 * worldExtent + 10, cells, cells + 1)
  lake.translate(0, -5, 0)
  const vertices = lake.attributes.position
  const depth = new Float32Array(vertices.count)
  const farEdge = Math.max(4300, worldExtent + 2400)
  for (let i = 0; i < heights.length; i++) depth[i] = -heights[i]
  for (let i = heights.length; i < vertices.count; i++) {
    vertices.setY(i, -farEdge)
    depth[i] = depth[i - stride]
  }
  // Chapter two opens east; Chapter three opens to tropical ocean on all four horizons.
  if (eastSea || allAroundSea) {
    for (let i = cells; i < vertices.count; i += stride) vertices.setX(i, farEdge)
  }
  if (allAroundSea) {
    for (let i = 0; i < vertices.count; i += stride) vertices.setX(i, -farEdge)
    for (let i = 0; i <= cells; i++) vertices.setY(i, farEdge)
  }
  lake.setAttribute('depthBelow', new T.BufferAttribute(depth, 1))
  const rows = cells + 1
  const done = new Uint8Array(cells * rows)
  const wet: number[] = []
  const patches = new Map<number, T.Box3>()
  const point = new T.Vector3()
  const addPatchPt = (key: number, n: number) => {
    let patch = patches.get(key)
    if (!patch) {
      patch = new T.Box3()
      patches.set(key, patch)
    }
    patch.expandByPoint(point.set(vertices.getX(n), 0, -vertices.getY(n)))
  }
  // Merge interior flat deep-ocean blocks (min depth >= 8m, depth spread <= 0.6m
  // including 1-vertex halo) into single quads; shoreline and shallow cells keep exact diagonals.
  const canMerge = (r0: number, c0: number, size: number) => {
    for (let r = r0; r < r0 + size; r++)
      for (let c = c0; c < c0 + size; c++)
        if (done[r * cells + c]) return false
    let minD = Infinity, maxD = -Infinity
    for (let r = r0 - 1; r <= r0 + size + 1; r++) {
      for (let c = c0 - 1; c <= c0 + size + 1; c++) {
        const dv = depth[r * stride + c]
        if (dv < minD) minD = dv
        if (dv > maxD) maxD = dv
      }
    }
    return minD >= 8 && maxD - minD <= 0.6
  }
  for (const size of [16, 8, 4]) {
    for (let r0 = 1; r0 + size <= cells - 1; r0 += size) {
      for (let c0 = 1; c0 + size <= cells - 1; c0 += size) {
        if (!canMerge(r0, c0, size)) continue
        const tl = r0 * stride + c0
        const tr = tl + size
        const bl = (r0 + size) * stride + c0
        const br = bl + size
        wet.push(tl, bl, tr, bl, br, tr)
        const key = Math.floor(r0 / 16) * stride + Math.floor(c0 / 16)
        addPatchPt(key, tl); addPatchPt(key, tr); addPatchPt(key, bl); addPatchPt(key, br)
        for (let r = r0; r < r0 + size; r++)
          for (let c = c0; c < c0 + size; c++)
            done[r * cells + c] = 1
      }
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cells; c++) {
      if (done[r * cells + c]) continue
      const tl = r * stride + c
      const tr = tl + 1
      const bl = tl + stride
      const br = bl + 1
      const key = Math.floor(tl / stride / 16) * stride + Math.floor((tl % stride) / 16)
      for (const [a, b, d] of [[tl, bl, tr], [bl, br, tr]]) {
        if (Math.max(depth[a], depth[b], depth[d]) <= 0) continue
        wet.push(a, b, d)
        addPatchPt(key, a); addPatchPt(key, b); addPatchPt(key, d)
      }
    }
  }
  lake.setIndex(wet)
  lake.deleteAttribute('normal')
  lake.deleteAttribute('uv')
  return { lake, patches: [...patches.values()] }
}

const vertexShader = `
  attribute float depthBelow;
  uniform mat4 textureMatrix;
  varying float depth;
  varying vec3 world;
  varying vec4 mirror;
  void main(){
    depth=depthBelow;
    world=(modelMatrix*vec4(position,1.)).xyz;
    mirror=textureMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

const fragmentShader = `
  uniform sampler2D tDiffuse,capillaryMap;
  uniform float clock,daylight,sunset,rain,cloud,fogDensity,saltMode;
  uniform vec3 sunDir,haze;
  #if BOAT_COUNT > 0
  uniform vec4 wakes[BOAT_COUNT];
  #endif
  varying float depth;
  varying vec3 world;
  varying vec4 mirror;

  // Slope of four travelling waves. Filter out the short waves in the distance.
  vec2 wave(vec2 p, vec2 k, float speed){
    float phase=dot(p,k)+clock*speed;
    return k*cos(phase)*(1.-smoothstep(.65,2.9,fwidth(phase)));
  }
  // Subtle Salar de Uyuni crystalline salt-crust hexagonal ridge pattern (anti-aliased).
  float hexRidge(vec2 p){
    vec2 s=vec2(1.,1.7320508);
    vec2 h=s*.5;
    vec2 a=mod(p,s)-h;
    vec2 b=mod(p-h,s)-h;
    vec2 gv=dot(a,a)<dot(b,b)?a:b;
    float edge=max(abs(gv.x),dot(abs(gv),normalize(s)));
    float aa=max(.015,fwidth(edge)*1.4);
    return smoothstep(.47-aa,.50,edge);
  }
  float rings(vec2 p){
    vec2 tile=floor(p);
    vec3 hash=fract(tile.xyx*vec3(.1031,.103,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    vec3 random=fract((hash.xxy+hash.yzz)*hash.zyx);
    float age=fract(clock*1.45+random.z);
    float r=length(fract(p)-.5-(random.xy-.5)*.3);
    return (1.-smoothstep(.008,.037,abs(r-age*.34)))*(1.-age)*smoothstep(0.,.1,age);
  }
  float foamTrail(vec2 p, vec4 ship, float size, float chop){
    vec2 rel=p-ship.xy;
    if(dot(rel,rel)>5625.) return 0.;
    vec2 delta=rel/size;
    float aft=-dot(delta,ship.zw);
    float across=abs(dot(delta,vec2(-ship.w,ship.z)));
    float edge=abs(across-.4-.23*aft+.13*chop);
    float crest=1.-smoothstep(.018,.19,edge);
    float bubbles=(1.-smoothstep(.08,.64,across))*(.52+.28*sin(12.*aft+clock*4.+chop));
    return (crest+bubbles)*smoothstep(-.85,.35,aft)*(1.-smoothstep(.65,3.6,aft));
  }
  void main(){
    vec2 p=world.xz;
    vec3 ray=world-cameraPosition;
    float dist=length(ray);
    vec3 view=ray/max(.001,dist);
    // Counter-propagating capillary waves disturb the reflected image and
    // break up the foam. The salt mirror keeps its own much smaller amplitude.
    float nearWave=1.-smoothstep(64.,320.,dist);
    vec2 microWave=vec2(0.);
    float foamGrain=1.;
    if(nearWave>0.001){
      vec4 ripples=texture2D(capillaryMap,p*vec2(.065,.102)+clock*vec2(.041,-.015));
      vec4 crossing=texture2D(capillaryMap,p.yx*.047+clock*vec2(.014,.028));
      microWave=(ripples.rg+crossing.gr-1.)*nearWave*.049;
      foamGrain=1.+nearWave*(.74*(ripples.r-.5)+.53*(crossing.g-.5));
    }

    if(saltMode > 1.5){
      // Chapter 3 water: Maritime Southeast Asian Archipelago
      // Translucent emerald/turquoise coral shallows fading into rich tropical indigo straits + ship wakes!
      float lagoon=smoothstep(950.,1320.,-p.y)*(1.-smoothstep(420.,780.,abs(p.x)));
      float harbor=1.-smoothstep(220.,540.,length(p-vec2(40.,0.)));
      float wind=(.86+.32*(1.-harbor)-.24*lagoon+.55*rain);
      vec2 flow=p+vec2(sin(p.y*.13+clock*.31)+sin(p.x*.072),cos(p.x*.18-clock*.27)+sin(p.y*.11));
      flow+=2.4*vec2(cos(p.y*.037+p.x*.069),sin(p.x*.054-p.y*.061));
      vec2 slope=wave(flow,vec2(.16,.40),1.22)*.078+
        wave(flow,vec2(-.51,.29),1.64)*.046+
        wave(flow,vec2(.72,1.38),-2.15)*.017;
      float chop=sin(dot(flow,vec2(.38,.27))+clock*1.65)+.5*sin(dot(flow,vec2(-.64,.88))-clock*1.9);
      slope=wind*(slope*(.80+.18*chop)+microWave);
      float drops=0.;
      if(rain>.01 && dist<145.){
        drops=rain*(rings(p*.84)+rings(p*1.18+23.))*(1.-smoothstep(36.,145.,dist));
        slope+=drops*vec2(.08,-.07);
      }
      vec3 normal=normalize(vec3(slope.x,1.,slope.y));
      float facing=clamp(dot(normal,-view),0.,1.);
      float fresnel=pow(1.-facing,2.8);
      float shallows=exp(-max(0.,depth)*.32);

      // Authentic Nusantara / Raja Ampat turquoise reef -> deep tropical strait indigo
      vec3 deepSea=mix(vec3(.018,.24,.48),vec3(.028,.40,.46),lagoon*.72+harbor*.25);
      vec3 reefShelf=mix(vec3(.12,.86,.78),vec3(.24,.92,.72),lagoon);
      float banks=sin(p.x*.048+p.y*.031)+.5*sin(p.x*.032-p.y*.068);
      vec3 col=mix(deepSea,reefShelf,clamp(shallows*.92+.05*banks,0.,1.));

      // Sunlit reef caustics over coral shoals
      if(dist<225. && shallows>0.01){
        vec2 caustic=p*.78+slope*2.4;
        float net=sin(caustic.x+sin(caustic.y*1.15+clock*.4))+sin(caustic.y-.35*clock);
        col+=vec3(.16,.20,.14)*(1.-smoothstep(.0,.18,abs(net)))*shallows*(1.-smoothstep(70.,220.,dist));
      }
      col+=.014*chop+.26*slope.y;
      vec3 dayTint=mix(vec3(.14,.25,.44),vec3(1.),daylight);
      dayTint=mix(dayTint,vec3(1.,.76,.62),sunset*.34);
      col*=dayTint*(1.-.26*cloud)*(1.-.21*sunset);

      vec2 uv=mirror.xy/mirror.w;
      vec2 distortion=vec2(slope.x*.16,slope.y*.30)*(1.-.45*facing);
      vec3 reflected=sRGBTransferEOTF(texture2D(tDiffuse,clamp(uv+distortion,.002,.998))).rgb;
      float refl=clamp(.22+.52*fresnel+.06*sunset-.18*shallows,0.,.80);
      col=mix(col,reflected,refl);

      float sun=max(0.,dot(reflect(view,normal),sunDir));
      vec3 glow=mix(vec3(.52,.78,1.),mix(vec3(1.,.92,.66),vec3(1.,.56,.26),sunset),daylight);
      col+=glow*(1.-.94*cloud)*(.16*pow(sun,140.)+.67*pow(sun,1380.));

      // Tropical shoreline surf foam + dynamic wakes behind Pinisi, Chinese Junk & Strait Ferries!
      float band=depth-.52-.22*sin(clock*1.7+banks*3.8)-.12*chop;
      float foam=(1.-smoothstep(.04,.32+fwidth(depth),abs(band)))*(.52+.18*chop);
      foam+=.30*(1.-smoothstep(.0,.16,abs(band-.68)))*smoothstep(.1,1.25,chop);
      #if BOAT_COUNT > 0
      for(int i=0;i<BOAT_COUNT;i++)foam+=foamTrail(p,wakes[i],i<2?17.5:10.5,chop);
      #endif
      vec3 white=mix(vec3(.18,.32,.50),vec3(.95,1.,.98),daylight)*(1.-.24*cloud);
      col=mix(col,white,clamp(foam*foamGrain+.38*drops,0.,.88));
      float fog=1.-exp(-pow(dist*fogDensity,2.));
      gl_FragColor=vec4(mix(col,haze,fog),1.);
      return;
    }

    if(saltMode > 0.5){
      // Chapter 2 water: Central Mirror Salt Flats (Uyuni sky-mirror), Adriatic East Bay,
      // Jade South Caldera Lake & Emerald North Oasis.
      float radial=length(p);
      float inSalt=1.-smoothstep(620.,775.,radial);
      float inBay=smoothstep(760.,910.,p.x);
      float inCaldera=smoothstep(760.,910.,p.y)*(1.-inBay);
      float inOasis=smoothstep(760.,910.,-p.y)*(1.-inBay);

      // Ultra-calm glass-like mirror on the salt flats; gentle lively waves in the Mediterranean east bay.
      float waveAmp=mix(.16,.055,inSalt)+.52*inBay+.14*rain;
      vec2 flow=p+vec2(sin(p.y*.12+clock*.25),cos(p.x*.14-clock*.22));
      vec2 slope=(wave(flow,vec2(.16,.38),1.05)*.065+
        wave(flow,vec2(-.48,.27),1.45)*.038+
        wave(flow,vec2(.68,1.22),-1.9)*.015)*waveAmp;
      slope+=microWave*waveAmp;
      float drops=0.;
      if(rain>.01 && dist<145.){
        drops=rain*(rings(p*.84)+rings(p*1.18+23.))*(1.-smoothstep(36.,145.,dist));
        slope+=drops*vec2(.07,-.06);
      }
      vec3 normal=normalize(vec3(slope.x,1.,slope.y));
      float facing=clamp(dot(normal,-view),0.,1.);
      float fresnel=pow(1.-facing,2.6);
      float shallows=exp(-max(0.,depth)*.55);

      // Crisp luminous Salar de Uyuni mineral brine palette (crystal sky-aqua & pearlescent white salt)
      vec3 saltDeep=vec3(.24,.66,.84);
      vec3 saltShallow=vec3(.82,.95,.98);
      vec3 bayDeep=vec3(.03,.32,.62);
      vec3 bayShallow=vec3(.16,.84,.82);
      vec3 calderaDeep=vec3(.06,.45,.54);
      vec3 calderaShallow=vec3(.42,.88,.84);
      vec3 oasisDeep=vec3(.07,.58,.60);

      vec3 deep=saltDeep;
      vec3 shelf=saltShallow;
      deep=mix(deep,bayDeep,inBay);
      shelf=mix(shelf,bayShallow,inBay);
      deep=mix(deep,calderaDeep,inCaldera);
      shelf=mix(shelf,calderaShallow,inCaldera);
      deep=mix(deep,oasisDeep,inOasis);
      shelf=mix(shelf,vec3(.50,.94,.80),inOasis);

      vec3 col=mix(deep,shelf,clamp(shallows*.85+.04,0.,1.));

      // Subtle pearlescent hexagonal salt-crust polygons shimmering through the shallow brine
      float hexMask=inSalt*(1.-smoothstep(180.,680.,dist));
      if(hexMask>.005){
        float hex=hexRidge(p*.085);
        float hexFine=hexRidge(p*.22+vec2(3.1,1.7));
        float crust=(hex*.68+hexFine*.32)*(.42+.58*shallows);
        col=mix(col,vec3(.96,.99,1.),crust*hexMask*.46);
      }

      // Clean daylight / sunset / night water tint (avoid muddy brown wash!)
      vec3 dayTint=mix(vec3(.20,.34,.58),vec3(1.),daylight);
      dayTint=mix(dayTint,vec3(1.,.78,.80),sunset*.36);
      col*=dayTint*(1.-.20*cloud);

      // Crystal-sharp mirror reflection of sky, clouds, train & clocktower, cooled slightly so warm haze never turns water muddy beige
      vec2 uv=mirror.xy/mirror.w;
      float distScale=mix(.14,.022,inSalt)+.12*inBay;
      vec2 distortion=vec2(slope.x,slope.y*1.5)*distScale;
      // Fade only the salt mirror near the edge of the cached projection.
      vec2 projectedUV=uv+distortion;
      vec2 margin=min(projectedUV,1.-projectedUV);
      float coverage=smoothstep(.002,.014,min(margin.x,margin.y));
      vec3 rawRefl=sRGBTransferEOTF(texture2D(tDiffuse,clamp(projectedUV,.002,.998))).rgb;
      vec3 mirrorSkyTint=mix(vec3(.24,.40,.72),vec3(.64,.88,.99),daylight);
      mirrorSkyTint=mix(mirrorSkyTint,vec3(1.,.76,.74),sunset*.55);
      vec3 reflected=mix(rawRefl,rawRefl*mirrorSkyTint*1.12,inSalt*.55);

      // Balanced glass-mirror reflectivity so both crisp reflections and crystal-aqua salt polygons shine together
      float saltRefl=clamp(.44+.38*fresnel+.10*sunset-.18*shallows*shallows,0.,.84);
      float seaRefl=clamp(.26+.52*fresnel+.14*sunset,0.,.82);
      float refl=mix(seaRefl,saltRefl*coverage,inSalt);
      col=mix(col,reflected,refl);

      // Crisp crystalline sun sparkle & delicate pearlescent salt-frost shoreline rim
      float sun=max(0.,dot(reflect(view,normal),sunDir));
      vec3 glow=mix(vec3(.58,.82,1.),mix(vec3(1.,.96,.82),vec3(1.,.66,.46),sunset),daylight);
      col+=glow*(1.-.92*cloud)*(.19*pow(sun,134.)+.79*pow(sun,1480.));

      float shoreRim=(1.-smoothstep(.0,.65+fwidth(depth),depth))*(.62+.32*inSalt);
      vec3 frost=mix(vec3(.32,.46,.66),vec3(.96,.99,1.),daylight)*(1.-.16*cloud);
      col=mix(col,frost,clamp(shoreRim*foamGrain+.38*drops,0.,.90));

      vec3 saltHaze=mix(haze,mix(vec3(.24,.38,.62),vec3(.78,.91,.97),daylight),inSalt*.45*(1.-sunset*.6));
      float fog=1.-exp(-pow(dist*fogDensity,2.));
      gl_FragColor=vec4(mix(col,saltHaze,fog),1.);
      return;
    }

    float sea=smoothstep(740.,920.,p.y);
    float ice=smoothstep(1180.,1290.,-p.y)*(1.-smoothstep(125.,236.,abs(p.x)));
    float river=smoothstep(760.,860.,p.x);
    float shelter=smoothstep(790.,1050.,-p.x);
    float wind=(.72+.45*sea+.35*river+.55*rain-.26*shelter)*(1.-.55*ice);
    vec2 flow=p-vec2(river*clock*2.,0.);
    flow+=vec2(sin(p.y*.16+clock*.34)+sin(p.x*.087),cos(p.x*.22-clock*.29)+sin(p.y*.13));
    flow+=2.8*vec2(cos(p.y*.041+p.x*.083),sin(p.x*.063-p.y*.073));
    vec2 slope=wave(flow,vec2(.18,.43),1.27)*.085+
      wave(flow,vec2(-.57,.31),1.71)*.051+
      wave(flow,vec2(.75,1.48),-2.24)*.019+
      wave(flow,vec2(-1.12,2.68),3.35)*.008;
    float chop=sin(dot(flow,vec2(.41,.29))+clock*1.7)+.55*sin(dot(flow,vec2(-.68,.95))-clock*2.);
    slope=wind*(slope*(.79+.2*chop)+microWave);
    float drops=0.;
    if(rain>.01 && dist<145.){
      drops=rain*(rings(p*.84)+rings(p*1.18+23.))*(1.-smoothstep(36.,145.,dist));
      slope+=drops*vec2(.09,-.08);
    }
    vec3 normal=normalize(vec3(slope.x,1.,slope.y));
    float facing=clamp(dot(normal,-view),0.,1.);
    float fresnel=pow(1.-facing,3.);
    float shallows=exp(-max(0.,depth)*.43);
    vec3 deep=mix(vec3(.035,.39,.49),vec3(.018,.33,.58),sea);
    deep=mix(deep,vec3(.14,.56,.71),ice);
    deep=mix(deep,vec3(.04,.29,.30),shelter);
    vec3 shelf=mix(vec3(.41,.81,.68),vec3(.18,.94,.82),sea);
    shelf=mix(shelf,vec3(.65,.91,.97),ice);
    float banks=sin(p.x*.059+p.y*.034)+.55*sin(p.x*.038-p.y*.076);
    vec3 col=mix(deep,shelf,clamp(shallows+.07*banks+.08,0.,1.));
    // Narrow caustics on sandbars, fading at the deep edge.
    if(dist<185.){
      vec2 caustic=p*.83+slope*2.8;
      float net=sin(caustic.x+sin(caustic.y*1.2+clock*.42))+sin(caustic.y-.38*clock);
      col+=vec3(.19,.19,.11)*(1.-smoothstep(.0,.19,abs(net)))*shallows*(1.-smoothstep(55.,180.,dist));
    }
    col+=.015*chop+.31*slope.y;
    col*=mix(vec3(.17,.28,.46),vec3(1.),daylight)*(1.-.35*cloud);
    vec2 uv=mirror.xy/mirror.w;
    vec2 distortion=vec2(slope.x*.18,slope.y*.34)*(1.-.48*facing);
    vec3 reflected=sRGBTransferOETF(texture2D(tDiffuse,clamp(uv+distortion,.002,.998))).rgb;
    float reflectivity=clamp(.235+.55*fresnel+.14*shelter+.115*ice-.095*sea+.16*sunset,0.,.84);
    col=mix(col,reflected,reflectivity*(1.-shallows*.5));
    float sun=max(0.,dot(reflect(view,normal),sunDir));
    vec3 glow=mix(vec3(.49,.73,1.),mix(vec3(1.,.88,.57),vec3(1.,.52,.22),sunset),daylight);
    col+=glow*(1.-.98*cloud)*(.2*pow(sun,102.)+.72*pow(sun,1280.));
    // A broken wash line moves over the sand rather than tracing a solid outline.
    float band=depth-.47-.22*sin(clock*1.75+banks*4.)-.13*chop;
    float foam=(1.-smoothstep(.04,.31+fwidth(depth),abs(band)))*(.48+.19*chop);
    foam+=.32*(1.-smoothstep(.0,.16,abs(band-.62)))*smoothstep(.1,1.3,chop);
    #if BOAT_COUNT > 0
    for(int i=0;i<BOAT_COUNT;i++)foam+=foamTrail(p,wakes[i],i==0?16.:6.4,chop);
    #endif
    vec3 white=mix(vec3(.18,.32,.49),vec3(.92,1.,.95),daylight)*(1.-.28*cloud);
    col=mix(col,white,clamp(foam*foamGrain+.41*drops,0.,.88));
    float fog=1.-exp(-pow(dist*fogDensity,2.));
    gl_FragColor=vec4(mix(col,haze,fog),1.);
  }`

// Reuse the drawing-buffer dimensions, including portrait screens and DPR.
export function reflectionSize(size: T.Vector2, cap = 720) {
  const scale = Math.min(0.5, cap / Math.max(size.x, size.y))
  return size.multiplyScalar(scale).round().clampScalar(1, cap)
}

export function createWater(
  heights: Float32Array,
  sky: Record<string, T.IUniform>,
  boats: T.Object3D[],
  saltMode: boolean | number = false,
  worldExtent = extent,
) {
  const mode = typeof saltMode === 'number' ? saltMode : saltMode ? 1 : 0
  const { lake, patches } = waterGeometry(heights, mode === 1, worldExtent, mode === 2)
  const surface = new Reflector(lake, {
    textureWidth: 640,
    textureHeight: 400,
    multisample: 0,
    shader: {
      name: 'Skyward water',
      uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null } },
      vertexShader,
      fragmentShader,
    },
  })
  const wakes = boats.map(() => new T.Vector4())
  const shader = surface.material as T.ShaderMaterial
  shader.defines.BOAT_COUNT = boats.length
  const clock = { value: 0 }
  Object.assign(shader.uniforms, sky, {
    clock,
    wakes: { value: wakes },
    saltMode: { value: mode },
    capillaryMap: { value: detailTexture },
  })
  surface.rotation.x = -Math.PI / 2
  surface.name = 'water'
  surface.matrixAutoUpdate = false
  surface.updateMatrix()
  const render = surface.onBeforeRender
  const target = surface.getRenderTarget()
  const size = new T.Vector2()
  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  let refresh = true, valid = false
  let reflectionHook: ((active: boolean, eye?: T.Vector3) => void) | undefined
  surface.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    // The water mesh spans the map. Skip its extra scene pass if no wet
    // patch is in view, including upward-looking photos and tight zooms.
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (!patches.some((patch) => frustum.intersectsBox(patch))) {
      valid = false
      return
    }
    renderer.getDrawingBufferSize(size)
    reflectionSize(size, mode === 1 ? 720 : 480)
    // Reflector owns both the texture and its projector matrix. Keep them
    // together on a skipped pass, but never sample an uninitialised target.
    if (valid && !refresh && target.width === size.x && target.height === size.y) return
    target.setSize(size.x, size.y)
    if (!renderer.extensions.has('EXT_color_buffer_float')) target.texture.type = T.UnsignedByteType
    surface.getReflectionCamera(camera).layers.disable(detailLayer)
    reflectionHook?.(true, camera.position)
    try {
      render.call(this, renderer, scene, camera, geometry, material, group)
    } finally {
      reflectionHook?.(false)
    }
    valid = true
  }
  function update(t: number, refreshReflection = true) {
    refresh = refreshReflection
    clock.value = t
    boats.forEach(({ position, rotation }, i) => {
      wakes[i].set(position.x, position.z, Math.cos(rotation.y), -Math.sin(rotation.y))
    })
  }
  return {
    surface,
    update,
    setReflectionHook(hook?: (active: boolean, eye?: T.Vector3) => void) {
      reflectionHook = hook
    },
  }
}
