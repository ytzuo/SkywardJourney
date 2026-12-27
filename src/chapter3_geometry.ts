import * as T from 'three'
import { mesh } from './shapes'

// Ruled surface between sampled edges. Keep coordinates in metres for the
// architecture shader, just like finish() on boxes and cylinders.
export type Point = [number, number, number]
export function ribbon(parent: T.Object3D, color: number, a: Point[], b: Point[], kind: 'wood' | 'tile' | 'rice' | 'water' | 'plain' = 'plain') {
  const vertices: number[] = []
  const detail: number[] = []
  const indices: number[] = []
  const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
  let u = 0
  for (let i = 0; i < a.length; i++) {
    if (i) u += distance(a[i - 1], a[i])
    vertices.push(...a[i], ...b[i])
    const k = kind === 'tile' ? 3 : kind === 'wood' ? 4 : kind === 'rice' ? 7 : kind === 'water' ? 8 : 0
    detail.push(u, 0, k, u, distance(a[i], b[i]), k)
    const j = i * 2
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('finish', new T.Float32BufferAttribute(detail, 3))
  geo.setIndex(indices)
  return mesh(parent, geo, color)
}

// A ruled roof slope. Each course has a rounded cover tile, a shallow pan and
// a short vertical return at its lower lip. The fascia follows the same edge.
export function glazedSlope(parent:T.Group, color:number, run:number, width:number,
  sample:(u:number,v:number)=>Point) {
  const ribs=Math.round(width/.69), rows=Math.ceil(run/.78)
  const cols=ribs*5, vertices:number[]=[], detail:number[]=[], ids:number[]=[]
  for(let j=0;j<=2*rows+1;j++) {
    const v=Math.min(1,Math.ceil(j/2)/rows)
    for(let i=0;i<=cols;i++){
      const [x,y,z]=sample(i/cols,v)
      const rib=[0,.045,.19,.19,.045][i%5]
      vertices.push(x,y+(j===2*rows+1 ? -.42 : rib+(j%2)*.066),z)
      detail.push(i/5*.68,v*rows*.56,3)
      const k=vertices.length/3-1, a=k-cols-1
      if(i && j)ids.push(a-1,a,k,a-1,k,k-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('finish',new T.Float32BufferAttribute(detail,3))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  mesh(parent,geo,color).name='glazed-slope'
  const edge=Array.from({length:25},(_,i)=>sample(i/24,1))
  ribbon(parent,0x873c2b,edge.map(([x,y,z])=>[x,y-.41,z]),edge.map(([x,y,z])=>[x,y-.76,z]))
  ribbon(parent,0x31251f,edge.map(([x,y,z])=>[x,y-.76,z]),edge.map((_,i)=>{
    const [x,y,z]=sample(i/24,0)
    return [x,y-.76,z]
  }))
}
