import { mark } from './grounding'
import * as T from 'three'
import { valleyRoads } from './roads'
import { group, box, rod, tube, oval, mesh } from './shapes'
import { finish } from './surfaces'

type Height = (x:number,z:number)=>number
export const campSite = { x:112, z:248, y:4.6 }
export const lanes: [number,number][][] = [
  [[85,105],[98,114],[116,121],[144,119],[179,125],[201,149],[166,190],[156,220],[124,245]],
  [[228,122],[203,110],[188,92],[165,30],[154,-17],[153,-58],[143,-85],[131,-90],[117,-90]],
  [[-196,175],[-192,92],[-173,12],[-193,-32],[-219,-68],[-215,-86],[-203,-90],[-189,-90]],
]
const curves = lanes.map(lane=>new T.CatmullRomCurve3(lane.map(([x,z])=>new T.Vector3(x,0,z))))
// Elevations are terrain elevations. The trail crown adds 42 cm and meets
// the stone bridge at 24.75 m. Index short lane samples just once at startup.
const elevations = [
  [4.2,11,17.2,23,25,17,8,7,4.6],
  [24.16,26,27,21,19,21,23.8,24.33,24.33],
  [15,28,25,21,22,24,24.33,24.33],
]
const cells = new Map<number,T.Vector3[]>()
const key = (x:number,z:number) => Math.floor(x/32)*512+Math.floor(z/32)
curves.forEach((curve,lane)=>{
  const n=Math.ceil(curve.getLength()/2)
  for(let i=0;i<=n;i++) {
    const t=curve.getUtoTmapping(i/n,0)
    const p=curve.getPoint(t)
    const h=elevations[lane]
    const f=t*(h.length-1), j=Math.min(h.length-2,Math.floor(f))
    p.y=T.MathUtils.lerp(h[j],h[j+1],f-j)
    for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) {
      const id=key(p.x+32*a,p.z+32*b)
      const cell=cells.get(id)
      if(cell) cell.push(p)
      else cells.set(id,[p])
    }
  }
})
export function onLane(x:number,z:number,r:number) {
  return cells.get(key(x,z))?.some(p=>(p.x-x)**2+(p.z-z)**2 < r*r) ?? false
}

export function laneGrade(x:number,z:number,natural:number) {
  const points=cells.get(key(x,z))
  if (!points) return natural
  let d2=32*32, grade=natural
  for (const p of points) {
    const dist=(p.x-x)**2+(p.z-z)**2
    if(dist>=d2) continue
    grade=p.y
    d2=dist
  }
  const bed = T.MathUtils.lerp(grade,natural,T.MathUtils.smoothstep(Math.sqrt(d2),10,32))
  if (x>46 && x<94 && Math.abs(z-105)<26) {
    const beach = Math.min(bed, 1.52+(x-80)*0.38)
    return T.MathUtils.lerp(beach,bed,T.MathUtils.smoothstep(Math.abs(z-105),7,26))
  }
  return bed
}

// Use the same arc-length parametrization for walkers, doors and dirt roads.
export function walkLane(t:number, i:number, out:T.Vector3, tangent:T.Vector3) {
  const phase = t*0.036+i*1.08
  const u = 0.47+0.425*Math.sin(phase)
  curves[0].getPointAt(u,out)
  curves[0].getTangentAt(u,tangent)
  const offset = i%2 ? 0.78 : -0.78
  out.x += tangent.z*offset
  out.z -= tangent.x*offset
  if (Math.cos(phase)<0) tangent.negate()
  return u*curves[0].getLength()
}

export function villageLots(height:Height) {
  const lots: { x:number; y:number; z:number; yaw:number; scale:number; variant:number; depth:number }[] = []
  for (const [lane,curve] of curves.entries()) {
    const length=curve.getLength()
    for (let j=0;j<length/12;j++) {
      const u=(6+j*12)/length
      if (u>=1) break
      const p=curve.getPointAt(u), dir=curve.getTangentAt(u)
      for (const side of [1,-1]) {
        const seed = j*13 + side*7 + lane*53
        const scale = 1.18 + 0.21*Math.cos(seed)
        const depth = 16 + 2.5*Math.sin(seed*1.8)
        const x=p.x+dir.z*depth*side,z=p.z-dir.x*depth*side
        if ((x>98 && x<151 && z>58 && z<95) || Math.abs(x)<133 || z < -52 || height(x,z)<4 || onLane(x,z,12) || valleyRoads.near(x,z,13)) continue
        if (Math.hypot(x+155,z-100)<35 || Math.hypot(x-119,z-105)<34 || Math.hypot(x-112,z-248)<34) continue
        if (lots.some(l=>Math.hypot(l.x-x,l.z-z)<19)) continue
        const yaw=Math.atan2(p.x-x,p.z-z)
        const corners:number[]=[]
        for (const a of [-4.2,4.2]) for (const b of [-3.2,3.2])
          corners.push(height(x+scale*(a*Math.cos(yaw)+b*Math.sin(yaw)),z+scale*(b*Math.cos(yaw)-a*Math.sin(yaw))))
        const high=Math.max(...corners), low=Math.min(...corners)
        if (high-low>4.7 || low<1.8) continue
        // A triangle ridge may cross the door between the four corner samples.
        const approach=3*scale+.34
        const y=Math.max(high,height(x+approach*Math.sin(yaw),z+approach*Math.cos(yaw)),
          height(x+3*scale*Math.sin(yaw),z+3*scale*Math.cos(yaw)))+.19
        lots.push({x,y,z,scale,yaw,depth,variant:Math.abs(seed)%4})
      }
    }
  }
  return lots
}

