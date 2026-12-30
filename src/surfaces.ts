import { detailTexture, reliefShader, groundRelief, buildingRelief } from './detailTexture'
import * as T from 'three'
import { matte } from './shapes'

// Tileable brush marks. Pack coarse pigment, grain, grass and stones into one
// sampler so the same seed works in WebGL, offline builds and headless tests.
function pigment() {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  let seed = 2871
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const index = (x: number, y: number) => 4 * ((x & 255) + (y & 255) * size)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 2] = data[i + 3] = 128
    data[i + 1] = rand() * 256
  }
  function mark(channel: number, x: number, y: number, w: number, h: number, slope: number, ink: number) {
    for (let j = -h; j <= h; j++) {
      const span = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)))
      for (let i = -span; i <= span; i++) data[index(x + i + Math.round(j * slope), y + j) + channel] = ink
    }
  }
  for (let i = 0; i < 850; i++)
    mark(
      0,
      rand() * size,
      rand() * size,
      3 + Math.floor(rand() * 16),
      2 + Math.floor(rand() * 8),
      0.7,
      rand() * 230 + 12,
    )
  for (let i = 0; i < 530; i++) {
    const x = rand() * size,
      y = rand() * size
    mark(2, x, y, 1, 2, 0.15, 48)
    mark(2, x + 3, y, 1, 3, -0.5, 236)
    mark(2, x + 5, y + 1, 0, 2, -1, 220)
    const u = rand() * size,
      v = rand() * size
    mark(3, u, v, 3, 2, 0.2, 63)
    mark(3, u, v - 1, 2, 1, 0.2, 221)
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

const grain = pigment()
type Sky = Record<string, T.IUniform>
function painted(uniforms: Sky, key: string, vertex: 'position' | 'finish', fragment: string, farm = false) {
  const m = matte.clone()
  if (vertex === 'finish') m.shadowSide = T.FrontSide
  else m.shadowSide = T.DoubleSide
  m.customProgramCacheKey = () => key
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms,{streetIndex:{value:null},streetMap:{value:null},
      streetInfo:{value:new T.Vector2()}},uniforms)
    shader.uniforms.detailTex = { value: detailTexture }
    shader.uniforms.pigment = { value: grain }
    const attribute = vertex === 'finish' ? 'attribute vec3 finish;\n' : ''
    shader.vertexShader =
      (farm ? 'attribute vec3 farm; varying vec3 vFarm;\n' : '') + attribute +
      'varying vec3 vSurface,vAirPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvAirPoint=(modelMatrix*\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\nvec4(position,1.)).xyz;\nvSurface = ' + vertex + ';' + (farm ? 'vFarm=farm;' : ''),
      )
    shader.fragmentShader =
      (farm ? 'varying vec3 vFarm;\n' : '') +
      'varying vec3 vSurface,vAirPoint; uniform sampler2D pigment,detailTex,streetIndex,streetMap; uniform vec2 streetInfo; uniform float windTime,rain,daylight,cloud,sunset; uniform vec3 sunDir;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + fragment +
          (vertex === 'finish' ? buildingRelief : groundRelief))
        .replace('#include <opaque_fragment>', `
          vec3 ray=vAirPoint-cameraPosition;
          float path=length(ray);
          if(streetInfo.x>0. && path<620.){
            vec2 district=vAirPoint.xz/30.;
            vec3 slot=texture2D(streetIndex,(floor(district)+96.5)/192.).rgb;
            if(slot.b>.5){
              vec2 st=(floor(slot.rg*255.+.5)*64.+2.+fract(district)*60.)/(streetInfo.x*64.);
              vec4 contact=texture2D(streetMap,st);
              float rise=abs(vAirPoint.y-(contact.a*255.-8.));
              float low=1.-smoothstep(.65,2.35,rise);
              float grit=texture2D(detailTex,vAirPoint.xz*.077+vAirPoint.y*.037).g;
              vec3 patina=streetInfo.y<.5 ? vec3(.74,.64,.51) :
                (streetInfo.y<1.5 ? vec3(.99,.76,.56) : vec3(.44,.54,.49));
              outgoingLight*=mix(vec3(1.),patina,low*contact.b*(.35+grit*.61));
              outgoingLight*=1.-low*(.78*contact.r+.14*rain*contact.b);
              float evening=1.-smoothstep(.015,.54,daylight);
              outgoingLight+=vec3(.34,.146,.041)*evening*contact.g*(1.-smoothstep(.6,3.8,rise))
                *(.75+.4*grit)*(1.-.68*contact.r)*(.44+diffuseColor.rgb);
            }
          }
          // Soft moving cloud shadows and low-altitude in-scattering.
          vec2 drift=vAirPoint.xz*.00135+windTime*vec2(.0028,.0008);
          float shade=smoothstep(.42,.73,texture2D(detailTex,drift).r);
          outgoingLight*=1.-shade*daylight*(.155+.19*cloud);
          float forward=pow(max(0.,dot(ray/max(path,.001),sunDir)),5.);
          float veil=(1.-exp(-path*.00058))*exp(-max(0.,vAirPoint.y)*.008);
          vec3 air=mix(vec3(.32,.52,.72),vec3(1.,.62,.32),forward);
          outgoingLight=mix(outgoingLight,air,daylight*veil*(.42+.53*forward)*mix(.14,1.,smoothstep(35.,315.,path)));
          #include <opaque_fragment>
        `)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + reliefShader)
  }
  return m
}

