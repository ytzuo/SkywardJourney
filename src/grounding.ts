import * as T from 'three'

// Static field in world space. Only inhabited 30 m squares have backing pixels.
// Two guard pixels on every edge keep linear filtering inside the correct tile.
const fields = new WeakMap<T.Object3D,Map<number,Uint8Array>>()
const lamps = new WeakMap<T.Object3D,number[]>()
function root(o:T.Object3D) {
  while(o.parent) o=o.parent
  return o
}
export function mark(o:T.Object3D,x:number,y:number,z:number,rx:number,rz:number,
  shadow:number,light=0,wear=0) {
  const key=root(o)
  if(!fields.has(key)) fields.set(key,new Map())
  const tiles=fields.get(key)!
  const p=o.localToWorld(new T.Vector3(x,y,z))
  const e=o.matrixWorld.elements
  const sx=Math.hypot(e[0],e[2]), sz=Math.hypot(e[8],e[10])
  const c=e[0]/sx,s=e[2]/sx
  rx*=sx; rz*=sz
  const dx=Math.abs(rx*c)+Math.abs(rz*s), dz=Math.abs(rx*s)+Math.abs(rz*c)
  for(let j=Math.floor((p.z-dz-1)/30);j<=Math.floor((p.z+dz+1)/30);j++)
    for(let i=Math.floor((p.x-dx-1)/30);i<=Math.floor((p.x+dx+1)/30);i++) {
      const id=(j+96)*192+i+96
      const ox=p.x-i*30,oz=p.z-j*30
      let data=tiles.get(id)
      for(let b=Math.max(0,Math.floor((oz-dz)*2)+2);b<64 && b<(oz+dz)*2+2;b++)
        for(let a=Math.max(0,Math.floor((ox-dx)*2)+2);a<64 && a<(ox+dx)*2+2;a++) {
          const u=(a-1.5)*.5-ox,v=(b-1.5)*.5-oz
          const across=(u*c+v*s)/rx, along=(v*c-u*s)/rz
          const f=1-across*across-along*along
          if(f<=0) continue
          if(!data) tiles.set(id,data=new Uint8Array(64*64*4))
          const n=(b*64+a)*4
          const ao=shadow*f*255, glow=light*f*f*255, dirt=wear*f*255
          if(Math.max(ao,glow,dirt)>Math.max(data[n],data[n+1],data[n+2]))
            data[n+3]=T.MathUtils.clamp(Math.round(p.y+8),0,255)
          data[n]=Math.max(data[n],ao)
          data[n+1]=Math.max(data[n+1],glow)
          data[n+2]=Math.max(data[n+2],dirt)
        }
    }
}
export function lantern(o:T.Object3D,x:number,y:number,z:number,floor:number) {
  const k=root(o)
  if(!lamps.has(k)) lamps.set(k,[])
  lamps.get(k)!.push(...o.localToWorld(new T.Vector3(x,y,z)).toArray())
  mark(o,x,floor,z,5,4,0,.74)
}
export function finishGrounding(scene:T.Scene,uniforms:Record<string,T.IUniform>,region:number) {
  const tiles=fields.get(scene) ?? new Map<number,Uint8Array>()
  const index=new Uint8Array(192*192*4)
  const cols=Math.max(1,Math.ceil(Math.sqrt(tiles.size)))
  const size=cols*64
  const atlas=new Uint8Array(size*size*4)
  let slot=0
  for(const [id,data] of tiles) {
    const x=slot%cols,y=Math.floor(slot/cols)
    index.set([x,y,255,255],id*4)
    for(let r=0;r<64;r++) atlas.set(data.subarray(r*256,(r+1)*256),((64*y+r)*size+x*64)*4)
    slot++
  }
  fields.delete(scene)
  const lookup=new T.DataTexture(index,192,192), field=new T.DataTexture(atlas,size,size)
  field.minFilter=field.magFilter=T.LinearFilter
  lookup.needsUpdate=field.needsUpdate=true
  Object.assign(uniforms,{streetIndex:{value:lookup},streetMap:{value:field},
    streetInfo:{value:new T.Vector2(cols,region)}})
  const positions=lamps.get(scene)
  lamps.delete(scene)
  if(!positions?.length) return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const material=new T.ShaderMaterial({
    uniforms:{daylight:uniforms.daylight,resolution:{value:new T.Vector2()}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform vec2 resolution;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xyz-=normalize(p.xyz)*.72;
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(resolution.y*projectionMatrix[1][1]*2.5/max(1.,-p.z),1.,200.);
    }`,
    fragmentShader:`uniform float daylight;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      float a=pow(max(0.,1.-r),3.)*(1.-smoothstep(.02,.49,daylight));
      gl_FragColor=vec4(1.,.52,.15,a*.62);
    }`
  })
  const points=new T.Points(geo,material)
  points.name='street-lanterns'
  points.onBeforeRender=renderer=>renderer.getDrawingBufferSize(material.uniforms.resolution.value)
  // The scene teardown disposes geometries, including this shared batch.
  geo.addEventListener('dispose',()=>{
    lookup.dispose()
    field.dispose()
    material.dispose()
  })
  scene.add(points)
}
