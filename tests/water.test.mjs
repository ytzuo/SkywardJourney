import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, watch: null, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { valley, surfaceHeight } = await vite.ssrLoadModule('/src/world.ts')
const { extent, gorge } = await vite.ssrLoadModule('/src/frontier.ts')
const { reflectionSize } = await vite.ssrLoadModule('/src/water.ts')
const { sailingCourse, sloopCycle } = await vite.ssrLoadModule("/src/southBay.ts")
await vite.close()

const scene = new T.Scene()
const world = valley(scene)
const camera = new T.PerspectiveCamera()
const water = scene.children.find((o) => o.geometry?.attributes.depthBelow)
const { geometry, material } = water
const { position, depthBelow } = geometry.attributes
const indices = geometry.index.array
scene.updateMatrixWorld(true)

test('the surface covers navigable channels, but not the village or island peaks', () => {
  const ray = new T.Raycaster()
  for (const [x, z, wet] of [
    [0, 110, true],
    [0, -1380, true],
    [-1370, 18, true],
    [1462, gorge(1462), true],
    [0, 853, true],
    [0, extent + 120, true],
    [119, 105, false],
    [-298, 1580, false],
  ]) {
    ray.set(new T.Vector3(x, 250, z), new T.Vector3(0, -1, 0))
    const [hit] = ray.intersectObject(water)
    assert.equal(Boolean(hit), wet, `water at ${x},${z}`)
    if (hit) assert.ok(Math.abs(hit.point.y) < 1e-5)
  }
})

test('every shoreline triangle follows the same diagonal and depth as rendered terrain', () => {
  let count = 0
  for (let i = 0; i < indices.length; i += 3) {
    const corners = indices.subarray(i, i + 3)
    const depths = Array.from(corners, (n) => depthBelow.getX(n))
    assert.ok(Math.max(...depths) > 0)
    if (Math.min(...depths) >= 0) continue
    const x = corners.reduce((s, n) => s + position.getX(n), 0) / 3
    const z = corners.reduce((s, n) => s - position.getY(n), 0) / 3
    if (z > extent) continue
    const interpolated = depths.reduce((s, n) => s + n, 0) / 3
    assert.ok(Math.abs(interpolated + surfaceHeight(x, z)) < 1e-4, `shore at ${x},${z}`)
    count++
  }
  assert.ok(count > 1000)
})

test('daylight and precipitation switch independently without moving the paused scene', () => {
  const { options } = world,
    u = material.uniforms
  const subject = world.items.find((item) => item.id === 'sloop')
  options.period = 2
  options.forecast = 1
  world.animate(12, camera)
  const boat = subject.point.clone()
  const sun = u.sunDir.value.clone()
  assert.equal(u.rain.value, 0)
  assert.equal(u.daylight.value, 1)
  options.forecast = 3
  world.animate(12, camera)
  assert.equal(u.rain.value, 1)
  assert.ok(sun.equals(u.sunDir.value))
  options.period = 4
  world.animate(12, camera)
  assert.equal(u.daylight.value, 0)
  assert.equal(u.rain.value, 1)
  assert.ok(!sun.equals(u.sunDir.value))
  assert.ok(boat.equals(subject.point))
  assert.equal(u.clock.value, 12)
  world.animate(13, camera)
  assert.ok(!boat.equals(subject.point))
})

test('all four wake origins and headings track their boats and rewind without drift', () => {
  const wakes = material.uniforms.wakes.value
  const boats = scene.getObjectsByProperty('name', 'outrigger')
  const sloop = world.items.find((s) => s.id === 'sloop')
  assert.equal(wakes.length, 4)
  world.animate(7, camera)
  const snapshot = wakes.map((w) => w.clone())
  for (const t of [7, 8, 40, 67, 7]) {
    world.animate(t, camera)
    assert.equal(wakes[0].x, sloop.point.x)
    assert.equal(wakes[0].y, sloop.point.z)
    boats.forEach(({ position, rotation }, i) => {
      const wake = wakes[i + 1]
      assert.ok(wake.x === position.x && wake.y === position.z)
      assert.ok(Math.abs(wake.z * Math.cos(rotation.y) - wake.w * Math.sin(rotation.y) - 1) < 1e-6)
    })
    if (t === 7) assert.deepEqual(wakes, snapshot)
    else assert.ok(wakes.every((w, i) => !w.equals(snapshot[i])))
  }
})

test('reflection buffers retain aspect ratio and stay within budget on portrait and high DPI screens', () => {
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
    [1170, 2532],
    [3840, 2160],
    [1, 1],
  ]) {
    const { x, y } = reflectionSize(new T.Vector2(w, h))
    assert.ok(x >= 1 && y >= 1 && Math.max(x, y) <= 720)
    assert.ok(Math.abs(x * h - y * w) <= (w + h) / 2)
  }
})

test('looking up skips the reflection render pass', () => {
  const cam = new T.PerspectiveCamera(40, 1, 0.1, 3000)
  cam.position.set(0, 84, 110)
  cam.rotation.x = Math.PI / 2
  cam.updateMatrixWorld()
  const renderer = {
    getDrawingBufferSize() {
      assert.fail('should not request a reflection target')
    },
  }
  water.onBeforeRender(renderer, scene, cam, geometry, material, null)
})

test('the sloop clears the berth and reefs over its round trip', () => {
  let farthest = 0
  assert.deepEqual(sailingCourse(0), sailingCourse(sloopCycle))
  for (let t = 0; t < sloopCycle; t += .25) {
    const { x, z, yaw } = sailingCourse(t)
    farthest = Math.max(farthest, z)
    const c = Math.cos(yaw), s = Math.sin(yaw)
    for (const a of [-19, -12, -5, 0, 8, 15, 21]) {
      for (const b of [-6.5, 0, 6.5]) {
        const px = x + a*c + b*s, pz = z - a*s + b*c
        assert.ok(surfaceHeight(px, pz) < -4.5, 'insufficient depth at ' + t)
        if (pz > 554 && pz < 610) assert.ok(px < 3, 'pier contact at ' + t)
      }
    }
  }
  assert.ok(farthest > 950)
})

test('deep water connects the salt wharf to the open sea', () => {
  const queue = [[0, 580]]
  const seen = new Set()
  for (const [x, z] of queue) {
    if (z >= 1940) return
    for (const [dx, dz] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) {
      const u = x + dx, v = z + dz
      const key = u + ',' + v
      if (Math.abs(u) > 500 || v < 580 || seen.has(key)) continue
      seen.add(key)
      if (surfaceHeight(u, v) < -4) queue.push([u, v])
    }
  }
  assert.fail('no sea passage')
})