// World-space bedding continues across the terrain, free-standing mesas and arch.
const sandstone = `
      vec3 q=vAirPoint;
      vec2 plane=q.xz+q.y*vec2(.28,-.42);
      vec4 erosion=texture2D(detailTex,plane/47.);
      vec4 gritRock=vec4(.5);
      if(length(vViewPosition)<420.) gritRock=texture2D(detailTex,plane/6.);
      float bed=q.y+.035*q.x+2.6*sin(q.z*.033+q.x*.014)+.85*sin(q.x*.08)+1.55*erosion.r;
      float band=sin(bed*.37+.6*sin(bed*.18))+.47*sin(.92*bed+1.2);
      float fineBed=sin(3.15*bed+2.*erosion.b)*(1.-smoothstep(.3,1.1,fwidth(bed)));
      float ochre=smoothstep(.64,1.33,band);
      float incision=smoothstep(.65,.84,erosion.b+.13*gritRock.r);
      vec3 strataColor=mix(vec3(.81,.60,.64),vec3(1.08,1.11,1.),smoothstep(-1.,.6,band));
      strataColor=mix(strataColor,vec3(1.28,1.47,1.61),ochre*.74);
      strataColor*=1.+.068*fineBed+.34*(erosion.r-.5)+.22*(gritRock.g-.5)-.26*incision;
`

export function landscape(uniforms: Sky, snowCap = true) {
  return painted(
    uniforms,
    snowCap ? 'valley-ground' : 'amber-ground',
    'position',
    `
    vec2 p=vSurface.xz;
    float height=vSurface.y;
    // Offset the projection with elevation to keep pigment on steep faces.
    vec2 slope=p+vec2(.43,-.67)*height;
    float distanceFade=1.-smoothstep(200.,650.,length(vViewPosition));
    vec4 broad=texture2D(pigment,slope/148.);
    vec4 fleck=texture2D(pigment,slope/29.);
    vec4 fine=vec4(.5);
    if(distanceFade>.001) fine=texture2D(pigment,slope/9.);
    float mottling=(broad.r-.5)*.22+(fleck.r-.5)*.17+(fine.g-.5)*.15;
    float shore=1.-smoothstep(1.4,3.5,height+fleck.r-.5);
    float stone=smoothstep(69.,126.,height+14.*broad.r);
    vec3 base=diffuseColor.rgb;
    float valleyMask=(1.-smoothstep(685.,815.,max(abs(p.x),abs(p.y))))*smoothstep(1.5,6.5,height)*(1.-smoothstep(54.,86.,height));
    float hillShade=.86+.14*cos(p.x*.038+sin(p.y*.05));
    float patchField=sin(.04*p.x+.025*p.y)+cos(.034*p.y-.02*p.x)+(broad.r-.5)*.62+(fleck.r-.5)*.22;
    vec3 meadowBase=base;
    meadowBase=mix(meadowBase,vec3(.084,.296,.117)*hillShade,(1.-smoothstep(-.92,-.18,patchField))*valleyMask);
    meadowBase=mix(meadowBase,vec3(.665,.468,.086)*hillShade,smoothstep(.20,.96,patchField)*valleyMask);
    ${snowCap ? '' : `
    float arid=smoothstep(750.,1050.,-p.y)*(1.-smoothstep(780.,1080.,abs(p.x)));
    meadowBase=mix(meadowBase,base,arid);
    float dunePhase=(p.x*.51+p.y*.81)+9.*broad.r+sin(p.y*.064)*2.;
    float ripple=(1.-smoothstep(.65,2.1,fwidth(dunePhase)))*sin(dunePhase);
    meadowBase*=1.+arid*.082*ripple;
    `}
    vec3 meadow=meadowBase*(1.+mottling+.58*(fleck.b-.5)+.33*(fine.b-.5));
    if(distanceFade>.001) meadow*=1.+.054*sin(.48*p.x+.29*p.y+windTime*2.2+fleck.r)*(.6+rain);
    meadow+=vec3(.064,.033,.002)*smoothstep(.65,.94,broad.r);
    // The mill rows and paths now have physical meshes. Keep their former
    // painted footprints off the new village and the second chapter.
    vec3 sand=vec3(.79,.565,.282)*(1.+mottling+.55*(fleck.a-.5));
    float strata=sin(height*.83+p.x*.15+1.7*broad.r)*(1.-smoothstep(.4,2.,fwidth(height)));
    vec3 rock=base*(1.+distanceFade*(mottling+.28*(fleck.a-.5)+.07*strata));
    diffuseColor.rgb=mix(mix(meadow,sand,shore),rock,stone);
    diffuseColor.rgb=mix(base,diffuseColor.rgb,1.-smoothstep(165.,215.,height));
    ${snowCap ? `
    float canyonMask=smoothstep(745.,845.,p.x)*(1.-smoothstep(525.,625.,abs(p.y)))*smoothstep(2.,9.,height);
    if(canyonMask>.001){
      ${sandstone}
      diffuseColor.rgb=mix(diffuseColor.rgb,base*strataColor,canyonMask);
    }` : ''}
    ${
      snowCap
        ? `if(p.y< -740. && abs(p.x)<708.){
      float snow=smoothstep(92.,111.,height+12.*broad.r+6.*fleck.r+5.*sin(p.x*.08));
      snow*=smoothstep(740.,810.,-p.y)*(1.-smoothstep(505.,708.,abs(p.x)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.89,.98)*(1.+.22*mottling),snow);
    }`
        : ''
    }
    // Soft drifting cloud shadows sweeping across sunlit hillsides and valleys.
    if(distanceFade>.001){
      vec2 cloudUv=(p+vec2(-windTime*14.,windTime*7.5))/420.;
      float c1=texture2D(detailTex,cloudUv).b;
      float c2=texture2D(detailTex,cloudUv*2.17+vec2(.31,-.19)).b;
      float cloudShadow=smoothstep(.46,.76,c1*.6+c2*.4)*daylight*(1.-cloud*.72)*(1.-rain*.8)*distanceFade;
      diffuseColor.rgb*=1.-.22*cloudShadow;
    }
  `,
  )
}

