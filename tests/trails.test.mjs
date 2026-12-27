import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
const { addTerrainTrail } = await vite.ssrLoadModule('/src/trails.ts')
const { valleyRoads } = await vite.ssrLoadModule('/src/roads.ts')
await vite.close()

test('surveyed roads sample only two skirt feet per station and retain the finished grade', () => {
  const group = new T.Group()
  const stations = [0, 3, 6].map(z => ({ x: 0, y: 10 + z, z }))
  let calls = 0
  addTerrainTrail(group, () => { calls++; return -5 }, { stations, style: 'country', width: 6 }, { props: false })
  assert.equal(calls, 2 * stations.length)
  const bed = group.children[0].geometry.attributes.position
  for (let i = 0; i < bed.count; i++) {
    const expected = 10 + bed.getZ(i) - (bed.getX(i) === 0 ? 0 : .06)
    assert.ok(Math.abs(bed.getY(i) - expected) < 1e-5)
  }
})

test('moon parapets span the full incline on both shoulders', () => {
  const group = new T.Group()
  const stations = Array.from({length: 12}, (_, i) => ({ x: 0, y: 10 + i, z: 3*i }))
  addTerrainTrail(group, () => 0, { stations, style: 'moon', width: 6 })
  const walls = group.children.filter(o => o.isGroup)
  assert.equal(walls.length, 4)
  for (const wall of walls) for (const piece of wall.children)
    assert.ok(piece.geometry.parameters.depth > Math.hypot(3, 1))
})

test('consecutive bend rails share posts and have a supported end', () => {
  const group = new T.Group()
  const stations = Array.from({length: 6}, (_, i) => ({ x: i*i, y: 10, z: 4*i }))
  addTerrainTrail(group, () => 9, { stations, style: 'country', width: 6 })
  const posts = group.children.filter(o => o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height === 1.3)
  const rails = group.children.filter(o => o.geometry.type === 'CylinderGeometry')
  assert.equal(rails.length, 3)
  assert.equal(posts.length, rails.length + 1)
})

test('valley road cuts follow the continuous slope between survey stations', () => {
  const { stations } = valleyRoads.roads[0]
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i]
    for (const t of [.25, .5, .75]) {
      const x = a.x + t * (b.x - a.x), z = a.z + t * (b.z - a.z)
      assert.ok(valleyRoads.near(x, z, .01))
      assert.ok(Math.abs(valleyRoads.grade(x, z, 0) + .84 - (a.y + t * (b.y - a.y))) < 1e-6)
    }
  }
})
