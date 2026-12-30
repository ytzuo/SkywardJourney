import { arcade,frontage,stairs,wallLight } from './frontage'
import { mark } from './grounding'
import { deckHeight, islandHome, type Style } from './chapter3_villages'
import * as T from 'three'
import { bake, bakeParts, box, group } from './shapes'
import { finish } from './surfaces'
import { straitsHouse } from './chapter3_houses'
import { addPalmTree } from './trees'
import { ch3SurfaceHeight as height, quarterEdge, hamlets, type quarters } from './chapter3_terrain'

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Put small, complete ornaments last. One contiguous draw range can then
// omit them without duplicating the vertex buffers or cutting any faces.
function hasLitFinish(part: T.BufferGeometry) {
  const finish = part.getAttribute('finish')
  if (!finish) return false
  // surfaces.ts stores the material kind in the third component.
  for (let i = 0; i < finish.count; i++)
    if (finish.getZ(i) === 6) return true
  return false
}

function facade(parts: T.BufferGeometry[]) {
  const shell: T.BufferGeometry[] = [], detail: T.BufferGeometry[] = []
  const size = new T.Vector3()
  let shellCount = 0
  for (const part of parts) {
    if (!part.boundingBox) part.computeBoundingBox()
    part.boundingBox!.getSize(size)
    const maxD = Math.max(size.x, size.y, size.z)
    const minD = Math.min(size.x, size.y, size.z)
    const midD = size.x + size.y + size.z - maxD - minD
    if (!hasLitFinish(part) && (maxD < 1.45 || (midD < 0.38 && minD < 0.25))) detail.push(part)
    else {
      shell.push(part)
      shellCount += part.attributes.position.count
    }
  }
  const geometry = mergeGeometries(shell.concat(detail))
  geometry.userData.shellCount = shellCount || geometry.attributes.position.count
  return geometry
}

function updateFacade(geometry: T.BufferGeometry, distance: number) {
  // Hysteresis keeps the whole street from flickering at the transition.
  const threshold = geometry.drawRange.count === Infinity ? 350 : 310
  geometry.setDrawRange(0, distance > threshold ? geometry.userData.shellCount : Infinity)
}


