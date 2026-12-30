import * as T from 'three'

// Seamless, band-limited noise. High and low frequency fields share a sampler
// with a softer cloud field and independent grain. Generated once, no downloads.
function detailMap() {
  const n=256
  const rgba=new Uint8Array(n*n*4)
  const field=new Float32Array(n*n)
  let seed=709
  for(let i=0;i<field.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    field[i]=seed/4294967296
  }
  const smooth=(x:number)=>x*x*(3-2*x)
  const sample=(x:number,y:number,period:number)=>{
    const u=x*period/n, v=y*period/n, i=Math.floor(u), j=Math.floor(v)
    const x1=(i+1)%period, y1=(j+1)%period
    const s=smooth(u-i), t=smooth(v-j)
    const a=field[i+j*n]*(1-s)+field[x1+j*n]*s
    const b=field[i+y1*n]*(1-s)+field[x1+y1*n]*s
    return a+(b-a)*t
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const k=y*n+x
    const a=sample(x,y,4), b=sample(x,y,8), c=sample(x,y,16)
    const d=sample(x,y,32), e=sample(x,y,64), f=sample(x,y,128)
    rgba[k*4]=255*(0.45*c+0.31*d+0.16*e+0.08*f)
    rgba[k*4+1]=255*(0.44*e+0.34*f+0.22*field[k])
    rgba[k*4+2]=255*(0.46*a+0.27*b+0.15*c+0.08*d+0.04*e)
    rgba[k*4+3]=255*field[k]
  }
  const map=new T.DataTexture(rgba,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=2
  map.needsUpdate=true
  return map
}
export const detailTexture=detailMap()

// Surface gradient in view space. Using the actual projected derivatives also
// handles mirrored roofs, arbitrary wall orientations and non-uniform scales.
export const reliefShader = `
  if(viewDist<395.){
    vec3 dpX = -dFdx(vViewPosition), dpY = -dFdy(vViewPosition);
    vec3 across = cross(dpY,normal), along = cross(normal,dpX);
    float jac = dot(dpX,across);
    vec3 slopeGrad = across*dFdx(reliefHeight) + along*dFdy(reliefHeight);
    vec3 detailGrad = sign(jac)*slopeGrad/max(abs(jac),1.e-7);
    normal=normalize(normal-detailGrad/max(1.,length(detailGrad)*1.7));
  }
  roughnessFactor=clamp(surfaceRoughness,.18,1.);
`

export const groundRelief = `
  float viewDist = length(vViewPosition);
  float closeDetail = 1.-smoothstep(80.,380.,viewDist);
  vec4 chips = vec4(.5);
  vec4 geology = vec4(.5);
  float seam = 0.;
  if(closeDetail>.001 || vSurface.y<3.0){
    vec2 reliefUV = vSurface.xz + vSurface.y*vec2(.57,.38);
    chips = texture2D(detailTex,reliefUV/12.);
    if(closeDetail>.001){
      geology = texture2D(detailTex,(reliefUV.yx+vec2(-.61,.42)*vSurface.y)/57.);
      float rockFace=1.-smoothstep(.48,.88,abs(dot(normalize(vNormal),viewMatrix[1].xyz)));
      float ridge=abs(fract(vSurface.y*.21+1.3*geology.r+.18*chips.b)-.5);
      seam=(1.-smoothstep(.015,.095,ridge))*(1.-smoothstep(.15,1.,fwidth(vSurface.y)))*rockFace;
    }
  }
  float wet = max(rain*.7,1.-smoothstep(.1,2.4,vSurface.y+chips.r*.5));
  float snowCover=smoothstep(.54,.78,diffuseColor.b)*smoothstep(.51,.71,diffuseColor.r);
  seam*=1.-snowCover;
  closeDetail*=1.-.64*snowCover;
  float reliefHeight=closeDetail*(.036*chips.g+.105*chips.r+.17*geology.r-.094*seam);
  float surfaceRoughness=.93-.47*wet+.12*(chips.g-.5);
  if(closeDetail>.001) diffuseColor.rgb*=1.+closeDetail*(.32*(geology.b-.5)+.28*(chips.r-.5)+.21*(chips.g-.5)-.27*seam)-.14*wet;
  else diffuseColor.rgb*=1.-.14*wet;
`

export const buildingRelief = `
  float viewDist = length(vViewPosition);
  float nearSurface=1.-smoothstep(64.,310.,viewDist);
  vec4 pores=vec4(.5);
  if(nearSurface>.001) pores=texture2D(detailTex,uv/4.2);
  float reliefHeight=.008*(pores.g-.5);
  float surfaceRoughness=.84-.22*rain;
  if(kind>8.5){
    reliefHeight=.115*(value-1.)+.026*(pores.r-.5);
    surfaceRoughness=kind>13.5?.53:kind>12.5?.48+.42*smoothstep(.5,3.,vAirPoint.y):.97-.14*rain;
  }else if(kind>.5 && kind<4.5){
    float grainVariation=pores.r*.68+pores.g*.32-.5;
    diffuseColor.rgb*=1.+.24*nearSurface*grainVariation;
    reliefHeight+=kind<1.5 ? .058*(value-1.)+.024*grainVariation :
      kind<2.5 ? .015*grainVariation : kind<3.5 ? .081*(value-1.) : .023*(value-1.);
    surfaceRoughness+=.13*grainVariation-(kind>2.5?.16:0.);
  }else if(kind>4.5 && kind<6.5){
    surfaceRoughness=.23;
    reliefHeight=.008*value;
  }
  reliefHeight*=nearSurface;
`
