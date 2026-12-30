import * as T from 'three'
import { group, mesh, tube, oval, taperRod, bake, tau } from './shapes'

const { sin, cos } = Math

function tintHex(hex: number, mult: number) {
  const c = new T.Color(hex)
  c.multiplyScalar(mult)
  return c.getHex()
}

// A shaded core under radial leaf sprays. Perturb by position rather than
// vertex index so the split vertices of the icosphere remain watertight.
export function crown(parent:T.Object3D,color:number,x:number,y:number,z:number,
  rx:number,ry:number,rz:number,yaw=0,tilt=0) {
  const g=group(parent,x,y,z)
  g.scale.set(rx,ry,rz)
  g.rotation.set(tilt*.45,yaw,tilt)
  const seed=x*4.17+y*1.73+z
  const core=new T.IcosahedronGeometry(1,1)
  const p=core.attributes.position
  for(let i=0;i<p.count;i++) {
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
    const r=.77+.14*sin(6*a+seed)*cos(7*c-3*b)+.08*sin(8*b+4*c)
    p.setXYZ(i,r*a,b*r,c*r)
  }
  core.computeVertexNormals()
  mesh(g,core,tintHex(color,.76))
  // The outer twigs have overlapping folded, lanceolate leaves, with more
  // yellow-green light on the top and dark gaps between adjacent sprays.
  for(let band=0;band<3;band++){
    const positions:number[]=[]
    const count=band===2?6:10
    for(let j=0;j<count;j++){
      const a=tau*j/count+band*2.4+seed, dx=cos(a),dz=sin(a)
      const r=band===2?.39:.63
      const h=(band-1)*.43+.11*sin(8*a+seed)
      for(let k=-1;k<=1;k++) {
        const u=cos(a+k*.61),v=sin(a+k*.61)
        const len=.45+.12*sin(43*a+k*3.6)
        const bx=r*dx, bz=r*dz, rise=.16+.18*sin(a*13+k)+band*.076
        const mid=[bx+u*len*.48,h+rise,bz+v*len*.48]
        const tip=[bx+u*len,h+rise-.18+.09*k,bz+v*len]
        for(const s of [-1,1]) {
          const edge=[mid[0]-s*v*.145,mid[1]-.092,mid[2]+s*u*.145]
          if(s>0) positions.push(bx,h,bz,...edge,...mid,...mid,...edge,...tip)
          else positions.push(bx,h,bz,...mid,...edge,...mid,...tip,...edge)
        }
      }
    }
    const leaves=new T.BufferGeometry()
    leaves.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    leaves.computeVertexNormals()
    mesh(g,leaves,tintHex(color,.72+band*.29))
  }
  return g
}