/**
 * Dedicated Southeast Asian Archipelago terrain shader.
 * Avoids Chapter 1's hardcoded valley farmland/road/canyon coordinates and adds
 * wet-sand tidal bands, vertical karst limestone fluting, urban paving grain,
 * volcanic ash/basalt roughness variation, and drifting tropical cloud shadows.
 */
export function archipelagoGround(uniforms: Sky, farm=false) {
  return painted(
    uniforms,
    farm ? 'nanyang-paddies' : 'nanyang-archipelago-ground',
    'position',
    `
    vec2 p=vSurface.xz;
    float height=vSurface.y;
    vec2 slope=p+vec2(.38,-.59)*height;
    float distFade=1.-smoothstep(240.,780.,length(vViewPosition));
    vec4 broad=texture2D(pigment,slope/142.);
    vec4 fleck=texture2D(pigment,slope/27.);
    vec4 fine=vec4(.5);
    if(distFade>.001) fine=texture2D(pigment,slope/8.5);
    float mottling=(broad.r-.5)*.20+(fleck.r-.5)*.16+(fine.g-.5)*.14;
    vec3 base=diffuseColor.rgb;

    // Wet tidal shoreline darkening just above sea level (h in [0.0, 2.3])
    float wetBand=smoothstep(-0.3,0.4,height)*(1.-smoothstep(1.3,2.8,height+fleck.r*.6));
    base=mix(base,base*vec3(.74,.71,.66),wetBand*.62);

    // Subtle organic grain across coastal grasses, rainforest slopes & savanna
    float grassMask=smoothstep(2.6,6.0,height)*(1.-smoothstep(74.,115.,height));
    vec3 grassTex=base*(1.+mottling*1.28+.62*(fleck.b-.5)+.38*(fine.b-.5));
    if(distFade>.001) grassTex*=1.+.048*sin(.42*p.x+.31*p.y+windTime*2.0+fleck.r)*(.5+rain);
    float slopeStrata=sin(height*.95+broad.r*2.4)*distFade;
    grassTex=mix(grassTex,grassTex*vec3(.82,.78,.68)*(1.+.08*slopeStrata),smoothstep(.45,.92,abs(dFdy(height))*2.8)*grassMask*.35);
    vec3 col=mix(base*(1.+mottling*.72),grassTex,grassMask);

    // North Emerald Karst vertical limestone fluting & mossy streaks (z < -850)
    float karstMask=smoothstep(860.,1020.,-p.y)*(1.-smoothstep(560.,740.,abs(p.x)))*smoothstep(5.5,14.,height)*(1.-smoothstep(52.,68.,height));
    if(karstMask>.001){
      float flutes=sin(p.x*.28+p.y*.22+2.1*broad.r)*.5+.5;
      float strata=sin(height*.62+1.8*broad.r);
      float moss=smoothstep(.58,.86,broad.r+.18*fleck.r)*karstMask;
      col*=1.+.12*(flutes-.5)+.06*strata*distFade;
      col=mix(col,vec3(.20,.37,.22)*(1.+mottling),moss*.48);
    }

    // Center Nanyang Port granite cobble/flagstone paving with crisp mortar seams & damp patches
    float portMask=(1.-smoothstep(200.,265.,abs(p.y)))*smoothstep(-275.,-240.,p.x)*(1.-smoothstep(-34.,-22.,p.x))*smoothstep(2.0,3.0,height)*(1.-smoothstep(21.5,23.5,height));
    float benchMask=(1.-smoothstep(4.6,5.8,height))+smoothstep(10.2,11.0,height)*(1.-smoothstep(12.6,13.6,height))+smoothstep(18.2,19.0,height)*(1.-smoothstep(21.2,22.4,height));
    portMask*=clamp(benchMask,0.,1.);
    if(portMask>.001 && distFade>.001){
      vec2 tileUv=p/2.6;
      vec2 cellId=floor(tileUv+vec2(0.,.5*mod(floor(tileUv.x),2.)));
      vec2 tf=fract(tileUv+vec2(0.,.5*mod(floor(tileUv.x),2.)));
      vec2 aa=fwidth(tileUv);
      float seam=max(1.-smoothstep(.02,.08+aa.x*.5,min(tf.x,1.-tf.x)),1.-smoothstep(.02,.08+aa.y*.5,min(tf.y,1.-tf.y)));
      float blockVar=fract(sin(dot(mod(cellId,256.),vec2(12.9898,78.233)))*43758.5453)-.5;
      float damp=smoothstep(.56,.88,broad.r+.15*fleck.b);
      vec3 stoneCol=col*mix(vec3(.92,.91,.90),vec3(1.06,1.01,.93),.5+blockVar);
      stoneCol*=1.+.18*(fine.a-.5)+.14*(fleck.r-.5)+.16*blockVar*distFade-.24*seam*distFade;
      stoneCol*=mix(1.,.80,damp*.55);
      col=mix(col,stoneCol,portMask*.92);
    }

    ${farm ? `
    // Continuous contour coordinates on the actual terrain. Keep water in the
    // diffuse pass so the low sun and tree shadows still affect flooded plots.
    float u=vFarm.x;
    float bank=vFarm.z;
    float rowAA=fwidth(u)*29.;
    if(vFarm.y>.02){
      float f=fract(u);
      float tier=floor(u);
      float cycle=sin(tier*2.3+step(-25.+34.*sin((p.x-1400.)*.012),p.y)*2.);
      float crop=.5+.5*cycle;
      vec3 rice=mix(vec3(.14,.39,.061),vec3(.61,.59,.117),smoothstep(.34,1.,crop));
      float rowWave=.5+.5*cos(182.21*u+fine.r*.76+.22*sin(windTime+p.y*.35));
      float stems=(rowWave-.5)*(1.-smoothstep(.12,.8,rowAA));
      rice*=.97+.29*stems+.43*(fleck.b-.5)+.26*(broad.r-.5)+.24*(fine.g-.5);
      float rows=sin(p.x*.74+p.y*1.39+windTime*1.2+fleck.r*2.);
      float skyMix=pow(1.-clamp(normalize(cameraPosition-vSurface).y,0.,1.),2.);
      vec3 flooded=mix(vec3(.057,.214,.16),vec3(.21,.41,.39),skyMix);
      flooded*=.94+.28*(broad.r-.5)+.08*rows*distFade+.18*stems;
      float wet=1.-smoothstep(-.38,-.17,cycle);
      vec3 plot=mix(rice,flooded,wet);
      float lip=smoothstep(.015,.065,f)*(1.-smoothstep(.086,.145,f));
      float fieldTop=smoothstep(.085,.145,f)*(1.-smoothstep(.76,.815,f));
      vec3 earth=mix(vec3(.069,.139,.034),vec3(.17,.26,.057),f);
      earth*=.9+.37*(fleck.g-.5)+.43*(broad.r-.5);
      vec3 strip=mix(earth,plot,fieldTop);
      strip=mix(strip,vec3(.32,.425,.076)*(1.+mottling),lip*.95);
      float margin=smoothstep(.1,4.2,bank);
      vec3 edge=mix(vec3(.036,.17,.152)*(1.+.13*rows),earth,smoothstep(-.72,.65,bank));
      col=mix(col,mix(edge,strip,margin),smoothstep(.925,.999,vFarm.y));
    }
    ` : ''}

    // South Volcanic ash & basalt strata grain (z > 1050)
    float volMask=smoothstep(1050.,1250.,p.y)*smoothstep(26.,42.,height);
    if(volMask>.001){
      float bed=height*.46+p.x*.037+p.y*.026+broad.r*2.4+fleck.r*.66;
      float layer=smoothstep(.67,.98,sin(bed))*(1.-smoothstep(.6,2.,fwidth(bed)));
      float veins=smoothstep(.46,.8,fleck.r+.12*fine.g)*layer;
      col*=1.+volMask*(.21*layer+.3*(fine.g-.5)+.26*(fleck.r-.5));
      col+=volMask*veins*vec3(.065,.036,.013)*smoothstep(57.,80.,height);
    }

    // Soft drifting tropical cloud shadows across islands and ridges
    if(distFade>.001){
      vec2 cloudUv=(p+vec2(-windTime*13.,windTime*7.2))/440.;
      float c1=texture2D(detailTex,cloudUv).b;
      float c2=texture2D(detailTex,cloudUv*2.17+vec2(.31,-.19)).b;
      float cloudShadow=smoothstep(.46,.76,c1*.6+c2*.4)*daylight*(1.-cloud*.72)*(1.-rain*.8)*distFade;
      col*=1.-.21*cloudShadow;
    }
    diffuseColor.rgb=col;
  `, farm,
  )
}

