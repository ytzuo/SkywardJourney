import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { ch2SurfaceHeight: height, ch2Extent } = await vite.ssrLoadModule('/src/chapter2_terrain.ts')
const { junction, terminal, railEnd, railY, yardZ, siding, trackZ, railPoint, trainDistance, timetable, saltLoad } =
  await vite.ssrLoadModule('/src/chapter2_line.ts')
const { createChapter2World } = await vite.ssrLoadModule('/src/chapter2.ts')
await vite.close()

test('harbour entrance, turning basin, both berths and sea arch connect to eastern water', () => {
  for (let z = 9; z <= 55; z += 2) {
    for (let x = 1050; x <= ch2Extent; x += 5) assert.ok(height(x, z) < -6, `channel ${x},${z}`)
  }
  for (let z = -62; z <= 60; z += 2) {
    for (let x = 1018; x <= 1190; x += 3) assert.ok(height(x, z) < -6, `berth ${x},${z}`)
  }
  for (let z = 55; z <= 255; z += 2) assert.ok(height(1385, z) < 0, `cove ${z}`)
  for (let x = 1070; x <= 1210; x += 5) assert.ok(height(x, -88) > 4)
})

test('single track merges smoothly at the island and splits again at the quayside and saltworks', () => {
  for (const sign of [-1, 1]) {
    const gap = d => trackZ(junction + sign * d, true) - trackZ(junction + sign * d)
    assert.equal(gap(0), 16)
    assert.equal(gap(terminal), siding)
    for (let d = 180; d <= 745; d++) assert.equal(gap(d), 0)
    for (const d of [80, 180, 745, 865]) assert.ok(Math.abs(gap(d + 1) - gap(d - 1)) < 0.01)
  }
  for (const freight of [true, false]) {
    for (let x = junction - railEnd; x <= junction + railEnd; x++) {
      const z = trackZ(x, freight)
      for (const side of [-2, 0, 2]) assert.ok(height(x, z + side) < railY - 0.5, `rail clearance ${x},${z}`)
    }
  }
})

test('opposing trains keep separate blocks, dwell at both terminals and only change cargo at rest', () => {
  const point = (t, freight) => railPoint(trainDistance(t, freight), freight)
  for (let i = 0; i <= timetable * 10; i++) {
    const t = i / 10
    const p = point(t, false), f = point(t, true)
    // Project the full train lengths onto x. The express can still be
    // approaching while the freight is already waiting on the loop.
    const overlapStart = Math.max(p.x - 32, f.x - 39)
    const overlapEnd = Math.min(p.x + 32, f.x + 39)
    if (overlapStart <= overlapEnd) {
      assert.ok(overlapStart >= junction - 80 && overlapEnd <= junction + 80)
      for (const x of [overlapStart, overlapEnd]) {
        assert.equal(trackZ(x, true) - trackZ(x), 16)
      }
    }
    for (const sign of [-1, 1]) {
      const occupies = (x, margin) => {
        const d = sign * (x - junction)
        return d + margin > 180 && d - margin < 745
      }
      assert.ok(!(occupies(p.x, 32) && occupies(f.x, 39)), `shared block at ${t}s`)
    }
    for (let wagon = 1; wagon <= 4; wagon++) {
      const load = saltLoad(t, wagon)
      assert.ok(load >= 0 && load <= 1)
      if (load > 0 && load < 1) {
        assert.equal(Math.abs(f.x - junction), terminal)
        assert.equal(f.z, yardZ + siding)
        assert.equal(point(t - 0.1, true).x, f.x)
      }
    }
  }
  for (const t of [65, 75, 177, 187]) {
    assert.equal(point(t, false).x, junction + (t < 100 ? terminal : -terminal))
    assert.equal(point(t, true).x, junction + (t < 100 ? -terminal : terminal))
  }
  assert.equal(saltLoad(120, 2), 1)
  assert.equal(saltLoad(205, 2), 0)
})

test('carriages follow the rail curves individually and the express remains the moving mail target', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const world = createChapter2World(scene)
  const express = scene.getObjectsByProperty('name', 'mirror-express')
  const freight = scene.getObjectsByProperty('name', 'salt-freight')
  assert.equal(express.length, 5)
  assert.equal(freight.length, 6)
  for (const t of [0, 14, 31, 70, 103, 130, 169, 184, 216]) {
    world.animate(t, camera)
    const target = world.dynamicMailTargets.get('ch2_mirror_train')
    assert.ok(Math.hypot(target.x - express[2].position.x, target.z - express[2].position.z) < 4)
    for (const car of [...express, ...freight]) {
      for (const dz of [-4, 4]) {
        const axle = car.localToWorld(new T.Vector3(0, 0, dz))
        assert.ok(Math.abs(axle.z - trackZ(axle.x, freight.includes(car))) < 0.1)
      }
    }
  }
  const water = scene.getObjectByName('water')
  const ray = new T.Raycaster(new T.Vector3(ch2Extent + 200, 40, 32), new T.Vector3(0, -1, 0))
  water.updateMatrixWorld()
  assert.ok(ray.intersectObject(water).length)
})