// A curved midrib with individually drooping, separated pairs of leaflets.
export function frond(parent:T.Group,color:number,length:number,lift:number) {
  const verts:number[]=[]
  const axis=(t:number)=>[length*t,length*(t*lift-.63*t*t),0]
  for(let j=0;j<13;j++){
    const t=j/13, a=axis(t), b=axis((j+1)/13)
    const spread=length*(.045+.145*sin(Math.PI*t))
    for(const s of [-1,1]){
      const edge=[a[0]+spread*.71,a[1]-spread*.38,s*spread*.83]
      const tip=[b[0]+spread*.68,b[1]-spread*(.69+.13*sin(j*4)),s*spread]
      if (s < 0) verts.push(...a,...b,...edge,...edge,...b,...tip)
      else verts.push(...a,...edge,...b,...edge,...tip,...b)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.computeVertexNormals()
  mesh(parent,geo,color)
}

function needles(g:T.Group,color:number,x:number,y:number,z:number,r:number,h:number,phase:number) {
  const verts:number[]=[]
  for(let i=0;i<13;i++){
    const a=phase+i*2.4, dx=cos(a),dz=sin(a), t=i/13
    const reach=r*(1.14-.75*t)*(.93+.12*sin(5*a))
    const base=y+h*(t*.72-.17)
    const tip=[x+reach*dx,base-h*.38,z+reach*dz]
    for(const side of [-1,1]){
      const edge=[x+reach*(.65*dx-side*.29*dz),base-h*.31,z+reach*(.65*dz+side*.29*dx)]
      verts.push(x,base,z,...tip,...edge)
      for(let j=1;j<4;j++){
        const k=j*.2
        verts.push(x+k*reach*dx,base-h*.38*k,z+k*reach*dz,
          x+(k+.23)*reach*dx,base-h*.38*(k+.23),z+(k+.23)*reach*dz,
          x+reach*((k+.34)*dx-side*.25*dz),base-h*(.42*k+.22),z+reach*((k+.34)*dz+side*.25*dx))
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.computeVertexNormals()
  mesh(g,geo,color)
}

// ============================================================================
// 1. Six valley tree models (3 conifer silhouettes + 3 broadleaf/autumn silhouettes)
// ============================================================================
export function valleyTreeModels() {
  const bark = 0x6b4326,
    barkDark = 0x55341d,
    barkPale = 0x87674b

  // Helper for crisp, slightly staggered low-poly conifers
  function conifer(
    baseColor: number,
    tiers: [number, number, number, number, number, number][], // [y, radius, height, offsetX, offsetZ, shade]
    trunkH: number,
    trunkTop: number,
    trunkBot: number,
    sides = 6,
  ) {
    const g = group()
    tube(g, barkDark, 0, trunkH * 0.5, 0, trunkTop, trunkBot, trunkH, 5)
    const far = group()
    tube(far, barkDark, 0, trunkH * 0.5, 0, trunkTop, trunkBot, trunkH, 5)
    tiers.forEach(([y, r, h, ox, oz, shade], idx) => {
      tube(far, tintHex(baseColor, shade), ox, y, oz, 0, r * .94, h, sides).rotation.y = idx * .55
      needles(g,tintHex(baseColor,shade*1.12),ox,y,oz,r,h,idx)
      // Scalloped, alternating bough tips break up the triangular outline.
      const tier = tube(g, tintHex(baseColor, shade), ox, y, oz, 0, r, h, sides*2)
      const p=tier.geometry.getAttribute('position')
      for(let i=0;i<p.count;i++) {
        if(p.getY(i)>0 || Math.hypot(p.getX(i),p.getZ(i))<0.01) continue
        const a=Math.atan2(p.getX(i),p.getZ(i))
        const tip=Math.cos(a*sides)>0
        const scale=tip ? .84+0.08*Math.sin(a*3+idx) : .61
        p.setXYZ(i,p.getX(i)*scale,p.getY(i)+(tip?-.08:.16)*h,p.getZ(i)*scale)
      }
      tier.geometry.computeVertexNormals()
      tier.rotation.y = idx * 0.55
      tier.rotation.z = ox * 0.22
      tier.rotation.x = -oz * 0.22
    })
    const tree = bake(g)
    tree.geometry.userData.distant = bake(far).geometry
    return tree
  }

  // Model 0: Tall slender alpine spruce (0x175746)
  const spruce = conifer(
    0x175746,
    [
      [2.55, 1.85, 2.7, 0.06, -0.04, 0.84],
      [3.95, 1.55, 2.55, -0.05, 0.05, 0.94],
      [5.25, 1.22, 2.35, 0.04, 0.03, 1.04],
      [6.4, 0.82, 2.05, -0.02, -0.02, 1.15],
    ],
    2.6,
    0.16,
    0.34,
    6,
  )

  // Model 1: Layered mountain pine (0x286444, also shared by western cedar forest)
  const pine = conifer(
    0x286444,
    [
      [2.45, 2.05, 2.65, -0.07, 0.04, 0.86],
      [3.78, 1.68, 2.45, 0.08, -0.05, 0.96],
      [5.0, 1.28, 2.25, -0.04, -0.04, 1.07],
      [6.05, 0.85, 1.95, 0.03, 0.04, 1.18],
    ],
    2.5,
    0.18,
    0.36,
    6,
  )

  // Model 2: Warm broad cypress-pine (0x43854d)
  const cypress = conifer(
    0x43854d,
    [
      [2.3, 1.95, 2.5, 0.08, 0.05, 0.85],
      [3.55, 1.65, 2.35, -0.06, -0.06, 0.97],
      [4.7, 1.28, 2.15, 0.05, -0.03, 1.08],
      [5.72, 0.88, 1.85, -0.02, 0.04, 1.18],
    ],
    2.4,
    0.17,
    0.34,
    6,
  )

  // Model 3: Broad spreading meadow oak (0x809634)
  const oak = (() => {
    const g = group()
    const base = 0x809634
    taperRod(g, bark, 0.36, 0.21, [0, 0, 0], [0.1, 2.25, 0], 5)
    taperRod(g, bark, 0.17, 0.1, [0.08, 1.95, 0], [0.95, 2.95, 0.45], 4)
    taperRod(g, bark, 0.16, 0.09, [0.06, 2.05, 0], [-0.85, 3.05, -0.35], 4)
    crown(g, tintHex(base, 0.86), -0.95, 3.25, -0.35, 1.45, 1.18, 1.35, 0.3, 0.12)
    crown(g, tintHex(base, 0.92), 1.02, 3.15, 0.48, 1.38, 1.12, 1.28, 1.1, -0.1)
    crown(g, base, 0.05, 3.55, -0.58, 1.48, 1.22, 1.32, 2.1, 0.06)
    crown(g, tintHex(base, 1.14), 0.12, 4.35, 0.18, 1.42, 1.16, 1.36, 0.7, -0.05)
    return bake(g)
  })()

  // Model 4: Graceful golden birch / ginkgo (0xe8a03a)
  const birch = (() => {
    const g = group()
    const base = 0xe8a03a
    taperRod(g, barkPale, 0.3, 0.16, [0, 0, 0], [-0.12, 2.45, 0.08], 5)
    taperRod(g, barkPale, 0.14, 0.08, [-0.1, 2.05, 0.05], [0.68, 3.15, -0.25], 4)
    taperRod(g, barkPale, 0.13, 0.07, [-0.11, 2.2, 0.06], [-0.72, 3.28, 0.38], 4)
    crown(g, tintHex(base, 0.86), -0.78, 3.35, 0.42, 1.28, 1.15, 1.22, 0.5, 0.1)
    crown(g, tintHex(base, 0.96), 0.76, 3.45, -0.32, 1.22, 1.18, 1.18, 1.7, -0.08)
    crown(g, tintHex(base, 1.06), 0.0, 4.18, 0.05, 1.38, 1.32, 1.3, 2.5, 0.04)
    crown(g, tintHex(base, 1.15), 0.18, 4.98, 0.12, 0.96, 0.94, 0.94, 1.1, 0)
    return bake(g)
  })()

  // Model 5: Warm crimson-orange autumn maple (0xd96a2c)
  const maple = (() => {
    const g = group()
    const base = 0xd96a2c
    taperRod(g, barkDark, 0.34, 0.19, [0, 0, 0], [0.08, 2.15, -0.05], 5)
    taperRod(g, barkDark, 0.16, 0.09, [0.06, 1.85, -0.04], [-0.88, 2.85, 0.32], 4)
    taperRod(g, barkDark, 0.15, 0.08, [0.07, 1.95, -0.04], [0.85, 2.95, 0.25], 4)
    crown(g, tintHex(base, 0.82), -0.92, 3.05, 0.35, 1.32, 1.05, 1.25, 0.4, 0.12)
    crown(g, tintHex(base, 0.92), 0.9, 3.12, 0.28, 1.28, 1.08, 1.22, 1.4, -0.1)
    crown(g, base, 0.0, 3.35, -0.68, 1.32, 1.12, 1.2, 2.2, 0.05)
    crown(g, tintHex(base, 1.1), 0.1, 4.05, 0.08, 1.4, 1.2, 1.32, 0.9, -0.04)
    crown(g, tintHex(base, 1.2), -0.18, 4.78, -0.08, 0.92, 0.85, 0.9, 1.8, 0.06)
    return bake(g)
  })()

  return [spruce, pine, cypress, oak, birch, maple]
}

// ============================================================================
// 2. Snow-laden northern spruce (for InstancedMesh in frost peaks)
// ============================================================================
export function snowPineModel() {
  function spruce(close:boolean) {
    const g=group()
    tube(g,0x493531,0,4.9,0,.09,.51,10.7,7)
    // Separate declining boughs. A shorter snow pillow leaves the tips exposed.
    for(let j=0;j<(close?9:6);j++){
      const f=j/(close?8:5), y=3.8+6.65*f
      const count=(close?9:6)-Math.floor(3*f)
      for(let k=0;k<count;k++){
        const phase=j*13+k*5.48, a=j*2.41+tau*k/count+.09*sin(phase)
        const length=(3.4-2.65*f)*(1+.16*sin(phase))
        const width=length*(close?.38:.55)
        const arm=group(g,0,y+.14*cos(phase),0)
        arm.rotation.y=a
        for(const snow of [false,true]){
          const points:number[]=[]
          const sections=close?5:3
          for(let i=0;i<=sections;i++){
            const t=i/sections, x=t*length*(snow?.84+.09*cos(phase):1)
            const w=width*(.26+.74*sin(Math.PI*Math.pow(t,.76)))*(snow?.91:1)
            const h=(.9-.35*f)*(snow?.51:.69)
            const mid=-.49*x+.12*t*t+(snow?h*.73:0)
            for(let q=0;q<4;q++){
              const v=q*Math.PI/2
              points.push(x,mid+cos(v)*h*(1-.58*t),sin(v)*w+.1*sin(phase+i))
            }
          }
          const ids:number[]=[]
          for(let i=0;i<sections;i++) for(let q=0;q<4;q++){
            const u=4*i+q,v=4*i+(q+1)%4
            ids.push(u,v,u+4,v,v+4,u+4)
          }
          const n=4*sections
          ids.push(n,n+1,n+2,n,n+2,n+3,0,2,1,0,3,2)
          const geo=new T.BufferGeometry()
          geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
          geo.setIndex(ids)
          geo.computeVertexNormals()
          mesh(arm,geo,snow?(k%3?0xe3effa:0xc5dcec):(k%2?0x214941:0x183838),0,0,0)
        }
      }
    }
    oval(g,0xe4f1ff,0,10.45,0,.39,.72,.42,7)
    return bake(g)
  }
  const tree=spruce(true)
  const mid = spruce(false).geometry
  tree.geometry.userData.distant = mid
  const far = group()
  tube(far,0x493531,0,4.9,0,.09,.51,10.7,5)
  for (let j=0; j<6; j++) {
    const f=j/5, y=3.8+6.65*f, radius=3.4-2.65*f
    tube(far,0x214941,0,y-.55,0,0,radius,2.9,7).rotation.y=j*2.41
    tube(far,0xe3effa,0,y-.1,0,0,radius*.86,2.62,7).rotation.y=j*2.41
  }
  mid.userData.distant = bake(far).geometry
  return tree
}

// ============================================================================
// 3. Western autumn forest instanced crown (tinted per-instance by setColorAt)
// ============================================================================
export function autumnGroveModel() {
  const g = group()
  const bark = 0x6f472d
  taperRod(g, bark, 0.78, 0.42, [0, 0, 0], [0.25, 5.2, 0.1], 5)
  taperRod(g, bark, 0.36, 0.2, [0.2, 4.4, 0.08], [-1.9, 6.8, 0.9], 4)
  taperRod(g, bark, 0.34, 0.18, [0.22, 4.6, 0.08], [2.1, 6.9, -0.7], 4)
  // Neutral bright-to-shaded cream puffs so instance colors produce rich sunlit depth
  crown(g, 0xd8c3a5, -2.2, 7.6, 1.1, 3.4, 2.8, 3.1, 0.4, 0.1)
  crown(g, 0xe5d1b4, 2.3, 7.8, -0.9, 3.3, 2.9, 3.0, 1.5, -0.08)
  crown(g, 0xf2dfc2, -0.3, 8.6, -1.6, 3.5, 3.1, 3.1, 2.3, 0.04)
  crown(g, 0xfff0d6, 0.2, 10.2, 0.3, 3.6, 3.1, 3.4, 0.9, -0.05)
  return bake(g)
}

// ============================================================================
// 4. Curved tropical island palm with arched drooping fronds & coconuts
// ============================================================================
export function addPalmTree(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  yaw: number,
) {
  const palm = group(parent, x, y, z)
  palm.scale.setScalar(scale)
  palm.rotation.y = yaw

  const trunk1 = 0x8f5b33,
    trunk2 = 0xa26c3f,
    coconut = 0x5c361c,
    frondA = 0x388456,
    frondB = 0x64a342

  // Gently curving 3-segment tapered trunk
  taperRod(palm, trunk1, 0.72, 0.56, [0, 0, 0], [0.45, 4.2, 0], 6)
  taperRod(palm, trunk2, 0.56, 0.43, [0.45, 4.1, 0], [1.35, 8.4, 0], 6)
  taperRod(palm, trunk1, 0.43, 0.32, [1.35, 8.3, 0], [2.45, 12.2, 0], 6)

  // Cluster of 3 coconuts tucked under the frond crown
  for (let c = 0; c < 3; c++) {
    const ca = (c * tau) / 3 + 0.4
    oval(palm, coconut, 2.45 + 0.45 * cos(ca), 11.72, 0.45 * sin(ca), 0.38, 0.46, 0.38, 5)
  }

  for(let i=0;i<11;i++) {
    const branch=group(palm,2.45,12.2,0)
    branch.rotation.y=i*2.4
    frond(branch,i%2?frondA:frondB,6.1+.46*sin(i*3),.34+.095*(i%6))
  }
  // Small upright central crown shoot
  tube(palm, frondB, 2.45, 13.0, 0, 0.08, 0.35, 1.5, 5)
  return palm
}