// Keep local, metre-scaled UVs and a material ID through the static geometry merge.
const finishes = { stone: 1, plaster: 2, tile: 3, wood: 4, panes: 5, lit: 6, sandstone: 12, basalt: 13, steel: 14 }
// Rock strata use world coordinates, including on non-UV sculpted meshes.
export function rockFinish(mesh: T.Mesh, kind: 'sandstone' | 'basalt') {
  const geo = mesh.geometry
  const attr = geo.getAttribute('finish') ?? new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
  for (let i = 0; i < attr.count; i++) attr.setZ(i, finishes[kind])
  geo.setAttribute('finish', attr)
}

export function finish(mesh: T.Mesh<T.BoxGeometry | T.CylinderGeometry>, kind: keyof typeof finishes) {
  // Profile actual clay ribs across the ridge only on the visible top surface
  // and ribbed eave lips; bottom and flat gable ends stay 2 triangles each.
  if (kind === 'tile' && mesh.geometry instanceof T.BoxGeometry) {
    const { width: w, height: h, depth: d } = mesh.geometry.parameters
    if (Math.min(w, d) > 1.4 && Math.max(w, d) > 3 && h < 1.25) {
      const acrossZ = d > w
      const span = acrossZ ? d : w
      const count = Math.min(48, Math.max(4, Math.round(span / 0.68)))
      const segs = count * 2
      const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5
      const pos: number[] = [], nrm: number[] = [], uv: number[] = [], det: number[] = [], idx: number[] = []
      const pushV = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, du: number, dv: number) => {
        pos.push(x, y, z); nrm.push(nx, ny, nz); uv.push(u, v); det.push(du, dv, finishes.tile)
        return pos.length / 3 - 1
      }
      const ribY = (t: number) => hy + 0.081 * (1 - Math.cos(t * count * Math.PI * 2))
      const ribSlope = (t: number) => (-0.081 * Math.sin(t * count * Math.PI * 2) * count * Math.PI * 2) / span
      if (!acrossZ) {
        const topBase = pos.length / 3
        for (let k = 0; k <= segs; k++) {
          const t = k / segs, x = -hx + t * w, y = ribY(t), sl = ribSlope(t), len = Math.hypot(1, sl)
          pushV(x, y, -hz, sl / len, 1 / len, 0, t, 1, t * w, d)
          pushV(x, y, hz, sl / len, 1 / len, 0, t, 0, t * w, 0)
        }
        for (let k = 0; k < segs; k++) {
          const a = topBase + 2 * k
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
        }
        // Bottom (-Y)
        const b0 = pushV(-hx, -hy, -hz, 0, -1, 0, 0, 0, 0, 0)
        const b1 = pushV(hx, -hy, -hz, 0, -1, 0, 1, 0, w, 0)
        const b2 = pushV(-hx, -hy, hz, 0, -1, 0, 0, 1, 0, d)
        const b3 = pushV(hx, -hy, hz, 0, -1, 0, 1, 1, w, d)
        idx.push(b0, b1, b2, b1, b3, b2)
        // Front ribbed lip (+Z) & Back ribbed lip (-Z)
        for (const s of [1, -1]) {
          const base = pos.length / 3
          const z = s * hz
          for (let k = 0; k <= segs; k++) {
            const t = k / segs, x = -hx + t * w, y = ribY(t)
            pushV(x, y, z, 0, 0, s, t, 1, t * w, h)
            pushV(x, -hy, z, 0, 0, s, t, 0, t * w, 0)
          }
          for (let k = 0; k < segs; k++) {
            const a = base + 2 * k
            if (s > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
            else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
          }
        }
        // Flat gable/ridge ends (+X, -X)
        const px0 = pushV(hx, -hy, hz, 1, 0, 0, 0, 0, 0, 0)
        const px1 = pushV(hx, -hy, -hz, 1, 0, 0, 1, 0, d, 0)
        const px2 = pushV(hx, hy, hz, 1, 0, 0, 0, 1, 0, h)
        const px3 = pushV(hx, hy, -hz, 1, 0, 0, 1, 1, d, h)
        idx.push(px0, px1, px2, px1, px3, px2)
        const nx0 = pushV(-hx, -hy, -hz, -1, 0, 0, 0, 0, 0, 0)
        const nx1 = pushV(-hx, -hy, hz, -1, 0, 0, 1, 0, d, 0)
        const nx2 = pushV(-hx, hy, -hz, -1, 0, 0, 0, 1, 0, h)
        const nx3 = pushV(-hx, hy, hz, -1, 0, 0, 1, 1, d, h)
        idx.push(nx0, nx1, nx2, nx1, nx3, nx2)
      } else {
        const topBase = pos.length / 3
        for (let k = 0; k <= segs; k++) {
          const t = k / segs, z = -hz + t * d, y = ribY(t), sl = ribSlope(t), len = Math.hypot(1, sl)
          pushV(-hx, y, z, 0, 1 / len, sl / len, 0, 1 - t, t * d, 0)
          pushV(hx, y, z, 0, 1 / len, sl / len, 1, 1 - t, t * d, w)
        }
        for (let k = 0; k < segs; k++) {
          const a = topBase + 2 * k
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
        }
        // Bottom (-Y)
        const b0 = pushV(-hx, -hy, -hz, 0, -1, 0, 0, 0, 0, 0)
        const b1 = pushV(hx, -hy, -hz, 0, -1, 0, 1, 0, w, 0)
        const b2 = pushV(-hx, -hy, hz, 0, -1, 0, 0, 1, 0, d)
        const b3 = pushV(hx, -hy, hz, 0, -1, 0, 1, 1, w, d)
        idx.push(b0, b1, b2, b1, b3, b2)
        // Side ribbed lips (+X, -X)
        for (const s of [1, -1]) {
          const base = pos.length / 3
          const x = s * hx
          for (let k = 0; k <= segs; k++) {
            const t = k / segs, z = -hz + t * d, y = ribY(t)
            pushV(x, y, z, s, 0, 0, t, 1, t * d, h)
            pushV(x, -hy, z, s, 0, 0, t, 0, t * d, 0)
          }
          for (let k = 0; k < segs; k++) {
            const a = base + 2 * k
            if (s > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
            else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
          }
        }
        // Flat ends (+Z, -Z)
        const pz0 = pushV(-hx, -hy, hz, 0, 0, 1, 0, 0, 0, 0)
        const pz1 = pushV(hx, -hy, hz, 0, 0, 1, 1, 0, w, 0)
        const pz2 = pushV(-hx, hy, hz, 0, 0, 1, 0, 1, 0, h)
        const pz3 = pushV(hx, hy, hz, 0, 0, 1, 1, 1, w, h)
        idx.push(pz0, pz1, pz2, pz1, pz3, pz2)
        const nz0 = pushV(hx, -hy, -hz, 0, 0, -1, 0, 0, 0, 0)
        const nz1 = pushV(-hx, -hy, -hz, 0, 0, -1, 1, 0, w, 0)
        const nz2 = pushV(hx, hy, -hz, 0, 0, -1, 0, 1, 0, h)
        const nz3 = pushV(-hx, hy, -hz, 0, 0, -1, 1, 1, w, h)
        idx.push(nz0, nz1, nz2, nz1, nz3, nz2)
      }
      const sheet = new T.BufferGeometry()
      sheet.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      sheet.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3))
      sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      sheet.setAttribute('finish', new T.Float32BufferAttribute(det, 3))
      sheet.setIndex(idx)
      mesh.geometry.dispose()
      ;(mesh as T.Mesh<T.BufferGeometry>).geometry = sheet
      return mesh
    }
  }
  const geo = mesh.geometry
  const uv = geo.attributes.uv
  const detail = new Float32Array(uv.count * 3)
  for (let i = 0; i < uv.count; i++) {
    let w = 1,
      h = 1
    if (geo instanceof T.BoxGeometry) {
      const { width, height, depth } = geo.parameters
      const n = geo.attributes.normal
      w = Math.abs(n.getX(i)) > 0.99 ? depth : width
      h = Math.abs(n.getY(i)) > 0.5 ? depth : height
    } else {
      const { radiusTop, radiusBottom, height } = geo.parameters
      w = Math.round(Math.PI * (radiusTop + radiusBottom))
      h = Math.hypot(height, radiusBottom - radiusTop)
    }
    detail[3 * i] = uv.getX(i) * w
    detail[3 * i + 1] = uv.getY(i) * h
    detail[3 * i + 2] = finishes[kind]
  }
  geo.setAttribute('finish', new T.BufferAttribute(detail, 3))
  return mesh
}

