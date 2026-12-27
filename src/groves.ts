import * as T from 'three'

// Collapse dense crowns into a shared distant mesh. Average within each voxel
// instead of snapping to grid centres so twigs do not grow boxy silhouettes.
function distantCrown(source: T.BufferGeometry) {
  if(source.userData.distant) return source.userData.distant as T.BufferGeometry
  const p=source.getAttribute('position'), col=source.getAttribute('color')
  source.computeBoundingBox()
  const {min,max}=source.boundingBox!
  const remap:number[]=[], vertices:number[]=[], colors:number[]=[], weights:number[]=[]
  const cell=new Map<number,number>()
  const coord=(v:number,a:number,b:number)=>Math.floor(7*(v-a)/Math.max(.001,b-a))
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const key=coord(x,min.x,max.x)+16*coord(y,min.y,max.y)+256*coord(z,min.z,max.z)
    let slot=cell.get(key)
    if(slot===undefined) {
      slot=weights.length
      cell.set(key,slot)
      vertices.push(0,0,0)
      colors.push(0,0,0)
      weights.push(0)
    }
    remap.push(slot)
    weights[slot]++
    for(let j=0;j<3;j++) {
      vertices[slot*3+j]+=p.getComponent(i,j)
      colors[slot*3+j]+=col.getComponent(i,j)
    }
  }
  const indices:number[]=[]
  const seen=new Set<number>()
  for(let i=0;i<p.count;i+=3) {
    const a=remap[i], b=remap[i+1], c=remap[i+2]
    if(a===b || b===c || a===c) continue
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c)
    const key=lo+1024*(a+b+c-lo-hi)+1048576*hi
    if(seen.has(key))continue
    seen.add(key)
    indices.push(a,b,c)
  }
  if(indices.length<48 || indices.length>=p.count*.8) return source
  const geo=new T.BufferGeometry()
  for(let i=0;i<vertices.length;i++) {
    vertices[i]/=weights[Math.floor(i/3)]
    colors[i]/=weights[Math.floor(i/3)]
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Instance transforms are static; keep full foliage on the approach and use
// hysteresis at the edge. Reflection and shadow passes share the same choice.
export function prepareGroves(scene:T.Scene, foliage:T.Material) {
  const sources:T.InstancedMesh[]=[]
  scene.traverse(o=>{
    if(o instanceof T.InstancedMesh && o.material===foliage && o.count && !o.geometry.index &&
      o.geometry.getAttribute('color') && o.geometry.getAttribute('position').count>=720) sources.push(o)
  })
  const proxies=new Map<T.BufferGeometry,T.BufferGeometry>()
  const batches:{mesh:T.InstancedMesh; full:T.BufferGeometry; low:T.BufferGeometry; bounds:T.Box3}[]=[]
  const mat=new T.Matrix4(),color=new T.Color()
  for(const source of sources) {
    const full=source.geometry
    if(!proxies.has(full)) proxies.set(full,distantCrown(full))
    const low=proxies.get(full)!
    const dense=full.getAttribute('position').count>4500
    const span=dense?145:420
    const chunks=new Map<number,number[]>()
    const parent=source.parent!
    source.updateWorldMatrix(true,false)
    for(let i=0;i<source.count;i++) {
      source.getMatrixAt(i,mat)
      const key=Math.floor(mat.elements[12]/span)*512+Math.floor(mat.elements[14]/span)
      let list=chunks.get(key)
      if(!list)chunks.set(key,list=[])
      list.push(i)
    }
    // Already partitioned plantings do not need extra draw calls.
    if(chunks.size<3 || source.count<(dense?50:120)) {
      chunks.clear()
      chunks.set(0,Array.from({length:source.count},(_,i)=>i))
    }
    for(const ids of chunks.values()) {
      let mesh=source
      if(chunks.size>1) {
        mesh=new T.InstancedMesh(full,foliage,ids.length)
        mesh.castShadow=source.castShadow
        mesh.receiveShadow=source.receiveShadow
        mesh.name=source.name
        mesh.applyMatrix4(source.matrix)
        ids.forEach((i,k)=>{
          source.getMatrixAt(i,mat)
          mesh.setMatrixAt(k,mat)
          if(source.instanceColor) {
            source.getColorAt(i,color)
            mesh.setColorAt(k,color)
          }
        })
        parent.add(mesh)
      }
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      batches.push({mesh,full,low,bounds:mesh.boundingBox!.clone().applyMatrix4(source.matrixWorld)})
      mesh.addEventListener('dispose',()=>{full.dispose(); if(low!==full)low.dispose()})
    }
    if(chunks.size>1)parent.remove(source)
  }
  return (eye:T.Vector3)=>{
    for(const {mesh,full,low,bounds} of batches) {
      const far=full.getAttribute('position').count>4500 ? 205 : 550
      mesh.geometry=bounds.distanceToPoint(eye)>(mesh.geometry===low?far*.86:far)?low:full
    }
  }
}
