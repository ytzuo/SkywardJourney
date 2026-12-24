import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { Flight } = await vite.ssrLoadModule('/src/flight.ts')
const { valley, ground } = await vite.ssrLoadModule('/src/world.ts')
const { biplane } = await vite.ssrLoadModule('/src/plane.ts')
await vite.close()

test('level flight, banking and throttle', () => {
  const f = new Flight()
  f.step(0.01, 0, 0, 0)
  assert.ok(f.pos.z < 310 && f.pos.y === 84)
  for (let i = 0; i < 45; i++) f.step(1 / 60, 1, 1, 1)
  assert.ok(f.pos.x > 0 && f.pos.y > 84 && f.speed > 23)
})
test('boundary returns and ground clearance', () => {
  const f = new Flight()
  let turned = false,
    returned = false
  for (let i = 0; i < 90 * 60; i++) {
    f.step(1 / 60, 0, -1, 1)
    if (f.turnBack) turned = true
    if (turned && !f.turnBack) returned = true
    assert.ok(f.pos.y >= Math.max(ground(f.pos.x, f.pos.z) + 7, 5) - 0.001)
    assert.ok(Math.hypot(f.pos.x, f.pos.z) < 625)
  }
  assert.ok(turned && returned)
})
test('eight unique entries, visible first flock, finite scene transforms', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 16 / 9, 0.18, 3000)
  const world = valley(scene),
    aircraft = biplane()
  scene.add(aircraft.plane)
  assert.equal(new Set(world.items.map((s) => s.id)).size, 8)
  camera.position.copy(new Flight().pos)
  camera.rotation.x = -0.13
  camera.updateMatrixWorld()
  world.animate(0, camera)
  const p = world.items
    .find((s) => s.id === 'gulls')
    .point.clone()
    .project(camera)
  assert.ok(p.z > 0 && p.z < 1 && Math.hypot(p.x * camera.aspect, p.y) < 0.365)
  for (const t of [0, 5, 18, 95]) {
    aircraft.animate(t)
    world.animate(t, camera)
    scene.updateMatrixWorld(true)
    scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
})
