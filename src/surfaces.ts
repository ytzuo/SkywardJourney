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
function painted(uniforms: Sky, key: string, vertex: 'position' | 'finish', fragment: string) {
  const m = matte.clone()
  m.customProgramCacheKey = () => key
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.uniforms.pigment = { value: grain }
    const attribute = vertex === 'finish' ? 'attribute vec3 finish;\n' : ''
    shader.vertexShader =
      attribute +
      'varying vec3 vSurface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSurface = ' + vertex + ';',
      )
    shader.fragmentShader =
      'varying vec3 vSurface; uniform sampler2D pigment; uniform float windTime,rain,daylight,cloud;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + fragment)
  }
  return m
}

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
    vec4 broad=texture2D(pigment,slope/148.);
    vec4 fleck=texture2D(pigment,slope/29.);
    vec4 fine=texture2D(pigment,slope/9.);
    float mottling=(broad.r-.5)*.22+(fleck.r-.5)*.17+(fine.g-.5)*.15;
    float shore=1.-smoothstep(1.4,3.5,height+fleck.r-.5);
    float stone=smoothstep(69.,126.,height+14.*broad.r);
    vec3 base=diffuseColor.rgb;
    float valleyMask=(1.-smoothstep(685.,815.,max(abs(p.x),abs(p.y))))*smoothstep(1.5,6.5,height)*(1.-smoothstep(54.,86.,height));
    float hillShade=.86+.14*cos(p.x*.038+sin(p.y*.05));
    float patchField=sin(.04*p.x+.025*p.y)+cos(.034*p.y-.02*p.x)+(broad.r-.5)*.62+(fleck.r-.5)*.22;
    vec3 meadowBase=base;
    meadowBase=mix(meadowBase,vec3(.084,.296,.117)*hillShade,smoothstep(-.18,-.92,patchField)*valleyMask);
    meadowBase=mix(meadowBase,vec3(.665,.468,.086)*hillShade,smoothstep(.20,.96,patchField)*valleyMask);
    vec3 meadow=meadowBase*(1.+mottling+.58*(fleck.b-.5)+.33*(fine.b-.5));
    meadow*=1.+.054*sin(.48*p.x+.29*p.y+windTime*2.2+fleck.r)*(.6+rain);
    meadow+=vec3(.064,.033,.002)*smoothstep(.65,.94,broad.r);
    // Cultivated strips on the east bank, cut by the mill lane.
    vec2 field=mat2(.96,.28,-.28,.96)*(p-vec2(151.,114.));
    float edge=max(abs(field.x)-19.,abs(field.y)-44.)+fleck.r;
    float row=.5+.5*cos(field.x*3.4+sin(field.y*.1+windTime*1.5));
    float rows=mix(row,.5,smoothstep(.35,1.6,fwidth(field.x)));
    vec3 crop=mix(vec3(.68,.395,.075),vec3(.29,.415,.075),step(0.,field.y));
    float plot=(1.-smoothstep(-2.,0.,edge))*smoothstep(.65,1.6,abs(field.y));
    meadow=mix(meadow,crop*(.81+.34*rows+mottling+.36*(fleck.b-.5)),plot*.92);
    float track=abs(p.y-111.-7.*sin((p.x-86.)*.075));
    float path=(1.-smoothstep(1.45,2.45,track+fleck.r*.65))*smoothstep(76.,87.,p.x)*(1.-smoothstep(216.,234.,p.x));
    meadow=mix(meadow,vec3(.74,.48,.22)*(1.+mottling+.46*(fine.a-.5)),path);
    vec3 sand=vec3(.79,.565,.282)*(1.+mottling+.55*(fleck.a-.5));
    float distanceFade=1.-smoothstep(200.,650.,length(vViewPosition));
    float strata=sin(height*.83+p.x*.15+1.7*broad.r)*(1.-smoothstep(.4,2.,fwidth(height)));
    vec3 rock=base*(1.+distanceFade*(mottling+.28*(fleck.a-.5)+.07*strata));
    diffuseColor.rgb=mix(mix(meadow,sand,shore),rock,stone);
    float canyonMask=smoothstep(745.,845.,p.x)*(1.-smoothstep(525.,625.,abs(p.y)));
    if(canyonMask>.001){
      float layers=sin(height*.48+sin(p.x*.045)*1.6)+.35*sin(height*1.13);
      diffuseColor.rgb*=1.+.14*layers*canyonMask;
    }
    diffuseColor.rgb=mix(base,diffuseColor.rgb,1.-smoothstep(165.,215.,height));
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
    vec2 cloudUv=(p+vec2(-windTime*14.,windTime*7.5))/420.;
    float c1=texture2D(pigment,cloudUv).r;
    float c2=texture2D(pigment,cloudUv*.47+vec2(.31,-.19)).r;
    float cloudShadow=smoothstep(.46,.76,c1*.6+c2*.4)*daylight*(1.-cloud*.72)*(1.-rain*.8);
    diffuseColor.rgb*=1.-.22*cloudShadow;
  `,
  )
}

// Keep local, metre-scaled UVs and a material ID through the static geometry merge.
const finishes = { stone: 1, plaster: 2, tile: 3, wood: 4, panes: 5, lit: 6 }
export function finish(mesh: T.Mesh<T.BoxGeometry | T.CylinderGeometry>, kind: keyof typeof finishes) {
  const geo = mesh.geometry
  const uv = geo.attributes.uv
  const detail = new Float32Array(uv.count * 3)
  for (let i = 0; i < uv.count; i++) {
    let w = 1,
      h = 1
    if (geo instanceof T.BoxGeometry) {
      const { width, height, depth } = geo.parameters
      const n = geo.attributes.normal
      w = Math.abs(n.getX(i)) > 0.5 ? depth : width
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
    vec4 dust=texture2D(pigment,uv/6.);
    vec4 wash=texture2D(pigment,uv/19.+vec2(.17,.43));
    float value=1.;
    vec3 warmTint=vec3(1.);
    if(kind>.5){
      vec2 size=kind<1.5?vec2(2.65,1.24):kind<2.5?vec2(3.2,2.4):vec2(.68,.56);
      vec2 cell=uv/size;
      vec2 aa=fwidth(cell);
      cell.x+=.5*mod(floor(cell.y),2.);
      vec2 f=fract(cell);
      vec2 border=min(f,1.-f);
      float tint=fract(sin(dot(mod(floor(cell),256.),vec2(17.13,31.7)))*435.8)-.5;
      vec2 joint=(1.-smoothstep(vec2(.015),vec2(.048)+aa*.45,border))*(1.-smoothstep(vec2(.08),vec2(.48),aa));
      float fade=1.-smoothstep(.28,1.,max(aa.x,aa.y));
      float grain=(dust.r-.5)*.085+(dust.g-.5)*.13;
      if(kind<1.5){
        // Dressed ashlar masonry stone with subtle warm-cool block variation
        value=1.+grain+fade*(tint*.28+.10*(f.y-.5))-.38*max(joint.x,joint.y);
        warmTint=mix(vec3(.96,.95,.93),vec3(1.04,1.01,.96),.5+tint);
      }else if(kind<2.5){
        // Painterly hand-troweled lime plaster / shikkui stucco (no harsh brick grid!)
        float plasterWash=(wash.r-.5)*.12+(dust.r-.5)*.06+(dust.g-.5)*.06;
        float basePatina=1.-smoothstep(0.,1.6,uv.y);
        value=.98+plasterWash-.08*basePatina;
        warmTint=mix(vec3(1.02,1.00,.97),vec3(.97,.95,.92),wash.b);
      }else if(kind<3.5){
        // Sculpted overlapping barrel roof tiles with crisp ridge highlight & deep lap shadow
        float barrel=.5+.5*cos(f.x*6.28318);
        value=.91+grain+fade*(tint*.24+(barrel-.5)*.36+.34*(.5-f.y))-.48*joint.y-.16*joint.x;
        warmTint=mix(vec3(.95,.96,.98),vec3(1.05,1.00,.94),.5+tint);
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
    if(kind>4.5){
      float flicker=fract(sin(dot(floor(uv*.45),vec2(12.9898,78.233)))*43758.5453);
      float dusk=smoothstep(.45+flicker*.32,0.,daylight);
      totalEmissiveRadiance+=vec3(1.,.52,.14)*(.14+dusk*1.95)*value;
    }
    diffuseColor.rgb*=warmTint*value;
  `,
  )
}
