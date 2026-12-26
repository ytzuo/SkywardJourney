import * as T from 'three'
import { mesh } from './shapes'

// Ruled surface between sampled edges. Keep coordinates in metres for the
// architecture shader, just like finish() on boxes and cylinders.
export type Point = [number, number, number]
export function ribbon(parent: T.Object3D, color: number, a: Point[], b: Point[], kind: 'wood' | 'tile' | 'plain' = 'plain') {
  const vertices: number[] = []
  const detail: number[] = []
  const indices: number[] = []
  const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
  let u = 0
  for (let i = 0; i < a.length; i++) {
    if (i) u += distance(a[i - 1], a[i])
    vertices.push(...a[i], ...b[i])
    const k = kind === 'tile' ? 3 : kind === 'wood' ? 4 : 0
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
