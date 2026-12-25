import { PerspectiveCamera, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  server: { middlewareMode: true, watch: null, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { flightMix } = await vite.ssrLoadModule('/src/sound.ts')
const { regions, ambience, relativePosition, riverPoint, BirdCalls } = await vite.ssrLoadModule('/src/soundscape.ts')
const { departures, gorge } = await vite.ssrLoadModule('/src/frontier.ts')
await vite.close()

test('throttle controls engine pitch independently of airspeed, photo mode ducks both layers', () => {
  const cruise = flightMix(23, 84, -5, 0, false, 1)
  const dive = flightMix(43, 84, -5, 0, false, 1)
  const photo = flightMix(43, 84, -5, 0, true, 1)
  const full = flightMix(23, 84, -5, 0, false, 1.34)
  assert.equal(dive.rate, cruise.rate)
  assert.ok(dive.wind > cruise.wind && full.rate > cruise.rate && full.motor > cruise.motor)
  assert.equal(full.wind, cruise.wind)
  assert.ok(photo.motor < cruise.motor && photo.wind < cruise.wind)
})

test('surf fades above water and inland, rain follows weather independently', () => {
  const low = flightMix(23, 7, -3, 0, false, 1)
  assert.ok(low.surf > flightMix(23, 40, -3, 0, false, 1).surf)
  assert.equal(low.rain, 0)
  assert.equal(flightMix(23, 60, -3, 0, false, 1).surf, 0)
  const land = flightMix(23, 15, 8, 1, false, 1)
  assert.equal(land.surf, 0)
  assert.ok(land.rain > 0)
})

test('departure points favour their own biome and boundaries crossfade continuously', () => {
  departures.forEach(({ x, z }, i) => assert.ok(Object.values(regions(x, z))[i] > 0.6))
  for (const [x, z] of [[740, 0], [-740, -740], [960, 960], [0, 815], [-700, 0]]) {
    const weights = Object.values(regions(x, z))
    assert.ok(Math.abs(weights.reduce((a, b) => a + b) - 1) < 1e-9)
    const next = Object.values(regions(x + 1, z))
    weights.forEach((v, i) => assert.ok(v >= 0 && Math.abs(v - next[i]) < 0.02))
  }
})

test('night replaces bird calls with insects over meadows and forest, quieter in rain and at altitude', () => {
  for (const x of [0, -1100]) {
    const pos = new Vector3(x, 60, 0)
    const day = ambience(pos, 40, 1, 0)
    const night = ambience(pos, 40, 0, 0)
    assert.equal(day.crickets, 0)
    assert.equal(night.birds, 0)
    assert.ok(day.birds > 0 && night.crickets > ambience(pos, 40, 0, 1).crickets)
    assert.ok(night.crickets > ambience(pos.setY(210), 40, 0, 0).crickets)
  }
  assert.equal(ambience(new Vector3(0, 150, -1000), 100, 0, 0).crickets, 0)
})

test('turning the view reverses left and right without changing source distance', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(1200, 42, gorge(1200) - 90)
  const point = riverPoint(1200, new Vector3())
  assert.equal(point.z, gorge(1200))
  for (const side of [-1, 1]) {
    camera.rotation.y = Math.PI / 2 * side
    camera.updateMatrixWorld()
    const local = relativePosition(point, camera)
    assert.ok(Math.abs(local.x + side * 90) < 1e-6)
    assert.ok(Math.abs(local.length() - camera.position.distanceTo(point)) < 1e-6)
  }
})

test('a new departure cancels the old bird call and resets its cooldown', () => {
  let starts = 0, stops = 0
  const param = { setTargetAtTime() {} }
  const context = {
    currentTime: 1,
    state: 'running',
    createGain: () => ({ context, gain: param, connect() {} }),
    createPanner: () => ({ context, positionX: param, positionY: param, positionZ: param, connect() {} }),
    createBufferSource: () => ({
      playbackRate: {}, connect() {}, start() { starts++ }, stop() { stops++ },
    }),
  }
  const calls = new BirdCalls({ duration: 7 }, { context })
  const camera = new PerspectiveCamera()
  const flock = [new Vector3(20, 10, -20)]
  calls.update([new Vector3(500, 0, 0)], camera, 1)
  calls.update(flock, camera, 0)
  assert.equal(starts, 0)
  calls.update(flock, camera, 1)
  calls.update(flock, camera, 1)
  assert.equal(starts, 1)
  calls.reset()
  assert.equal(stops, 1)
  calls.update(flock, camera, 1)
  assert.equal(starts, 2)
})