export function architecture(uniforms: Sky) {
  return painted(
    uniforms,
    'valley-buildings',
    'finish',
    `
    vec2 uv=vSurface.xy;
    float kind=vSurface.z;
    float archDist=length(vViewPosition);
    vec4 dust=vec4(.5);
    if(archDist<460.) dust=texture2D(pigment,uv/6.);
    vec4 wash=texture2D(pigment,uv/19.+vec2(.17,.43));
    float value=1.;
    vec3 warmTint=vec3(1.);
    if(kind>.5 && kind<6.5 && (archDist<460. || kind>4.5)){
      vec2 size=kind<1.5?vec2(2.65,1.24):kind<2.5?vec2(3.2,2.4):vec2(.68,.56);
      vec2 cell=uv/size;
      vec2 aa=fwidth(cell);
      if(kind<1.5) cell.x+=.5*mod(floor(cell.y),2.);
      vec2 f=fract(cell);
      vec2 border=min(f,1.-f);
      float tint=fract(sin(dot(mod(floor(cell),256.),vec2(17.13,31.7)))*435.8)-.5;
      vec2 joint=(1.-smoothstep(vec2(.015),vec2(.048)+aa*.45,border))*(1.-smoothstep(vec2(.08),vec2(.48),aa));
      float fade=1.-smoothstep(.28,1.,max(aa.x,aa.y));
      float grain=(dust.r-.5)*.085+(dust.g-.5)*.13;
      if(kind<1.5){
        // Dressed ashlar masonry stone with deeper mortar joints & warm-cool block variation
        value=1.+grain+fade*(tint*.34+.12*(f.y-.5))-.46*max(joint.x,joint.y);
        warmTint=mix(vec3(.94,.93,.91),vec3(1.06,1.01,.94),.5+tint);
      }else if(kind<2.5){
        // Weathered tropical lime plaster with damp lower moss patina & rain streaking
        float plasterWash=(wash.r-.5)*.18+(dust.r-.5)*.09+(dust.g-.5)*.08;
        float rainStreak=sin(uv.x*1.7+wash.r*5.2)*.5+.5;
        float streakMask=smoothstep(.45,.92,wash.g)*rainStreak;
        float basePatina=1.-smoothstep(0.,2.2,uv.y);
        value=.97+plasterWash-.22*basePatina-.09*streakMask;
        warmTint=mix(vec3(1.02,1.00,.97),vec3(.88,.87,.78),basePatina*.65+streakMask*.28);
      }else if(kind<3.5){
        // Sculpted overlapping barrel roof tiles with crisp ridge highlight, deep lap shadow & mossy patina
        float barrel=.5-.5*cos(f.x*6.28318);
        float tileMoss=smoothstep(.60,.92,wash.r+.22*dust.r);
        value=.90+grain+fade*(tint*.28+(barrel-.5)*.40+.38*(.5-f.y))-.56*joint.y-.20*joint.x;
        warmTint=mix(vec3(.93,.95,.96),vec3(1.06,1.00,.92),.5+tint);
        warmTint=mix(warmTint,vec3(.78,.82,.72),tileMoss*.32);
      }else if(kind<4.5){
        // Warm timber planks with organic grain streaks
        float band=uv.x*2.4;
        value=.98+grain+.24*(dust.r-.5)+(.11*sin(band*15.+dust.r*4.)-.36*step(.90,fract(band)))*(1.-smoothstep(.05,.45,fwidth(band)));
        warmTint=mix(vec3(.95,.92,.88),vec3(1.05,1.00,.93),wash.r);
      }else if(kind<5.5){
        vec2 pane=abs(fract(uv/vec2(1.7,2.8))-.5);
        value=1.-.76*step(.439,max(pane.x,pane.y))*fade;
      }else{
        // Warm glowing windows with delicate cross-mullions & cozy interior depth
        vec2 wCell=uv/vec2(1.15,1.35);
        vec2 wAa=fwidth(wCell);
        vec2 wf=abs(fract(wCell)-.5);
        float wFade=1.-smoothstep(.22,.85,max(wAa.x,wAa.y));
        float muntin=step(.44,max(wf.x,wf.y))*wFade;
        float glowGrad=.88+.22*(1.-smoothstep(0.,2.5,uv.y))+.08*(wash.r-.5);
        value=mix(glowGrad,.38,muntin*.72);
      }
    }
    if(kind>13.5){
      vec2 plate=uv/vec2(5.4,1.55);
      plate.x+=.5*mod(floor(plate.y),2.);
      vec2 edge=min(fract(plate),1.-fract(plate));
      float weld=1.-smoothstep(.008,.037,min(edge.x*3.,edge.y));
      float rust=smoothstep(.61,.83,texture2D(detailTex,uv*vec2(.55,.095)).r+.17*dust.g);
      value=1.+.27*(wash.r-.5)-.21*weld*(1.-smoothstep(.08,.4,fwidth(plate.y)));
      warmTint=mix(vec3(1.),vec3(1.62,.74,.44),rust*.67);
    }else if(kind>12.5){
      vec2 face=vAirPoint.xz+vAirPoint.y*vec2(.64,-.32);
      vec4 basalt=texture2D(detailTex,face/8.);
      float tide=smoothstep(.52,3.15,vAirPoint.y+basalt.r);
      value=(.61+.39*tide)*(1.+.45*(basalt.r-.5)+.26*(basalt.g-.5)+.085*sin(vAirPoint.y*5.+basalt.b*2.));
      warmTint=mix(vec3(.69,.94,.91),vec3(1.05,1.,.93),tide);
    }else if(kind>11.5){
      ${sandstone}
      warmTint=strataColor;
      value=1.+.32*(erosion.r-.5)-.25*incision;
    }else if(kind>8.5){
      // Pisé lifts are continuous across the tower corners. Eroded lime
      // plaster reveals staggered mud bricks only where its surface has worn.
      vec2 offset=vAirPoint.xz+vAirPoint.y*vec2(.31,.22);
      vec4 clay=texture2D(detailTex,offset/21.);
      vec4 grit=texture2D(detailTex,uv/5.3);
      float wear=clay.b*.61+clay.r*.27+grit.r*.12;
      float visible=1.-smoothstep(.11,.61,max(fwidth(uv.x),fwidth(uv.y)));
      float bed=uv.y*.93+.065*(clay.r-.5)+.052*(grit.r-.5);
      float joint=abs(fract(bed+.5)-.5);
      float seam=(1.-smoothstep(.008,.048+fwidth(bed)*.43,joint))*visible;
      float lift=fract(sin(floor(bed)*17.17)*135.63)-.5;
      vec2 brick=vec2(uv.x*.93,uv.y*2.36)+.064*grit.rg;
      brick.x+=.5*mod(floor(brick.y),2.);
      vec2 edge=abs(fract(brick+.5)-.5);
      float mortar=(1.-smoothstep(.016,.09,min(edge.x,edge.y)))*visible;
      float wornClay=smoothstep(.52,.68,wear);
      float stains=texture2D(detailTex,vec2(uv.x/10.,uv.y/55.)).r;
      float foot=1.-smoothstep(-.3,2.8,uv.y+1.35*(clay.r-.5));
      float chips=smoothstep(.62,.77,grit.g)*visible;
      value=1.+.42*(clay.r-.5)+.39*(wear-.5)+.36*(grit.g-.5)-.18*chips;
      if(kind<10.5){
        float bare=kind<9.5?.95:.23;
        value+=bare*(.16*lift-.26*seam)+.25*(stains-.5)-.27*foot;
        value-=wornClay*(.12+.28*mortar)*(kind<9.5?.47:1.);
        warmTint=mix(vec3(1.07,1.08,1.04),vec3(.90,.79,.72),wornClay*.75+foot*.24);
      }else{
        value+=.28*(grit.r-.5)+.15*(clay.b-.5);
        warmTint=mix(vec3(1.),vec3(1.07,1.12,1.21),wornClay);
      }
    }else if(kind>6.5){
      // Metric coordinates run along the contours and across each paddy.
      float stalk=uv.y*1.12+.065*sin(uv.x*1.8+windTime);
      float line=smoothstep(.18,.44,abs(fract(stalk)-.5));
      float fadeRows=1.-smoothstep(.06,.68,fwidth(stalk));
      float wave=sin(uv.x*3.7+uv.y*.6+wash.r*5.+windTime*1.6);
      value=kind<7.5 ? 1.+(.21-.45*line)*fadeRows+.38*(dust.b-.5)
                      : 1.+.11*wave*fadeRows+.28*(wash.r-.5);
    }else if(kind>4.5){
      float flicker=fract(sin(dot(floor(uv*.45),vec2(12.9898,78.233)))*43758.5453);
      float dusk=1.-smoothstep(0.,.45+flicker*.32,daylight);
      vec3 glow=mix(vec3(1.,.52,.14),vec3(.96,.19,.035),
        (1.-smoothstep(.045,.28,diffuseColor.g))*smoothstep(.36,.65,diffuseColor.r));
      totalEmissiveRadiance+=glow*(.055+dusk*1.23)*value;
    }
    diffuseColor.rgb*=warmTint*value;
  `,
  )
}