export function addDoorPath(parent:T.Group, lot:ReturnType<typeof villageLots>[number], height:Height) {
  const {x,y,z,yaw,scale,depth}=lot
  const span=depth-3*scale-2.96
  const ground=(d:number)=>height(x+Math.sin(yaw)*d,z+Math.cos(yaw)*d)
  const end=ground(depth-2.96)+.29
  const steps=Math.max(Math.ceil(span/.65),1+Math.ceil(Math.abs(y-end)/.2))
  const tread=span/steps
  for(let i=0;i<steps;i++) {
    const d=3*scale+(i+.5)*tread
    const px=x+Math.sin(yaw)*d,pz=z+Math.cos(yaw)*d
    const h=height(px,pz)
    const level=Math.max(h+.09,T.MathUtils.lerp(y,end,i/(steps-1)))
    const thick=level-h+.57
    finish(box(parent,i%3?0xc7b492:0xb19a76,px,level-thick/2,pz,1.94,thick,tread+.012),'stone').rotation.y=yaw
    if(i%3===0) mark(parent,px,level,pz,1.78,1.78,.12,0,.64)
  }
}

export function decorateCottage(g:T.Group,variant:number,roof:number,shutter:number) {
  const timber=0x62412c
  for(const x of [-2.46,2.46]){
    finish(box(g,0x9a5333,x,1.97,3.31,1.4,0.27,0.42),'wood')
    for(let j=-1;j<=1;j++) {
      oval(g,0x507435,x+j*0.42,2.14,3.33,0.37,0.18,0.27,5)
      oval(g,variant%2?0xffc43f:0xf37d67,x+j*0.42,2.28,3.37,0.15,0.12,0.15,5)
    }
  }
  for(const side of [-1,1]){
    finish(box(g,timber,0,4.05,side*3.62,9.1,0.24,0.22),'wood')
    box(g,shutter,side*4.05,4.98,0,0.13,0.94,0.91)
  }
  if(variant===0) {
    for(let i=-4;i<=4;i++) {
      const c=i%2?0xf5dfb2:shutter
      box(g,c,i*0.76,3.65,3.93,0.77,0.12,2.21).rotation.x=0.28
      box(g,c,i*0.76,3.23,4.98,0.77,0.31,0.12)
    }
    for(const side of [-1,1]) box(g,timber,side*3.1,1.58,4.86,0.13,3.43,0.13)
  } else if(variant===1) {
    finish(box(g,roof,0,3.55,3.8,3.4,0.21,1.95),'tile').rotation.x=0.28
    for (const s of [-1,1]) rod(g,timber,0.09,[s*1.36,2.42,3],[s*1.36,3.2,4.52])
  } else if(variant===2) {
    for (const x of [-2.25,1.5]) {
      finish(box(g,0xfee3b0,x,5.44,1.76,1.7,1.35,1.54),'plaster')
      finish(box(g,roof,x,6.17,1.78,2.14,0.19,1.94),'tile').rotation.x=0.16
      finish(box(g,0x406a74,x,5.46,2.56,1,0.82,0.12),'lit')
    }
  } else {
    for(const side of [-1,1]) {
      finish(box(g,timber,side*1.74,2.14,-3.1,0.18,4.36,0.22),'wood')
      finish(box(g,0x345672,side*2.63,2.45,-3.07,1.12,1.6,0.13),'lit')
    }
  }
  finish(box(g,0xffc869,1.01,2.92,3.26,0.3,0.49,0.34),'lit')
  tube(g,0x3c4749,1.01,3.24,3.26,0.05,0.3,0.19,6)
}

// Canvas tents share a ridge but the entrance is split into two folded flaps.
export function ridgeTent(parent:T.Group,x:number,z:number,yaw:number,tint:number) {
  const g=group(parent,x,0,z)
  g.rotation.y=yaw
  for(const side of [-1,1]) {
    box(g,tint,side*1.57,1.86,0,4.88,0.1,5.6).rotation.z=-side*0.87
    for(const end of [-1,1]){
      const panel=new T.BufferGeometry()
      panel.setAttribute('position',new T.Float32BufferAttribute([
        0,3.72,end*2.7, side*3.16,0,end*2.7, side*(end>0?1.33:0),0,end*2.7,
      ],3))
      mesh(g,panel,tint,0,0,0)
      rod(g,0x896e43,0.038,[side*1.58,1.86,end*2.72],[side*3.78,0,end*3.15])
    }
    rod(g,0x66412a,0.087,[0,0,side*2.72],[0,3.8,side*2.72])
  }
  box(g,0x533226,0,0.065,0,6.21,0.13,5.5)
  rod(g,0x604127,0.091,[0,3.74,-2.98],[0,3.74,2.98])
}

