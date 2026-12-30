import * as T from 'three'
import { detailLayer } from './water'

type Species = 'grass' | 'wheat' | 'rice'
type Sky = Record<string,T.IUniform>
const {sin,cos}=Math

// Tapered, bent leaves and seed heads share a single mesh per species.
export function plantGeometry(kind:Species) {
  const pos:number[]=[], colors:number[]=[], indices:number[]=[]
  const paint=new T.Color()
  function point(x:number,y:number,z:number,color:number) {
    pos.push(x,y,z)
    paint.setHex(color).toArray(colors,colors.length)
    return pos.length/3-1
  }
  function blade(x:number,y:number,z:number,a:number,h:number,r:number,w:number,base:number,tip:number) {
    const ux=cos(a), uz=sin(a)
    const i=point(x-uz*w,y,z+ux*w,base)
    point(x+uz*w,y,z-ux*w,base)
    point(x+ux*r*.26-uz*w*.68,y+h*.7,z+uz*r*.26+ux*w*.68,tip)
    point(x+ux*r*.26+uz*w*.68,y+h*.7,z+uz*r*.26-ux*w*.68,tip)
    point(x+ux*r,y+h,z+uz*r,tip)
    indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4)
  }
  const wheat=kind==='wheat', grass=kind==='grass'
  for(let i=0;i<(grass?11:wheat?4:9);i++){
    const a=i*2.4, d=grass?.12+.38*(i%4)/3:.04
    blade(cos(a)*d,-.09,sin(a)*d,a,(grass?.58:wheat?1:1.22)+.19*cos(i*12.9+1),
      grass?.42:wheat?.3:.58,grass?.062:.047,wheat?0x916326:0x365120,wheat?0xe2b54a:i%2?0x9cbf47:0x75a343)
  }
  if(!grass) for(let j=0;j<(wheat?1:3);j++){
    const a=j*2.4, x=.17*cos(a),z=.17*sin(a),h=(wheat?1.42:1.23)+.12*sin(a)
    for(const angle of [a,a+Math.PI/2])
      blade(0,-.1,0,angle,h+.23,0,.024,wheat?0xb27b23:0x5d8023,0xf3cd63)
    // Paired spikelets on a vertical rachis, or drooping rice panicles.
    let previous=-1
    for(let i=0;i<7;i++){
      const t=i/6, side=i%2?1:-1
      const px=wheat?0:x*t*3, pz=wheat?0:z*t*3
      const y=h+(wheat?t*.43:.12+.24*t-.55*t*t)
      const left=point(px-.014*sin(a),y,pz+.014*cos(a),0xd9b74b)
      point(px+.014*sin(a),y,pz-.014*cos(a),0xe3c554)
      if(previous>=0)indices.push(previous,previous+1,left,left,previous+1,left+1)
      previous=left
      const angle=wheat?i*2.4:a+side*.86
      blade(px,y,pz,angle,wheat?.15:-.15,wheat?.098:.12,.052,0xb57924,0xffdf79)
      if(wheat) blade(px,y+.05,pz,angle,.33,.14,.009,0xd79e2c,0xffea91)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function plantMaterial(sky:Sky,range:number) {
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94})
  m.onBeforeCompile=shader=>{
    shader.uniforms.windTime=sky.windTime
    shader.uniforms.rain=sky.rain
    shader.uniforms.reach={value:range}
    shader.vertexShader='uniform float windTime,rain,reach;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 base=instanceMatrix[3].xyz;
      float gust=sin(dot(base.xz,vec2(.32,.15))+windTime*2.2)+.35*sin(base.z*.57-windTime*3.4);
      float strength=max(0.,position.y);
      vec2 wind=vec2(1.,.38)*gust*(.075+.07*rain)*strength*strength;
      transformed+=transpose(mat3(instanceMatrix))*vec3(wind.x,0.,wind.y);
      transformed*=1.-smoothstep(.73*reach,reach,distance(cameraPosition,base));
    `)
  }
  return m
}

export function wheatRows(scene:T.Scene,sky:Sky,height:(x:number,z:number)=>number) {
  const crop=new T.InstancedMesh(plantGeometry('wheat'),plantMaterial(sky,240),6000)
  crop.name='wheat-ears'
  crop.receiveShadow=true
  crop.layers.set(detailLayer)
  crop.count=0
  const dummy=new T.Object3D(), tint=new T.Color()
  for(let row=0;row<10;row++) for(let col=0;col<7;col++){
    const end=85-1.5*cos(row)
    for(let z=65+3*cos(row*.52)+col*.046;z<end-.65;z+=.36){
      const i=crop.count++, x=104+row*4+(col-3)*.49+.8*sin(z*.17)+.1*sin(i*18)
      const pz=z+.11*cos(i*2.7)
      dummy.position.set(x,height(x,pz),pz)
      dummy.rotation.set(.08*cos(i),i*2.4,.11*sin(i*.6))
      dummy.scale.setScalar(.94+.12*sin(i*73))
      dummy.updateMatrix()
      crop.setMatrixAt(i,dummy.matrix)
      crop.setColorAt(i,tint.setScalar(.8+.18*cos(i*12)+.13*sin(x*.51+z)))
    }
  }
  scene.add(crop)
  const middle=new T.Vector3(122,24,75)
  return (eye:T.Vector3)=>{crop.visible=eye.distanceToSquared(middle)<275**2}
}

// Reuse a bounded pool of cells. World-space seeds keep each tuft rooted when
// the camera turns back. Only the newly exposed strip needs terrain queries.
export function meadow(scene:T.Scene,sky:Sky,height:(x:number,z:number)=>number,
  allowed:(x:number,z:number,h:number)=>boolean, dry=false, maxCellsPerFrame=Infinity) {
  const geo=plantGeometry('grass'), mat=plantMaterial(sky,79)
  const cells=Array.from({length:25},()=>{
    const batch=new T.InstancedMesh(geo,mat,480)
    batch.name='meadow'
    batch.receiveShadow=true
    batch.layers.set(detailLayer)
    batch.count=0
    scene.add(batch)
    return {batch,x:Infinity,z:Infinity}
  })
  const dummy=new T.Object3D(), color=new T.Color()
  let lastCx=Infinity, lastCz=Infinity
  return (eye:T.Vector3)=>{
    const cx=Math.floor(eye.x/40),cz=Math.floor(eye.z/40)
    const dirty:[number,number,number][] = []
    for(let x=cx-2;x<=cx+2;x++)for(let z=cz-2;z<=cz+2;z++){
      const cell=cells[((x%5+5)%5)*5+(z%5+5)%5]
      if(cell.x===x && cell.z===z)continue
      dirty.push([x,z,(x-cx)*(x-cx)+(z-cz)*(z-cz)])
    }
    if(!dirty.length){ lastCx=cx; lastCz=cz; return }
    const continuous = maxCellsPerFrame < Infinity && Math.abs(cx-lastCx)<=2 && Math.abs(cz-lastCz)<=2
    if(continuous && dirty.length > maxCellsPerFrame){
      dirty.sort((a,b)=>a[2]-b[2])
      dirty.length = maxCellsPerFrame
    }
    for(const [x,z] of dirty){
      const cell=cells[((x%5+5)%5)*5+(z%5+5)%5], batch=cell.batch
      cell.x=x; cell.z=z
      let seed=Math.imul(x,73856093)^Math.imul(z,19349663)
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      batch.count=0
      for(let i=0;i<120;i++){
        const px=(x+rand())*40,pz=(z+rand())*40, h=height(px,pz)
        if(h<1.5 || h>112 || !allowed(px,pz,h))continue
        const size=.68+rand()*.75
        for(let j=0;j<4;j++){
          const u=px+rand()*1.5-.75,v=pz+rand()*1.5-.75,y=height(u,v)
          if(y<1.4 || Math.abs(y-h)>.42)continue
          dummy.position.set(u,y-.04,v)
          dummy.scale.setScalar(size*(.72+rand()*.52))
          dummy.rotation.y=rand()*6.28
          dummy.updateMatrix()
          batch.setMatrixAt(batch.count,dummy.matrix)
          batch.setColorAt(batch.count++,color.setHex(dry?0xffbd69:0xd9f2be).multiplyScalar(.6+rand()*.64))
        }
      }
      batch.visible=batch.count>0
      batch.instanceMatrix.needsUpdate=true
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true
      batch.computeBoundingSphere()
    }
    lastCx=cx; lastCz=cz
  }
}
