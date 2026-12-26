import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { pitchedRoof, villageHome, straitsHouse } = await vite.ssrLoadModule('/src/chapter3_houses.ts')
const { bake } = await vite.ssrLoadModule('/src/shapes.ts')
await vite.close()

test('gable infill reaches both wall ends below the ridge for tile and zinc roofs', () => {
  for (const [w, d, rise, zinc] of [[6.8, 9.4, 1.65, true], [10.6, 8, 2.4, false], [18, 26, 3.4, false]]) {
    const root = new T.Group()
    pitchedRoof(root, w, d, rise, 0x886644, 0x585858, 0.84, 0.42, zinc)
    root.updateMatrixWorld()
    for (const side of [-1, 1]) {
      for (const u of [-0.88, -0.46, 0, 0.46, 0.88]) {
        for (const level of [0.04, 0.5, 0.9]) {
          const origin = new T.Vector3(w * u / 2, rise * (1 - Math.abs(u)) * level, side * (d / 2 + 1))
          const ray = new T.Raycaster(origin, new T.Vector3(0, 0, -side), 0.99, 1.01)
          assert.ok(ray.intersectObject(root, true).length, 'missing wall at ' + origin.toArray())
        }
      }
    }
  }
})

test('Nanyang houses preserve finite geometry and surface tags through static batching', () => {
  const root = new T.Group()
  for (const type of ['jetty', 'kampung', 'town']) villageHome(root, 8, 7, 4, 2, 0xc9b492, 0x76503e, 1, type)
  for (const courtyard of [true, false]) {
    straitsHouse(root, courtyard ? 19 : 14, 9, courtyard ? 12 : 7.6, 1, 0xe2e4de, 0x547768, 0x785a4c, courtyard)
  }
  const { position, finish } = bake(root, new T.MeshStandardMaterial()).geometry.attributes
  assert.equal(position.count, finish.count)
  assert.ok(position.array.every(Number.isFinite) && finish.array.every(Number.isFinite))
  const tags = new Set()
  for (let i = 0; i < finish.count; i++) tags.add(finish.getZ(i))
  for (const kind of [1, 2, 3, 4, 5, 6]) assert.ok(tags.has(kind))
})