export function mailPost(camp:T.Group) {
  const g=group(camp,6.6,0,4.2)
  tube(g,0x674531,0,2.9,0,0.12,0.18,6,8)
  for(let i=0;i<6;i++) box(g,i%2?0xffecc7:0xbc3e24,0.34+i*0.64,5.05-0.08*i,0,0.66,1.58-i*0.18,0.07)
  box(g,0xad371f,0,1.88,0,1.65,1.14,1)
  box(g,0x542f1d,0,2.05,0.51,1.02,0.12,0.06)
  finish(box(g,0xffcc65,0,6.08,0,0.46,0.49,0.46),'lit')
  // Low wild rose clusters framing the tents. Keep the access path clear.
  for (let i=0;i<13;i++) {
    const a=0.55+i*0.34, r=11.6+Math.sin(4*a)
    const bush=group(camp,r*Math.cos(a),0,r*Math.sin(a))
    for (let j=-1;j<=1;j++) {
      oval(bush,j===0?0x588239:0x7c9c42,j*0.87,0.45,0,1.07,0.82+0.28*Math.cos(a+j),0.91,6)
      oval(bush,i%3?0xe89564:0xffefc5,j*0.83,1.22,0.28,0.18,0.16,0.18,5)
    }
  }
}

// Small orchards hug the outside of the village lanes. Follow the sampled
// slope and reserve an open strip for the doors and for the deer meadow.
export function valleyGardens(parent:T.Group, height:Height, lots:ReturnType<typeof villageLots>) {
  const trees: [number,number][] = []
  for (let i=0;i<lots.length;i++) {
    const l = lots[i]
    const c=Math.cos(l.yaw),s=Math.sin(l.yaw)
    for (const [a,b] of [[-9,2],[9,-4],[3,-10],[-5,-9]]) {
      const x=l.x+c*a+s*b,z=l.z-s*a+c*b,y=height(x,z)
      if(y<2 || onLane(x,z,8) || valleyRoads.near(x,z,9) || Math.hypot(x+155,z-100)<28) continue
      if (lots.some(o=>Math.hypot(o.x-x,o.z-z)<8.7) || trees.some(([u,v])=>Math.hypot(u-x,v-z)<6.4)) continue
      if(Math.hypot(x-119,z-105)<25 || Math.hypot(x-112,z-248)<22) continue
      trees.push([x,z])
      const tree=group(parent,x,y,z)
      mark(tree,0,0,0,2.5,2.5,.7,0,.78)
      tree.rotation.y=i*2.37+a
      tree.scale.setScalar(0.93+0.18*Math.cos(x))
      tube(tree,0x71452b,0,1.6,0,0.23,0.37,4.4,6)
      for (const side of [-1,1]) {
        rod(tree,0x71452b,0.16,[0,1.9,0],[side*1.52,3.9,0])
        oval(tree,side>0?0x71913a:0x537a38,side*1.2,4.28,0,2.12,1.96,2,6)
        for (let j=0;j<3;j++) {
          const angle=i+j*2.09
          oval(tree,i%2?0xf1af33:0xd84525,side*1.2+2*Math.cos(angle),4+0.45*j,1.94*Math.sin(angle),0.27,0.27,0.27,5)
        }
      }
      oval(tree,0x93aa41,0,5.76,0,2.28,2.1,2.28,6)
    }
  }
  // A fitted grain patch, with narrow furrows and bound sheaves at the row ends.
  for(let row=0;row<10;row++) {
    const x=104+row*4
    const end=85-1.5*Math.cos(row)
    const start=65+3*Math.cos(row*0.52)
    const verts:number[]=[]
    for (let k=0;k<=9;k++) {
      const z=T.MathUtils.lerp(start,end,k/9)
      for(const sign of [-1,1]) {
        const u=x+sign*1.84+0.8*Math.sin(z*0.17)
        verts.push(u,height(u,z)+0.065,z)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    const indices:number[]=[]
    for(let j=0;j<18;j+=2) indices.push(j,j+2,j+1,j+1,j+2,j+3)
    geo.setIndex(indices)
    mesh(parent, geo, [0xbb9139,0xcaa243,0xad8035][row%3], 0,0,0)
    if (row%3===0) {
      const stack=group(parent,x,height(x,end),end)
      tube(stack,0xde9f37,0,1.1,0,0.82,1.63,2.8,9)
      tube(stack,0x90622e,0,1.56,0,1.1,1.16,0.22,9)
      tube(stack,0xf3c95e,0,2.65,0,0.17,1.08,0.68,8)
    }
  }
  // The first pier sits below the mill road. Rise gradually from the last plank.
  for(let i=0;i<11;i++){
    const z=105, x=79.5+i*0.56, y=2.03+(height(85,z)+0.38-2.03)*i/10
    finish(box(parent,0xa16b41,x,y-0.14,z,0.59,0.28,5.4),'wood')
    for(const sign of [-1,1]) tube(parent,0x63452d,x,y-2.2,z+sign*2.4,0.135,0.145,4.4,6)
  }
}