// Share the detailed shutters, reliefs and joinery across each district.
export function arcadeStreet(root: T.Object3D, arch: T.MeshStandardMaterial) {
  const palette = [0xc4d5c1,0xeedcb1,0x99bab4,0xe7bdae,0xc5c9d3,0xe6d9c5]
  const models = palette.map((wall,i) => {
    const unit = new T.Group()
    finish(box(unit,0x938672,0,-1.6,0,14.4,3.2,10),'stone')
    straitsHouse(unit,14,10,8.4 + (i%3)*0.93,i+3,wall,
      [0x335958,0x714438,0x405567][i%3],[0x914e36,0x775042,0x785a49][i%3],i%2===0)
    return facade(bakeParts(unit,arch))
  })
  const batches = new Map<T.Object3D, Map<T.BufferGeometry,T.Matrix4[]>>()
  const homes = new Map<string,T.BufferGeometry>()
  function place(area:T.Object3D,x:number,z:number,yaw:number,idx:number,width=10,
    style?:Style, elevation=height(x,z), scale=1) {
    let geometry = models[idx%models.length]
    if (style) {
      const design = idx % (style === 'malay' ? 16 : 4)
      const key = style + design
      if (!homes.has(key)) {
        const unit = new T.Group()
        islandHome(unit, style, design)
        geometry=facade(bakeParts(unit,arch))
        geometry.name=key
        homes.set(key,geometry)
      }
      geometry = homes.get(key)!
    }
    if (!batches.has(area)) batches.set(area,new Map())
    const rows = batches.get(area)!
    if (!rows.has(geometry)) rows.set(geometry,[])
    const mat = new T.Matrix4().makeRotationY(yaw)
    const lift = style==='malay' || style==='flores' ? 1+0.092*Math.sin(x*1.67+z*0.37) : 1
    mat.scale(new T.Vector3(scale,scale*lift,scale*width/10))
    const front=height(x+7*scale*Math.cos(yaw),z-7*scale*Math.sin(yaw))
    const base=style ? elevation+.06 : T.MathUtils.clamp(front+.23,elevation-.8,elevation+.94)
    mat.setPosition(x,base,z)
    // Keep the house instanced. Only the final flight follows the individual site.
    const lot=group(area,x,base,z)
    lot.rotation.y=yaw
    lot.scale.set(scale,scale*lift,scale*width/10)
    if(!style) arcade(lot,7,10,idx%palette.length+3,idx%2===0)
    else if(style==='bali'){
      frontage(lot,3,0,4,5)
      stairs(lot,height,3,.65,1.88,1.51)
    }else{
      const deck=deckHeight(style,idx)
      const offset=3.34+(idx%4)*.095
      mark(lot,0,0,0,6.2,5.7,.59,0,.64)
      for(const px of [-4.1,-1,2,3.79]) for(const s of [-1,1])
        mark(lot,px,0,s*offset,.93,.93,.92,0,.61)
      stairs(lot,height,4.08,deck-.05,1.8,Math.ceil(deck/.24)*.29,true)
      if(idx%3===0) wallLight(lot,2.62,deck+2.45,1.48,0)
    }
    rows.get(geometry)!.push(mat)
  }
  const streets = new Map<T.BufferGeometry, T.Box3[]>()
  const reflMeshes: { mesh: T.Object3D; bounds: T.Box3 }[] = []
  function viewGeometry(source: T.BufferGeometry) {
    const view = new T.BufferGeometry()
    for (const [k, attr] of Object.entries(source.attributes)) view.setAttribute(k, attr)
    if (source.index) view.setIndex(source.index)
    view.userData.shellCount = source.userData.shellCount
    view.name = source.name
    return view
  }
  function build() {
    for (const rows of batches.values()) rows.forEach((matrices,geometry)=>{
      const batchName = models.includes(geometry) ? 'straits-row' : 'island-homes'
      const hasDetail = Boolean(geometry.userData.shellCount && geometry.userData.shellCount < geometry.attributes.position.count)
      if (batchName === 'straits-row' && matrices.length >= 20) {
        const cells = new Map<string, T.Matrix4[]>()
        for (const mat of matrices) {
          const key = Math.floor(mat.elements[12] / 240) + ',' + Math.floor(mat.elements[14] / 240)
          const list = cells.get(key)
          if (list) list.push(mat)
          else cells.set(key, [mat])
        }
        for (const list of cells.values()) {
          const geo = hasDetail ? viewGeometry(geometry) : geometry
          const batch = new T.InstancedMesh(geo, arch, list.length)
          batch.name = batchName
          list.forEach((mat, j) => batch.setMatrixAt(j, mat))
          batch.castShadow = batch.receiveShadow = true
          batch.matrixAutoUpdate = false
          batch.updateMatrix()
          batch.computeBoundingBox()
          if (hasDetail) streets.set(geo, [batch.boundingBox!])
          reflMeshes.push({ mesh: batch, bounds: batch.boundingBox! })
          root.add(batch)
        }
        return
      }
      const batch = new T.InstancedMesh(geometry,arch,matrices.length)
      batch.name = batchName
      matrices.forEach((mat,j)=>{
        batch.setMatrixAt(j,mat)
        if (geometry.name.startsWith('malay') || geometry.name.startsWith('flores')) {
          const t = mat.elements[12]*2.7 + mat.elements[14]*0.54
          batch.setColorAt(j,new T.Color(1+0.17*Math.sin(t),0.97+0.12*Math.cos(t),0.95+0.15*Math.sin(t*2)))
        }
      })
      batch.castShadow = batch.receiveShadow = true
      batch.matrixAutoUpdate = false
      batch.updateMatrix()
      batch.computeBoundingBox()
      if (hasDetail) {
        // Shared geometry needs the full range if any of its rows is nearby.
        const bounds = streets.get(geometry) ?? []
        bounds.push(batch.boundingBox!)
        streets.set(geometry, bounds)
      }
      reflMeshes.push({ mesh: batch, bounds: batch.boundingBox! })
      root.add(batch)
    })
  }
  // The old district-wide meshes forced even streets behind the camera
  // through all three passes. Keep each primitive in a single spatial tile.
  function bakeDistrict(district: T.Group) {
    const tiles = new Map<string, T.BufferGeometry[]>()
    const center = new T.Vector3()
    for (const part of bakeParts(district, arch)) {
      part.computeBoundingBox()
      part.boundingBox!.getCenter(center)
      const key = Math.floor(center.x / 160) + ',' + Math.floor(center.z / 160)
      if (!tiles.has(key)) tiles.set(key, [])
      tiles.get(key)!.push(part)
    }
    for (const parts of tiles.values()) {
      const geometry = facade(parts)
      const batch = new T.Mesh(geometry, arch)
      batch.castShadow = batch.receiveShadow = true
      batch.matrixAutoUpdate = false
      batch.updateMatrix()
      district.add(batch)
      geometry.computeBoundingBox()
      streets.set(geometry, [geometry.boundingBox!])
      reflMeshes.push({ mesh: batch, bounds: geometry.boundingBox! })
    }
  }

  function updateDetail(camera: T.Camera) {
    // Account for the narrower photo lens. Districts and rows use world coordinates.
    const scale = Math.min(1, 2 / camera.projectionMatrix.elements[5])
    for (const [geometry, boxes] of streets) {
      let nearest = Infinity
      for (const bounds of boxes)
        nearest = Math.min(nearest, bounds.distanceToPoint(camera.position))
      updateFacade(geometry, nearest * scale)
    }
  }
  let reflecting = false
  const savedRanges = new Map<T.BufferGeometry, number>()
  const savedVisible: { mesh: T.Object3D; visible: boolean }[] = []
  function forReflection(active: boolean, eye?: T.Vector3) {
    if (active && !reflecting) {
      reflecting = true
      savedRanges.clear()
      savedVisible.length = 0
      for (const geometry of streets.keys()) {
        savedRanges.set(geometry, geometry.drawRange.count)
        geometry.setDrawRange(0, geometry.userData.shellCount)
      }
      if (eye) {
        for (const item of reflMeshes) {
          if (item.mesh.visible && item.bounds.distanceToPoint(eye) > 1600) {
            savedVisible.push({ mesh: item.mesh, visible: item.mesh.visible })
            item.mesh.visible = false
          }
        }
      }
    } else if (!active && reflecting) {
      reflecting = false
      for (const [geometry, count] of savedRanges) geometry.setDrawRange(0, count)
      savedRanges.clear()
      for (const item of savedVisible) item.mesh.visible = item.visible
      savedVisible.length = 0
    }
  }
  return {place, build, bakeDistrict, updateDetail, forReflection}
}

