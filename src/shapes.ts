import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V = T.Vector3,
  tau = 2 * Math.PI
export type Parent = T.Object3D
export function group(parent?: Parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent?.add(g)
  g.position.set(x, y, z)
  return g
}
const paint = new Map<number, T.MeshStandardMaterial>()
export function mesh<G extends T.BufferGeometry>(p: Parent, geo: G, c: number, x = 0, y = 0, z = 0) {
  if (!paint.has(c))
    paint.set(c, new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.84 }))
  const m = new T.Mesh(geo, paint.get(c))
  p.add(m)
  m.position.set(x, y, z)
  return m
}
export const box = (p: Parent, c: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
  mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z)
export function oval(
  p: Parent,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  n = 12,
) {
  const m = mesh(p, new T.SphereGeometry(1, n, Math.ceil(n * 0.65)), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function tube(
  p: Parent,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  s: number,
  h: number,
  n = 12,
) {
  return mesh(p, new T.CylinderGeometry(r, s, h, n), c, x, y, z)
}
export function rod(p: Parent, c: number, r: number, a: number[], b: number[]) {
  const v = new V().fromArray(a),
    delta = new V().fromArray(b).sub(v)
  const mid = v.addScaledVector(delta, 0.5)
  const m = tube(p, c, mid.x, mid.y, mid.z, r, r, delta.length(), 7)
  m.quaternion.setFromUnitVectors(new V(0, 1, 0), delta.normalize())
  return m
}
export function taperRod(
  p: Parent,
  c: number,
  rStart: number,
  rEnd: number,
  a: number[],
  b: number[],
  segs = 7,
) {
  const v = new V().fromArray(a),
    delta = new V().fromArray(b).sub(v)
  const mid = v.addScaledVector(delta, 0.5)
  const m = tube(p, c, mid.x, mid.y, mid.z, rEnd, rStart, delta.length(), segs)
  m.quaternion.setFromUnitVectors(new V(0, 1, 0), delta.normalize())
  return m
}
export function ring(
  p: Parent,
  c: number,
  x: number,
  y: number,
  z: number,
  R: number,
  r: number,
  radial = 8,
  tubular = 18,
) {
  return mesh(p, new T.TorusGeometry(R, r, radial, tubular), c, x, y, z)
}
export function lathe(
  p: Parent,
  c: number,
  profile: [number, number][],
  x = 0,
  y = 0,
  z = 0,
  segs = 16,
  phiStart = 0,
  phiLength = tau,
) {
  const pts = profile.map(([r, py]) => new T.Vector2(Math.max(0.001, r), py))
  return mesh(p, new T.LatheGeometry(pts, segs, phiStart, phiLength), c, x, y, z)
}
export function extrude(
  p: Parent,
  c: number,
  shape: T.Shape,
  depth: number,
  bevel = 0,
  x = 0,
  y = 0,
  z = 0,
) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel * 0.85,
    bevelSegments: 2,
  })
  geo.translate(0, 0, -depth / 2)
  return mesh(p, geo, c, x, y, z)
}
// Bake static parts into one draw call with per-vertex colors.
export const matte = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  side: T.DoubleSide,
  roughness: 0.9,
})
export function bake(g: T.Group, surface?: T.MeshStandardMaterial) {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert()
  const parts: T.BufferGeometry[] = []
  g.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const geo: T.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (surface && !geo.hasAttribute('finish'))
      geo.setAttribute(
        'finish',
        new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3),
      )
    geo.deleteAttribute('uv')
    geo.deleteAttribute('normal')
    const cols = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < cols.length; i += 3) o.material.color.toArray(cols, i)
    geo.setAttribute('color', new T.BufferAttribute(cols, 3))
    parts.push(geo)
    o.geometry.dispose()
  })
  const result = new T.Mesh(mergeGeometries(parts), surface ?? matte)
  g.clear().add(result)
  return result
}
