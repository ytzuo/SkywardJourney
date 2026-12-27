import * as T from 'three'
import { bake, group, matte, oval, taperRod, tau } from './shapes'

const { sin, cos } = Math

// Local -Z is the beak. Keep the formation in the leader's frame, including
// on the return leg, and lag the outside birds slightly on each downstroke.
export function flyFormation(bird: T.Group, wings: T.Group[], index: number, t: number, pink: boolean) {
  const a = t * (pink ? 0.165 : 0.174)
  const rx = pink ? 78 : 69, rz = pink ? 58 : 54
  const b = a + (pink ? 0.15 : 0.2)
  const yaw = Math.atan2(-rx * cos(a), rz * sin(b))
  const rank = Math.ceil(index / 2)
  const side = (index % 2 ? 1 : -1) * rank * (pink ? 9 : 8)
  const behind = rank * (pink ? 6 : 5)
  bird.position.set(
    (pink ? -12 : -8) + rx * sin(a) + side * cos(yaw) + behind * sin(yaw),
    (pink ? 56 : 65) + 3.5 * sin(t * 0.85 - rank * 0.33) + 0.6 * sin(t + index),
    (pink ? 245 : 126) + rz * cos(b) - side * sin(yaw) + behind * cos(yaw),
  )
  bird.rotation.set(0.09 * cos(t * 0.85 - rank * 0.33), yaw, 0.18 + 0.07 * cos(2*a), 'YXZ')
  const stroke = 0.15 + 0.48 * sin(t * (pink ? 4.8 : 5.7) - rank * 0.64 + index * 0.11)
  wings[0].rotation.z = -stroke
  wings[1].rotation.z = stroke
}

type Centre = [number, number, number]
type Species = 'gull' | 'hornbill'

// A body and two independently hinged wings cost three draws per species.
export function tropicalFlock(parent: T.Group, species: Species, centres: Centre[], height: (x:number,z:number)=>number) {
  const horn = species === 'hornbill'
  const ink = 0x212736, pale = 0xfff4d7, mantle = horn ? ink : 0xc1d1dc
  const body = group(), plumage = horn ? ink : pale
  oval(body, plumage, 0, 0, 0, 0.29, 0.31, 0.86, 8)
  oval(body, mantle, 0, 0.14, 0.14, 0.26, 0.22, 0.69, 7)
  oval(body, plumage, 0, 0.21, -0.7, 0.238, 0.245, 0.31, 8)
  for (const side of [-1,1]) {
    oval(body, horn ? 0xffb348 : ink, side*0.203, 0.265, -0.807, 0.046, 0.052, 0.053, 6)
    const tail = oval(body, pale, side*0.11, 0, 1, 0.16, 0.052, horn ? 0.81 : 0.47, 6)
    tail.rotation.y = side * 0.14
    if (horn) oval(body, ink, side*0.166, 0, 1.39, 0.154, 0.059, 0.15, 6)
  }
  if (horn) {
    taperRod(body,0xffb42c,0.163,0.112,[0,0.2,-0.85],[0,0.19,-1.34])
    taperRod(body,0xe87a13,0.115,0.015,[0,0.19,-1.34],[0,0.035,-1.62])
    oval(body,0xf47618,0,0.39,-1.04,0.124,0.142,0.29,7)
    taperRod(body,0xffaf24,0.102,0.06,[0,0.42,-1.12],[0,0.51,-1.36])
    oval(body,pale,0,-0.124,0.36,0.25,0.216,0.46,7)
  } else taperRod(body,0xf29c2e,0.087,0.019,[0,0.19,-0.89],[0,0.14,-1.29])
  const count = centres.length * 6
  function batch(model: T.Group, part: string) {
    const mesh = new T.InstancedMesh(bake(model).geometry, matte, count)
    mesh.name = species + '-' + part
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    parent.add(mesh)
    return mesh
  }
  const torsos = batch(body,'body')
  const wings = [-1,1].map(side => {
    const w = group()
    const chord = horn ? 0.57 : 0.36
    oval(w,mantle,side*0.7,0.06,0,0.94,0.1,chord,7)
    for(let j=0;j<6;j++) {
      const p = j/5
      const feather = oval(w,horn ? ink : j<2 ? ink : pale,side*(1.94-0.64*p),0.03,
        (horn ? -0.26 : 0.04)+p*0.58,0.77-p*0.26,0.052,0.143,6)
      feather.rotation.y = -side * (0.1+p*0.47+(horn ? 0 : 0.36))
    }
    oval(w,horn ? pale : mantle,side*1.43,0.091,0.035,0.34,0.079,chord*0.87,7)
    return batch(w, side<0?'left':'right')
  })
  // Survey the full orbit once. Avoid per-frame terrain queries and sudden
  // height changes when the flock crosses the treeline.
  const paths = centres.map(([x,y,z], i) => {
    const radius = (horn ? 69 : 42) + i*5
    let altitude = y
    for(let k=0;k<64;k++) for (const dr of [-14,0,14]) {
      const a = tau*k/64
      altitude = Math.max(altitude, height(x+cos(a)*(radius+dr),z+sin(a)*(radius+dr)) + (horn?29:21))
    }
    return {x,y:altitude,z,radius}
  })
  const calls = paths.map(()=>new T.Vector3())
  const bird = new T.Object3D(), pivot = new T.Object3D()
  const omega = horn ? -0.195 : 0.26
  let lastTime: number | undefined
  function animate(t: number) {
    if (t === lastTime) return
    lastTime = t
    for (let i=0;i<count;i++) {
      const flock = Math.floor(i/6), member = i%6
      const {x,y,z,radius} = paths[flock]
      const direction = horn ? -1 : 1
      const a = omega*t - direction*member*0.23 + flock*1.61
      const ripple = member*2.3 + t*0.34, climb = t*0.93 - member*0.56
      const r = radius + 9*sin(ripple), dr = 9*0.34*cos(ripple)
      const c = cos(a), s = sin(a)
      bird.position.set(x+r*c, y+3.1*sin(climb), z+r*s)
      // Face the tangent of the expanding and contracting orbit, including climb.
      const vx = dr*c - r*omega*s, vz = dr*s + r*omega*c
      const pitch = Math.atan2(3.1*0.93*cos(climb), Math.sqrt(vx*vx + vz*vz))
      bird.rotation.set(pitch, Math.atan2(-vx, -vz), -direction*0.26, 'YXZ')
      bird.scale.setScalar((horn?1.32:0.92)+0.09*cos(i*3.1))
      bird.updateMatrix()
      torsos.setMatrixAt(i,bird.matrix)
      if (!member) calls[flock].copy(bird.position)
      const power = T.MathUtils.smoothstep(sin(t*1.45+i),-0.56,0.19)
      const beat = 0.14+power*0.62*sin(t*(horn?5.4:7.8)+i*1.71)
      for (let j=0;j<2;j++) {
        pivot.rotation.z = j ? beat : -beat
        pivot.updateMatrix()
        wings[j].setMatrixAt(i,pivot.matrix.premultiply(bird.matrix))
      }
    }
    torsos.instanceMatrix.needsUpdate = true
    for (const w of wings) w.instanceMatrix.needsUpdate = true
  }
  animate(0)
  return { calls, animate }
}