// Stone streets follow the same triangulated surface as the foundations.
export function path(area:T.Object3D,x:number,z:number,xx:number,zz:number,width=6) {
  const length = Math.hypot(xx-x,zz-z)
  const n = Math.ceil(length/4)
  for (let i=0;i<n;i++) {
    const u = x+(xx-x)*i/n, v = z+(zz-z)*i/n
    const a = height(u,v), b = height(u+(xx-x)/n,v+(zz-z)/n)
    const paving = finish(box(area,0xb9a589,u+(xx-x)/(2*n),(a+b)/2-0.29,v+(zz-z)/(2*n),
      width,0.86,Math.hypot(length/n,b-a)+0.12),'stone')
    paving.rotation.set(-Math.atan2(b-a,length/n),Math.atan2(xx-x,zz-z),0,'YXZ')
  }
}

type Point = [number,number]
// The first lane is the main approach. Branches begin on a previous lane and
// end at a shared yard or rejoin downstream. Coordinates relative to each site.
const lanes:Point[][][] = [
  [ // George Town hillside: continuous shop fronts around oblique junctions.
    [[83,0],[53,6],[20,-3],[-14,-13],[-46,-9],[-78,5]],
    [[53,6],[53,-26],[26,-40],[-17,-43],[-53,-32],[-46,-9]],
    [[20,-3],[1,28],[-36,39],[-66,31],[-78,5]],
    [[1,28],[36,38],[68,29],[53,6]],
  ],
  [ // Lagoon: crescent of fishing houses with short lanes up the bank.
    [[-61,8],[-42,23],[-15,26],[12,17],[39,1],[58,-24]],
    [[-42,23],[-33,-6],[-4,-14],[22,-27],[44,-37]],
    [[-33,-6],[-53,-19],[-56,-34]],
    [[-4,-14],[-9,-37]],
    [[12,17],[23,44],[12,68],[-18,74],[-47,63]],
    [[12,68],[36,81],[45,103]],
    [[-18,74],[-24,99],[6,105]],
    [[23,44],[52,27]],
  ],
  [ // Bali: an elongated common space with hillside spurs.
    [[-12,-39],[-6,-12],[6,12],[8,42],[-5,73],[0,106]],
    [[-6,-12],[-39,-7],[-67,-17],[-75,-32]],
    [[-39,-7],[-46,21],[-65,33]],
    [[6,12],[40,5],[61,-10],[67,-35]],
    [[40,5],[52,34],[68,37]],
    [[-12,-39],[23,-33],[37,-19]],
    [[-5,73],[-33,61],[-51,78],[-42,101]],
    [[-5,73],[28,80],[48,66]],
  ],
  [ // Kampung: footpaths fan out from the shared green.
    [[-57,-7],[-30,8],[-5,2],[22,-14],[55,-9]],
    [[-5,2],[6,27],[-3,59],[9,89],[43,98]],
    [[-30,8],[-48,23],[-64,18]],
    [[6,27],[40,17],[60,23]],
    [[-3,59],[-31,57],[-49,74],[-43,96]],
    [[-3,59],[27,51],[52,61]],
    [[9,89],[-19,97]],
    [[-30,8],[-21,-21]],
  ],
  [ // Flores uses world coordinates to meet the ferry square and ceremonial way.
    [[-162,1386],[-130,1375],[-97,1378],[-65,1365],[-15,1371],[18,1384],[55,1380],[92,1371],[128,1379],[178,1370],[207,1378]],
    [[-130,1375],[-142,1348],[-119,1339],[-89,1347],[-65,1365]],
    [[-97,1378],[-82,1406],[-52,1412],[-15,1401],[18,1384]],
    [[-82,1406],[-115,1412],[-143,1405]],
    [[-65,1365],[-45,1342],[-15,1336],[17,1345],[44,1340],[73,1344],[98,1345]],
    [[44,1340],[55,1380],[44,1400]],
    [[44,1400],[75,1411],[114,1406],[128,1379],[128,1345]],
    [[114,1406],[151,1400],[178,1412],[205,1402],[207,1378]],
    [[178,1370],[181,1345],[206,1342]],
    [[-15,1371],[-15,1401]],
  ],
]

