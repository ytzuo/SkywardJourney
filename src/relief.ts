import * as T from 'three'

// Normals come from the same height samples on both sides of a batch seam.
// Use a finer stencil only inside the terraced districts. Vertex positions,
// the water mesh, picking and collision heights remain identical.
export function reliefNormals(heights: Float32Array, extent: number, fineHeight?: (x:number,z:number)=>number) {
  const stride = extent / 5 + 1
  const n = new T.Vector3()
  const packed = new Int8Array(heights.length * 3)
  function pack(out: Int8Array, i: number) {
    n.normalize()
    out[i] = Math.round(127*n.x)
    out[i+1] = Math.round(127*n.y)
    out[i+2] = Math.round(127*n.z)
  }
  for(let j=0;j<stride;j++) for(let i=0;i<stride;i++) {
    const k=j*stride+i
    const west=heights[i ? k-1 : k], east=heights[i+1<stride ? k+1 : k]
    const north=heights[j ? k-stride : k], south=heights[j+1<stride ? k+stride : k]
    n.set(west-east, 20, north-south)
    pack(packed,k*3)
  }
  const edge = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  return (geometry:T.BufferGeometry) => {
    const pos=geometry.getAttribute('position')
    const normals=new Int8Array(pos.count*3)
    for(let i=0;i<pos.count;i+=3) {
      a.fromBufferAttribute(pos,i)
      b.fromBufferAttribute(pos,i+1).sub(a)
      edge.fromBufferAttribute(pos,i+2).sub(a)
      edge.crossVectors(b,edge).normalize()
      if (edge.y<0) edge.negate()
      // Keep sharp rock faces and the distant mountain silhouettes.
      const blend = T.MathUtils.smoothstep(edge.y,0.37,0.83)*0.92
      for(let v=i;v<i+3;v++) {
        const x=pos.getX(v), z=pos.getZ(v)
        const u=(x+extent)/10, w=(z+extent)/10
        if (!blend || u<0 || w<0 || u>=stride || w>=stride) n.copy(edge)
        else if (Number.isInteger(u) && Number.isInteger(w)) {
          const k=(w*stride+u)*3
          n.set(packed[k],packed[k+1],packed[k+2]).multiplyScalar(1/127)
        } else if (fineHeight) {
          n.set(fineHeight(x-2.5,z)-fineHeight(x+2.5,z),5,fineHeight(x,z-2.5)-fineHeight(x,z+2.5)).normalize()
        } else n.copy(edge)
        n.lerp(edge,1-blend)
        pack(normals,3*v)
      }
    }
    geometry.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true))
  }
}
