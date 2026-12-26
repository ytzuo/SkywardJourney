import * as T from 'three'
import { group, box, tube, oval, rod, mesh, tau } from './shapes'
import { finish } from './surfaces'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math

// Pools run downhill towards the lake (-X). Each spill connects to an
// actual receiving basin. A single outline drives the water, lip and rocks.
type Pool = [x: number, z: number, level: number, rx: number, rz: number, drain: number]
export const springs: Pool[] = [
  [241, 1738, 12.1, 15, 15, -1], [240, 1777, 11.7, 16, 17, -1],
  [259, 1755, 16.3, 14, 12, 0], [268, 1731, 18.5, 13, 12, 0],
  [268, 1785, 18.5, 14, 13, 1], [283, 1747, 22.4, 13, 11, 2],
  [284, 1769, 22.7, 14, 12, 4], [302, 1735, 26.6, 12, 11, 5],
  [302, 1781, 26.8, 12, 12, 6],
]

export function buildSprings(parent: T.Group, root: T.Group, water: T.Material, falls: T.Material) {
  const surfaces: T.BufferGeometry[] = [], curtains: T.BufferGeometry[] = []
  const origins: T.Vector3[] = []
  const stone = 0x9b907e, cream = 0xefe0c8, wood = 0x72432d
  const steps = 36
  for (const [index, [x,z,y,rx,rz,drain]] of springs.entries()) {
    const below = springs[drain]
    const angle = below ? Math.atan2((below[1]-z)/rz, (below[0]-x)/rx) : PI
    const point = (a: number, scale = 1, dy = 0) => {
      const r = scale * (1 + 0.075*sin(3*a+index) + 0.048*cos(5*a-index) + 0.028*sin(8*a))
      return new T.Vector3(x+rx*r*cos(a), y+dy, z+rz*r*sin(a))
    }
    const disc = new T.CircleGeometry(1,steps)
    const positions = disc.attributes.position
    positions.setXYZ(0,x,y,z)
    for (let i=0;i<=steps;i++) {
      const p = point(angle - tau*i/steps)
      positions.setXYZ(i+1,p.x,p.y,p.z)
    }
    surfaces.push(disc)
    // Undercut rock, mineral shelves and a low irregular lip with a spill notch.
    const bands = [[1.22,-17],[1.12,-2.1],[1.15,-1.45],[1.08,-0.8],[1.1,0.24],[0.97,0.24],[0.94,-0.4]]
    const colors = [0x826f60,0xbfa88c,0xd3b998,0xe1c9a6,cream,0xbacbb6]
    for (let k=0;k<bands.length-1;k++) {
      const vertices: number[] = []
      const vertex = (i: number, band: number) => {
        const [r,dy] = bands[band]
        const a = tau*i/steps
        const notch = below && cos(a)>0.94
        const lift = band >= 4 && notch ? -0.44 : 0.11*sin(a*5 + index)
        return point(angle+a,r,dy+lift)
      }
      for (let i=0;i<steps;i++) {
        const a=vertex(i,k), b=vertex(i+1,k), c=vertex(i+1,k+1), d=vertex(i,k+1)
        for (const v of [a,d,b,b,d,c]) vertices.push(v.x,v.y,v.z)
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      mesh(parent,geo,colors[k],0,0,0)
    }
    if (below) {
      const [bx,bz,by] = below
      const geo = new T.PlaneGeometry(1,1,10,10)
      const pos = geo.attributes.position
      const target = new T.Vector3(bx,by,bz).lerp(new T.Vector3(x,by,z),0.25)
      for (let i=0;i<pos.count;i++) {
        const u=pos.getX(i), t=0.5-pos.getY(i)
        const p=point(angle+u*0.43,0.93+0.34*Math.min(t*3,1))
        const f=Math.max(0,(t-1/3)*1.5)
        p.lerp(target,f*0.9)
        p.x -= sin(angle)*u*3.5*f
        p.z += cos(angle)*u*3.5*f
        pos.setXYZ(i,p.x,y+0.075-(y-by+0.18)*f*f,p.z)
      }
      curtains.push(geo)
      for (let k=-3;k<=3;k++) {
        const p = target.clone().lerp(point(angle,1.27),0.1)
        oval(parent,0xccf5ed,p.x-sin(angle)*k*0.48,by+0.06,p.z+cos(angle)*k*0.48,0.72,0.12+0.09*cos(k),0.64,6)
      }
    }
    for (let k=0;k<14;k++) {
      const a=angle + k*tau/14
      if (cos(a-angle)>0.84 || sin(k*7+index)<-0.45) continue
      const p=point(a,1.065)
      const size=1.18+0.64*cos(k*3+index)
      const rock=oval(parent,k%2?0x645d58:0x827770,p.x,y+0.12,p.z,1.25*size,size,1.65*size,7)
      rock.rotation.y=-a
      if (k%3===0) oval(parent,0x61924e,p.x,y+size*0.88,p.z,size,0.44,size*1.24,6)
    }
    origins.push(point(1+index,0.45,0.22))
  }
  for (const [parts,mat,name] of [[surfaces,water,'spring-water'],[curtains,falls,'spring-spills']] as const) {
    const joined = new T.Mesh(mergeGeometries(parts),mat)
    joined.name=name
    root.add(joined)
    parts.forEach(g=>g.dispose())
  }

  // The stair and changing decks descend between the two chains of baths.
  for (let i=0;i<32;i++) {
    const x=312-i*1.13, y=34.8-i*0.4
    finish(box(parent,wood,x,y-0.3,1758,1.16,0.6,4.6),'wood')
    if (i%4===0 || i===31) for (const side of [-1,1]) {
      const z=1758+side*2.1
      box(parent,wood,x,y-5,z,0.36,13.5,0.36)
      if (i%8===0) {
        finish(box(parent,0xffc660,x,y+2.1,z,0.74,0.91,0.74),'lit')
        box(parent,0x323e42,x,y+2.65,z,1,0.2,1)
      }
    }
  }
  for (const z of [1755.9,1760.1]) rod(parent,0xbc4a29,0.15,[312,36.35,z],[277,23.95,z])
  finish(box(parent,wood,275,21.9,1758,6,0.55,8),'wood')
  for (const x of [273,277]) for (const z of [1755,1761]) tube(parent,wood,x,16,z,0.28,0.38,12,7)
  for (const side of [-1,1]) {
    const z=1758+side*34
    for (let i=0;i<6;i++) {
      const x=255+i*10, y=12+i*2.35
      const lantern=group(parent,x,y,z+side*2*sin(i))
      finish(box(lantern,stone,0,-4.5,0,2,10,2),'stone')
      tube(lantern,stone,0,1.42,0,0.45,0.65,2,6)
      box(lantern,cream,0,2.4,0,1.7,0.4,1.7)
      finish(box(lantern,0xffc569,0,3.1,0,1.1,1.18,1.1),'lit')
      tube(lantern,0x485051,0,4,0,0.44,1.54,0.82,6)
      oval(lantern,stone,0,4.66,0,0.32,0.48,0.32,6)
    }
  }
  return origins
}