// Western temple port, in world coordinates. The first path starts behind
// the customs house; the southwestern fork joins the pilgrimage route.
const templePort:Point[][] = [
  [[-1315,-172],[-1347,-178],[-1360,-211],[-1351,-249],[-1369,-278],[-1362,-326]],
  [[-1347,-178],[-1372,-154],[-1360,-119],[-1333,-133],[-1347,-178]],
  [[-1360,-211],[-1386,-234],[-1383,-268],[-1369,-278]],
  [[-1351,-249],[-1329,-230],[-1314,-249],[-1310,-290],[-1332,-315],[-1362,-326]],
  [[-1369,-278],[-1337,-285],[-1310,-290]],
  [[-1372,-154],[-1391,-190]],
  [[-1333,-133],[-1309,-115],[-1286,-94]],
]

export function buildQuarter(area:T.Group,shops:ReturnType<typeof arcadeStreet>,site:typeof quarters[number]) {
  const {x,z,style,region}=site
  const village=hamlets.find(h=>h.style===style && style!=='flores')
  const urban=!style
  const south=style==='flores'
  let seed=723461+region
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const roads:{a:number;b:number;dx:number;dz:number;len:number;r:number}[]=[]
  const routes=lanes[region].map(lane=>lane.map(([u,v]):Point=>south?[u,v]:[x+u,z+v]))
  if(style==='bali') routes.push(...templePort)
  for(const [i,lane] of routes.entries()){
    const width=i===0?(style==='bali'?8:6):3.2+random()*1.4
    for(let j=1;j<lane.length;j++){
      const [u,v]=lane[j-1], [s,t]=lane[j]
      const a=u, b=v
      const len=Math.hypot(s-u,t-v), dx=(s-u)/len,dz=(t-v)/len
      path(area,a,b,a+s-u,b+t-v,width)
      roads.push({a,b,dx,dz,len,r:width/2})
    }
  }
  if(urban){
    path(area,x+83,z,-282,-58,5.5)
    path(area,-282,-58,-275,-52,4)
    path(area,-275,-52,-157,-52,4)
  }

  // Fill both sides of the actual path, reserving clearance at forks. A
  // second pass fits smaller homes in the gaps and around the ends of lanes.
  const lots:Point[]=[]
  // For rotated footprints test separating axes as well as center spacing.
  const boxes:{x:number;z:number;u:number;v:number;l:number;w:number}[]=[]
  function fits(box:typeof boxes[number]){
    for(const other of boxes){
      const dx=box.x-other.x,dz=box.z-other.z
      if(dx*dx+dz*dz>280)continue
      const separated=(a:typeof box,b:typeof box)=>{
        const c=Math.abs(a.u*b.u+a.v*b.v),s=Math.abs(a.u*b.v-a.v*b.u)
        return Math.abs(dx*a.u+dz*a.v)>a.l+b.l*c+b.w*s ||
          Math.abs(dx*a.v-dz*a.u)>a.w+b.w*c+b.l*s
      }
      if(!separated(box,other) && !separated(other,box))return false
    }
    return true
  }
  function place(px:number,pz:number,tx:number,tz:number) {
    const inside=quarterEdge(site,px,pz)<-2
    const port=style==='bali' && px>-1396 && px<-1301 && pz>-345 && pz< -107
    if(port && px>-1327 && pz>-210)return
    if(!port && !inside && !(village && Math.abs(px-village.x)<village.rx-5 && Math.abs(pz-village.z)<village.rz-5)
      && !(south && px>=-64 && px<209 && pz>1330 && pz<1417))return
    if(south && ([-15,44,128,178].some(u=>Math.abs(px-u)<8.7) || (px>81 && px<185 && pz<1364)))return
    if(urban && px>x+72 && Math.abs(pz-z)<10)return
    if(lots.some(([a,b])=>Math.hypot(px-a,pz-b)<(urban?11.9:8.65)))return
    for(const {a,b,dx,dz,len,r} of roads){
      const d=T.MathUtils.clamp((px-a)*dx+(pz-b)*dz,0,len)
      if(Math.hypot(px-a-d*dx,pz-b-d*dz)<r+(urban?6:4.2))return
    }
    const y=height(px,pz)
    if(y<3 || (!port && Math.abs(y-site.y)>.8))return
    if(port || south){
      const corners=[-5,5].flatMap(i=>[-5,5].map(j=>height(px+i,pz+j)))
      if(Math.max(...corners)-Math.min(...corners)>1.2)return
    }
    const yaw=Math.atan2(pz-tz,tx-px)
    const scale=urban?.76+random()*.05:.78+random()*.11
    const width=9+random()*1.3
    const ux=Math.cos(yaw),uz=-Math.sin(yaw)
    const back=urban?0:scale
    const box={x:px-ux*back,z:pz-uz*back,u:ux,v:uz,l:scale*(urban?7.4:4.65),w:scale*width*(urban?.54:.46)}
    if(!fits(box))return
    boxes.push(box)
    lots.push([px,pz])
    const reach=style==='bali'?4.5:style==='lagoon'?6.65:style==='flores'?5.14:style?5.75:10.87
    shops.place(area,px,pz,yaw,Math.floor(random()*160),width,style,y,scale)
    const dist=Math.hypot(px-tx,pz-tz)
    if(dist>reach*scale+1.4)path(area,px+ux*reach*scale,pz+uz*reach*scale,tx-ux*1.35,tz-uz*1.35,1.65)
  }
  for(const pass of [0,1]){
    for(const {a,b,dx,dz,len,r} of roads){
      for(const side of [-1,1]){
        for(let d=random()*4;d<len;d+=pass?1.6:(urban?12:8.9)+random()*1.45){
          const tx=a+d*dx,tz=b+d*dz
          const offset=side*(r+(urban?7:4.7)+random()*(pass?4:2.2))
          place(tx-dz*offset,tz+dx*offset,tx,tz)
        }
      }
      if(pass)for(let k=0;k<9;k++){
        const tx=a+dx*len,tz=b+dz*len, angle=k*2.4
        place(tx+Math.cos(angle)*(r+6),tz+Math.sin(angle)*(r+6),tx,tz)
      }
    }
  }
  // Shade the leftover pockets, especially the inside of bends.
  for(const {a,b,dx,dz,len,r} of roads){
    for(let d=3;d<len;d+=6){
      const off=(random()<.5?-1:1)*(r+2+random()*6)
      const px=a+d*dx-dz*off,pz=b+d*dz+dx*off
      if(south && px>80 && px<187 && pz<1366)continue
      if(style==='bali' && px>-1327 && pz>-210)continue
      if(lots.some(([u,v])=>Math.hypot(px-u,pz-v)<(urban?8:6)))continue
      if(roads.some(q=>{
        const t=T.MathUtils.clamp((px-q.a)*q.dx+(pz-q.b)*q.dz,0,q.len)
        return Math.hypot(px-q.a-t*q.dx,pz-q.b-t*q.dz)<q.r+1
      }))continue
      addPalmTree(area,px,height(px,pz)-.25,pz,.68+random()*.45,d)
      lots.push([px,pz])
    }
  }
}
