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
const { biomePalettes, dominantBiome, musicProfile, MusicDirector, ProceduralMusic } = await vite.ssrLoadModule('/src/music.ts')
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

test('procedural soundtrack adapts timbre across all 5 biomes, night pad, and ducks in photo mode', () => {
  const keys = ['valley', 'snow', 'islands', 'canyon', 'forest']
  const timbres = new Set(keys.map((k) => biomePalettes[k].timbre))
  assert.equal(timbres.size, 5)
  assert.equal(dominantBiome(0, 0), 'valley')
  assert.equal(dominantBiome(0, -1100), 'snow')
  assert.equal(dominantBiome(0, 1100), 'islands')
  assert.equal(dominantBiome(1100, 0), 'canyon')
  assert.equal(dominantBiome(-1100, 0), 'forest')

  const dayValley = musicProfile('valley', 1, false, 0)
  const nightValley = musicProfile('valley', 0, false, 0)
  const photoValley = musicProfile('valley', 1, true, 0)
  assert.equal(dayValley.timbre, 'piano')
  assert.equal(nightValley.timbre, 'pad')
  assert.ok(nightValley.cutoff < dayValley.cutoff)
  assert.ok(photoValley.gain < dayValley.gain && photoValley.cutoff < dayValley.cutoff)
})

test('sparse breathing director triggers on cloudbreak, new biome, and rare phenomena, and schedules Web Audio nodes', () => {
  const dir = new MusicDirector()
  dir.reset(0, 0)
  // Quiet departure grace before opening motif
  let frame = dir.step({ dt: 0.5, x: 0, y: 80, z: 0, daylight: 1, rain: 0, cloudMist: 0, photo: false })
  assert.equal(frame.active, false)
  // Opening motif blooms after ~2.2s
  for (let i = 0; i < 6; i++)
    frame = dir.step({ dt: 0.4, x: 0, y: 80, z: 0, daylight: 1, rain: 0, cloudMist: 0, photo: false })
  assert.equal(frame.active, true)
  assert.equal(frame.trigger, 'departure')

  // Let departure phrase finish into natural silence ("留白")
  for (let i = 0; i < 55; i++)
    frame = dir.step({ dt: 0.4, x: 0, y: 80, z: 0, daylight: 1, rain: 0, cloudMist: 0, photo: false })
  assert.equal(frame.active, false)

  // Enter cloud and break out -> triggers 'cloudbreak' after brief silence
  for (let i = 0; i < 14; i++)
    dir.step({ dt: 0.4, x: 0, y: 170, z: 0, daylight: 1, rain: 0, cloudMist: 0.6, photo: false })
  frame = dir.step({ dt: 0.2, x: 0, y: 190, z: 0, daylight: 1, rain: 0, cloudMist: 0.02, photo: false })
  assert.equal(frame.active, true)
  assert.equal(frame.trigger, 'cloudbreak')

  // Finish phrase, enter silent breathing, then encounter a rainbow -> triggers 'phenomenon'
  for (let i = 0; i < 65; i++)
    frame = dir.step({ dt: 0.4, x: 0, y: 80, z: 0, daylight: 1, rain: 0, cloudMist: 0, photo: false })
  assert.equal(frame.active, false)
  for (let i = 0; i < 12; i++)
    dir.step({ dt: 0.4, x: 0, y: 80, z: 0, daylight: 1, rain: 0, cloudMist: 0, photo: false })
  frame = dir.step({
    dt: 0.2, x: 0, y: 80, z: 0, daylight: 1, rain: 0, cloudMist: 0, photo: false,
    phenomena: { rainbow: 0.55, meteors: 0, lanterns: 0, aurora: 0 },
  })
  assert.equal(frame.active, true)
  assert.equal(frame.trigger, 'phenomenon')

  // Verify ProceduralMusic synthesizes zero-asset Web Audio oscillators with photo ducking
  let oscStarts = 0
  let lastBusGain = -1
  const makeParam = (onTarget) => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime(v) { if (onTarget) onTarget(v) },
  })
  const makeNode = (onTarget) => ({
    gain: makeParam(onTarget),
    frequency: makeParam(),
    Q: makeParam(),
    delayTime: makeParam(),
    pan: makeParam(),
    type: 'sine',
    connect() {},
    start() { oscStarts++ },
    stop() {},
  })
  let firstGain = true
  const mockCtx = {
    currentTime: 1,
    state: 'running',
    createGain() {
      const track = firstGain
      firstGain = false
      return makeNode(track ? (v) => { lastBusGain = v } : null)
    },
    createBiquadFilter: () => makeNode(),
    createDelay: () => makeNode(),
    createStereoPanner: () => makeNode(),
    createOscillator: () => makeNode(),
  }
  const dest = { connect() {} }
  const synth = new ProceduralMusic(mockCtx, dest)
  synth.reset(0, -1100) // Frost Peaks (snow chime)
  for (let i = 0; i < 14; i++) {
    mockCtx.currentTime += 0.25
    synth.update({ x: 0, y: 120, z: -1100, daylight: 1, rain: 0, cloudMist: 0, photo: false }, true)
  }
  assert.ok(oscStarts > 0)
  const flightGain = lastBusGain
  mockCtx.currentTime += 0.25
  synth.update({ x: 0, y: 120, z: -1100, daylight: 1, rain: 0, cloudMist: 0, photo: true }, true)
  assert.ok(lastBusGain > 0 && lastBusGain < flightGain)
})
