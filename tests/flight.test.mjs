import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
const { Flight, ceiling } = await vite.ssrLoadModule('/src/flight.ts')
const { StampTracker, flightStamps, smokeStyles } = await vite.ssrLoadModule('/src/stamps.ts')
const { ratePhoto, pilotPassport, recommendNext, nearbyUndiscovered } = await vite.ssrLoadModule('/src/progression.ts')
const { valley, ground, surfaceHeight } = await vite.ssrLoadModule('/src/world.ts')
const { biplane, monoplane, seaplane } = await vite.ssrLoadModule('/src/plane.ts')
const { routes, remaining, region } = await vite.ssrLoadModule('/src/expeditions.ts')
const { departures, radius, extent, gorge } = await vite.ssrLoadModule('/src/frontier.ts')
const { conditions, cycle } = await vite.ssrLoadModule('/src/climate.ts')
const { airMailMissions, createAirMailSystem, findDropTarget } = await vite.ssrLoadModule('/src/mail.ts')
const { applyCameraPose, nextFlightView, targetFlightFov } = await vite.ssrLoadModule('/src/camera.ts')
const { SkywardStore } = await vite.ssrLoadModule('/src/storage.ts')
const {
  chapters,
  Ch2StampTracker,
  allRoutes,
  allSubjectIds,
  ch1SubjectIds,
  ch1StampIds,
  ch1MailIds,
  ch2SubjectIds,
  ch2StampIds,
  ch2MailIds,
  ch3SubjectIds,
  ch3StampIds,
  ch3MailIds,
  chapter1Progress,
  chapter2Progress,
  monoplaneLiveries,
  isMonoplaneLiveryUnlocked,
  seaplaneLiveries,
  isSeaplaneLiveryUnlocked,
} = await vite.ssrLoadModule('/src/chapter.ts')
const { musicProfile } = await vite.ssrLoadModule('/src/music.ts')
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
    assert.ok(Math.hypot(f.pos.x, f.pos.z) < radius + 90)
  }
  assert.ok(turned && returned)
})
test('twenty-four unique entries, visible first flock, finite scene transforms', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 16 / 9, 0.18, 3000)
  const world = valley(scene),
    aircraft = biplane()
  scene.add(aircraft.plane)
  assert.equal(new Set(world.items.map((s) => s.id)).size, 24)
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
    aircraft.animate(t, t * 37, 0.35, -0.2)
    world.animate(t, camera)
    scene.updateMatrixWorld(true)
    scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
})

test('all twenty-four targets contribute to one reward each across six routes', () => {
  const ids = routes.flatMap((route) => route.ids)
  const world = valley(new T.Scene())
  assert.equal(routes.length, 6)
  assert.equal(ids.length, 24)
  assert.deepEqual(new Set(ids), new Set(world.items.map((s) => s.id)))
  const photos = new Map(['gulls', 'arch', 'light', 'mill'].map((id) => [id, {}]))
  assert.deepEqual(remaining(routes[0], photos), [])
  assert.equal(remaining(routes[1], photos).length, 4)
  for (const id of routes[2].ids) {
    const { x, z } = world.items.find((s) => s.id === id).point
    assert.notEqual(region(x, z), '晨曦山谷')
    assert.ok(Math.hypot(x, z) > 532 && Math.hypot(x, z) < 748)
    photos.set(id, {})
  }
  assert.deepEqual(remaining(routes[2], photos), [])
  for (const id of [...routes[3].ids, ...routes[5].ids]) {
    const { x, z } = world.items.find((s) => s.id === id).point
    assert.ok(['霜冠雪山', '琉璃群岛', '丹霞峡谷', '杉海森林'].includes(region(x, z)))
    assert.ok(Math.hypot(x, z) > 740 && Math.hypot(x, z) < radius)
    photos.set(id, {})
  }
  assert.deepEqual(remaining(routes[3], photos), [])
  assert.deepEqual(remaining(routes[5], photos), [])
  for (const id of routes[4].ids) {
    const { y } = world.items.find((s) => s.id === id).point
    assert.ok(y >= 225, id)
    photos.set(id, {})
  }
  assert.deepEqual(remaining(routes[4], photos), [])
})

test('paint can be applied and restored without changing geometry', () => {
  const craft = biplane()
  const colors = craft.plane.children[0].children[0].geometry.attributes.color.array
  const original = colors.slice()
  for (const route of routes) {
    craft.paint(route.colors)
    assert.ok(colors.some((c, i) => c !== original[i]))
  }
  craft.paint()
  assert.deepEqual(colors, original)
})

test('building finishes survive batching with finite UVs and one finish per triangle', () => {
  const scene = new T.Scene()
  valley(scene)
  for(const name of ['snow-scrub','snow-spruce']){
    const batches=scene.getObjectsByProperty('name',name)
    assert.ok(batches.some(b=>b.count>0))
    const geo=batches[0].geometry
    for(const model of [geo,geo.userData.distant]){
      const color=model.attributes.color
      let white=0
      for(let i=0;i<color.count;i++) if(color.getX(i)>.52 && color.getZ(i)>.72) white++
      assert.ok(white>color.count*.1 && white<color.count*.9)
    }
  }
  const kinds = new Set()
  scene.traverse((o) => {
    const finish = o.geometry?.attributes.finish
    if (!finish) return
    assert.equal(finish.count, o.geometry.attributes.position.count)
    assert.ok(finish.array.every(Number.isFinite))
    for (let i = 0; i < finish.count; i += 3) {
      const id = finish.getZ(i)
      assert.equal(id, finish.getZ(i + 1))
      assert.equal(id, finish.getZ(i + 2))
      kinds.add(id)
    }
  })
  assert.deepEqual(kinds, new Set([0, 1, 2, 3, 4, 5, 6, 12]))
})

test('all departures clear visible terrain and return before leaving the mesh', () => {
  for (const { name, x, y, z, yaw } of departures) {
    assert.equal(region(x, z), name)
    assert.ok(y >= surfaceHeight(x, z) + 7, name)
    for (const lift of [0, -1]) {
      const f = new Flight()
      f.pos.set(x, y, z)
      f.yaw = yaw
      let turned = false,
        returned = false
      for (let i = 0; i < 60 * 150; i++) {
        f.step(1 / 60, 0, lift, 1)
        if (f.turnBack) turned = true
        if (turned && !f.turnBack) returned = true
        const { x, y, z } = f.pos
        assert.ok(Math.hypot(x, z) < extent && y <= ceiling && y >= surfaceHeight(x, z) + 6.999, name)
      }
      assert.ok(turned && returned, name)
    }
  }
  assert.ok(radius > 1100)
  assert.ok(ground(0, -1120) > 180)
  assert.ok(ground(78, 910) > 20 && ground(0, 910) < 0)
  assert.ok(ground(950, gorge(950)) < 0 && ground(950, gorge(950) + 130) > 110)
  assert.ok(ground(-974, 24) < 0)
})

test('Danxia mesas overlook a continuous channel with solid bridge and arch landings', () => {
  for (let x = 840; x <= 1800; x += 5) assert.ok(surfaceHeight(x, gorge(x)) < 0)
  for (const side of [-1, 1]) {
    for (const x of [984, 1462]) {
      assert.ok(surfaceHeight(x, gorge(x) + side * 115) >= 132)
    }
    assert.ok(surfaceHeight(1235, gorge(1235) + side * 68) > 52)
  }
  // A broad cap and a deeply incised tributary on opposite banks.
  for (let x = 1113; x <= 1193; x += 10) assert.ok(surfaceHeight(x, -225) > 170)
  assert.ok(surfaceHeight(1050, 188) < 55)
})

test('automatic time and weather cycle independently and can be pinned', () => {
  assert.equal(conditions(0, 0, 0).hour, conditions(cycle, 0, 0).hour)
  assert.equal(conditions(320, 0, 1).daylight, 0)
  assert.equal(conditions(0, 2, 3).rain, 1)
  assert.equal(conditions(0, 4, 4).mist, 1)
  let wet = false,
    clear = false
  for (let t = 0; t <= cycle; t++) {
    const c = conditions(t, 0, 0)
    wet ||= c.rain === 1
    clear ||= c.cloud === 0
    for (const v of [c.cloud, c.mist, c.rain, c.daylight, c.sunset]) assert.ok(v >= 0 && v <= 1)
    assert.equal(conditions(t, 2, 1).hour, 12)
    assert.equal(conditions(t, 2, 1).rain, 0)
  }
  assert.ok(wet && clear)
})

test('the moving sailboat stays afloat and repeats exactly at a paused time', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    world = valley(scene)
  const boat = world.items.find((s) => s.id === 'sloop').point
  world.animate(0, camera)
  const initial = boat.clone()
  for (let t = 1; t <= 80; t++) {
    world.animate(t, camera)
    assert.ok(ground(boat.x, boat.z) < 0)
    const at = boat.clone()
    world.animate(t, camera)
    assert.ok(boat.equals(at))
  }
  assert.ok(!boat.equals(initial))
})

test('each new route continues for a kilometre and has distinct terrain past the old boundary', () => {
  for (const d of departures.slice(1)) {
    assert.ok(radius - Math.hypot(d.x, d.z) >= 1000, d.name)
    for (let step = 0; step <= 1000; step += 10) {
      const x = d.x - step * Math.sin(d.yaw),
        z = d.z - step * Math.cos(d.yaw)
      assert.equal(region(x, z), d.name)
      assert.ok(surfaceHeight(x, z) < 207)
    }
  }
  assert.ok(ground(0, -1380) < 0 && ground(64, -1660) > 175)
  assert.ok(ground(-298, 1580) > 50 && ground(0, 1580) < 0)
  assert.ok(ground(1462, gorge(1462)) < 0 && ground(1462, gorge(1462) + 136) > 110)
  assert.ok(ground(-1370, 18) < 0 && ground(-1630, -183) < 0)
})

test('new wildlife and cable cars follow the simulation clock and stay clear of terrain', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    world = valley(scene)
  const cars = scene.getObjectsByProperty('name', 'gondola')
  const boats = scene.getObjectsByProperty('name', 'outrigger')
  const pods = scene.getObjectsByProperty('name', 'dolphin')
  assert.deepEqual([cars.length, boats.length, pods.length], [4, 3, 8])
  const tracked = [...cars, ...boats, ...pods]
  world.animate(0, camera)
  const initial = tracked.map((o) => o.position.clone())
  for (let i = 1; i <= 200; i++) {
    world.animate(i * 0.2, camera)
    for (const o of cars) assert.ok(o.position.y - 15 > surfaceHeight(o.position.x, o.position.z))
    for (const o of [...boats, ...pods]) assert.ok(surfaceHeight(o.position.x, o.position.z) < 0)
  }
  for (const [i, o] of tracked.entries()) assert.ok(!o.position.equals(initial[i]))
  world.animate(0, camera)
  for (const [i, o] of tracked.entries()) assert.ok(o.position.equals(initial[i]))
})

test('throttle holds on release and settles to level speed after engine spool-up', () => {
  const f = new Flight()
  for (let i = 0; i < 15; i++) f.step(1 / 60, 0, 0, 1)
  assert.ok(Math.abs(f.throttle - 0.7) < 1e-6)
  assert.ok(f.engine > 0.5 && f.engine < f.throttle)
  for (let i = 0; i < 360; i++) f.step(1 / 60, 0, 0, 0)
  assert.ok(Math.abs(f.throttle - 0.7) < 1e-6)
  assert.ok(Math.abs(f.speed - 27.8) < 0.01)
})

test('idle, cruise and full power are bounded and repeatable at different frame rates', () => {
  for (const hz of [20, 60, 120]) {
    const f = new Flight()
    for (const [input, expected, speed] of [[-1, 0, 11], [1, 1, 35], [0, 0.5, 23]]) {
      if (!input) f.setThrottle(0.5)
      for (let i = 0; i < hz * 7; i++) f.step(1 / hz, 0, 0, input)
      assert.equal(f.throttle, expected)
      assert.ok(Math.abs(f.speed - speed) < 0.01)
    }
  }
})

test('holding dive or climb at altitude limits levels the nose without changing throttle', () => {
  for (const lift of [-1, 1]) {
    const f = new Flight()
    f.pos.set(0, lift < 0 ? 8 : ceiling - 3, 150)
    f.setThrottle(0.8)
    for (let i = 0; i < 180; i++) f.step(1 / 60, 0, lift, 0)
    assert.ok(Math.abs(f.pitch) < 0.01)
    assert.ok(f.pos.y >= 5 && f.pos.y <= ceiling)
    assert.equal(f.throttle, 0.8)
  }
})

test('thermals provide bounded climb lift and cloud mist activates only inside low clouds', () => {
  const world = valley(new T.Scene())
  assert.ok(world.updraft(188, 110, 58) > 0.7)
  assert.equal(world.updraft(0, 84, 310), 0)
  const f = new Flight()
  const y0 = f.pos.y
  for (let i = 0; i < 60; i++) f.step(1 / 60, 0, 0, 0, 1)
  assert.ok(f.pos.y > y0 + 2 && f.pos.y <= ceiling)
  assert.equal(world.cloudMist(new T.Vector3(0, 40, 0)), 0)
})

test('low flyby triggers synchronized dolphin breach and balloon burner salute', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    world = valley(scene)
  const dolphins = scene.getObjectsByProperty('name', 'dolphin').slice(0, 4)
  const t = 1.4
  world.animate(t, camera)
  const calmSpread = Math.max(...dolphins.map((d) => d.position.y)) - Math.min(...dolphins.map((d) => d.position.y))
  world.animate(t, camera, new T.Vector3(-10, 22, 911))
  const excitedSpread =
    Math.max(...dolphins.map((d) => d.position.y)) - Math.min(...dolphins.map((d) => d.position.y))
  assert.ok(excitedSpread < calmSpread)
  const balloonItem = world.items.find((s) => s.id === 'balloon')
  world.animate(t, camera)
  const calmY = balloonItem.point.y
  world.animate(t, camera, new T.Vector3(-118, 158, -25))
  assert.ok(balloonItem.point.y > calmY + 1.5)
})

test('barrel roll completes 360° smoothly, scenic autopilot steers safely, and flight stamps detect stunts', () => {
  const f = new Flight()
  assert.equal(f.triggerRoll(1), true)
  assert.equal(f.isRolling, true)
  let sawSpin = false
  for (let i = 0; i < 70; i++) {
    const auto = f.scenicControl()
    f.step(1 / 60, auto.steer, auto.lift, 0)
    if (Math.abs(f.visualRoll - f.roll) > 1.5) sawSpin = true
  }
  assert.ok(sawSpin && !f.isRolling)

  const tracker = new StampTracker()
  const earned = new Set()
  const feed = (dt, pos, g, tIdx, rolling) => {
    for (const id of tracker.step(dt, pos, g, tIdx, rolling)) earned.add(id)
  }
  // Under seven-arch bridge
  feed(0.1, new T.Vector3(-20, 14, -85), -2, -1, false)
  feed(0.1, new T.Vector3(-20, 14, -95), -2, -1, false)
  // Under Danxia canyon bridge & Sea Arch
  feed(0.1, new T.Vector3(980, 90, gorge(984)), -2, -1, false)
  feed(0.1, new T.Vector3(990, 90, gorge(984)), -2, -1, false)
  feed(0.1, new T.Vector3(28, 22, 1140), -2, -1, false)
  feed(0.1, new T.Vector3(28, 22, 1150), -2, -1, false)
  // Water skimming 3.1s, thermal chain (0 -> 1), sky realm (>=225m), sky portal fly-through, barrel roll finish
  for (let i = 0; i < 32; i++) feed(0.1, new T.Vector3(0, 12, 200), -3, -1, false)
  feed(0.1, new T.Vector3(188, 120, 58), 40, 0, true)
  feed(0.1, new T.Vector3(472, 232, 48), 80, 1, false)
  feed(0.1, new T.Vector3(255, 275, -245), 60, -1, false)
  assert.equal(flightStamps.length, 10)
  assert.equal(smokeStyles.length, 5)
  for (const id of [
    'bridge_arch',
    'canyon_under',
    'sea_arch',
    'water_skim',
    'thermal_chain',
    'sky_realm',
    'sky_portal',
    'barrel_ace',
  ]) {
    assert.ok(earned.has(id), 'missing stamp ' + id)
  }
})

test('photo rating, pilot passport ranks, and nearby / recommended light guidance work cleanly', () => {
  const edgeShot = ratePhoto({
    centerError: 0.34,
    distance: 310,
    zoom: 1,
    daylight: 0.95,
    rain: 0,
    orbitPhoto: false,
    filterIdx: 0,
  })
  const goldShot = ratePhoto({
    centerError: 0.04,
    distance: 110,
    zoom: 1.5,
    daylight: 0.4,
    rain: 0,
    phenomena: { rainbow: 0.5, meteors: 0, lanterns: 0, aurora: 0 },
    orbitPhoto: true,
    filterIdx: 1,
  })
  assert.equal(edgeShot.stars, 1)
  assert.equal(goldShot.stars, 3)
  assert.ok(goldShot.tags.includes('居正构图') && goldShot.tags.includes('限定天象'))

  const novice = pilotPassport(0, 24, 0, 0, 10)
  const legend = pilotPassport(24, 24, 24, 10, 10)
  assert.equal(novice.title, '见习邮差')
  assert.equal(legend.title, '苍穹传奇')
  assert.equal(legend.pct, 100)

  const items = [
    { id: 'a', name: 'A', point: new T.Vector3(0, 80, 100) },
    { id: 'b', name: 'B', point: new T.Vector3(0, 80, -120) },
  ]
  const pos = new T.Vector3(0, 80, 0)
  const near = nearbyUndiscovered(pos, 0, items, new Map(), undefined, 260)
  assert.equal(near?.item.id, 'a')
  const rec1 = recommendNext(pos, items, new Map([['a', { stars: 2 }]]))
  assert.equal(rec1?.item.id, 'b')
  assert.equal(rec1?.reason, 'new')
  const rec2 = recommendNext(pos, items, new Map([['a', { stars: 2 }], ['b', { stars: 3 }]]))
  assert.equal(rec2?.item.id, 'a')
  assert.equal(rec2?.reason, 'upgrade')
})

test('air mail parcel drop lands within target catch zone, triggers completion, and supports passport progress', () => {
  assert.equal(airMailMissions.length, 8)
  const scene = new T.Scene()
  const system = createAirMailSystem(scene, surfaceHeight)
  const delivered = new Map()
  const first = airMailMissions[0]
  const dropPos = new T.Vector3(first.target.x + 25, 90, first.target.z + 20)

  const zone = findDropTarget(dropPos, first.id, delivered)
  assert.ok(zone && zone.inRange && zone.mission.id === first.id)

  const dropped = system.drop(dropPos, 0, 22, first.id, delivered)
  assert.equal(dropped.launched, true)
  assert.equal(dropped.inRangeTarget?.id, first.id)

  let completed = []
  for (let i = 0; i < 400; i++) {
    const res = system.update(0.05, i * 0.05, dropPos, first.id, delivered, true)
    if (res.completed.length) {
      completed = res.completed
      break
    }
  }
  assert.equal(completed.length, 1)
  assert.equal(completed[0].id, first.id)

  const passWithMail = pilotPassport(24, 24, 24, 10, 10, 8, 8)
  assert.equal(passWithMail.pct, 100)
  assert.equal(passWithMail.title, '苍穹传奇')
})

test('multi-view camera poses and cockpit pilot toggle produce finite transforms', () => {
  const craft = biplane()
  const f = new Flight()
  const cam = new T.PerspectiveCamera(54, 16 / 9, 0.18, 3000)

  assert.equal(nextFlightView('third'), 'cockpit')
  assert.equal(nextFlightView('cockpit'), 'wing')
  assert.equal(nextFlightView('wing'), 'third')

  for (const view of ['third', 'cockpit', 'wing']) {
    craft.setCockpitView(view === 'cockpit')
    craft.animate(2.5, 2.5 * 37, -0.32, 0.24, 28, 0.8, -0.32)
    assert.equal(craft.horizonUniforms.uRoll.value, -0.32)
    assert.equal(craft.horizonUniforms.uPitch.value, 0.24)
    applyCameraPose({
      cam,
      plane: craft.plane,
      flight: f,
      mode: 'flight',
      flightView: view,
      orbitPhoto: false,
      lookX: 0,
      lookY: 0,
      zoom: 1,
      time: 2.5,
      clearanceAt: surfaceHeight,
    })
    cam.updateMatrixWorld(true)
    assert.ok(cam.matrixWorld.elements.every(Number.isFinite), view)
    assert.ok(targetFlightFov(23, view) > 50)
  }
})

test('passport backup export and import validates schema and restores progress cleanly', () => {
  const storeA = new SkywardStore()
  storeA.saveStamp('bridge_arch', '2026/12/25')
  storeA.saveDelivery('mill_to_light', '2026/12/25')
  storeA.savePhoto('gulls', {
    src: 'data:image/jpeg;base64,/9j/4AAQ',
    date: '2026/12/25',
    stars: 3,
    score: 92,
    tags: ['居正构图'],
  })
  const backup = storeA.exportBackup()

  const storeB = new SkywardStore()
  const res = storeB.importBackup(backup, ['gulls', 'mill'], ['mill_to_light', 'valley_to_summit'])
  assert.equal(res.ok, true)
  assert.equal(storeB.photos.get('gulls')?.stars, 3)
  assert.equal(storeB.stamps.get('bridge_arch'), '2026/12/25')
  assert.equal(storeB.deliveries.get('mill_to_light'), '2026/12/25')

  const bad = storeB.importBackup('invalid', ['gulls'], ['mill_to_light'])
  assert.equal(bad.ok, false)
})

test('chapter 2 builds sixteen unique wonders, valid building finishes, visible flamingo flock, and finite transforms', () => {
  const ch2 = chapters.ch2
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(54, 16 / 9, 0.18, 3000)
  const world = ch2.buildWorld(scene)
  assert.equal(world.items.length, 16)
  assert.equal(new Set(world.items.map((s) => s.id)).size, 16)
  assert.equal(ch2.routes.length, 4)
  assert.deepEqual(new Set(ch2.routes.flatMap((r) => r.ids)), new Set(world.items.map((s) => s.id)))
  assert.equal(allRoutes.length, 14)
  assert.equal(allSubjectIds.length, 56)

  // First takeoff view frames the Flamingo flock ahead
  const dep = ch2.departures[0]
  cam.position.set(dep.x, dep.y, dep.z)
  cam.rotation.x = -0.13
  cam.updateMatrixWorld()
  world.animate(0, cam)
  const fp = world.items.find((s) => s.id === 'flamingos').point.clone().project(cam)
  assert.ok(fp.z > 0 && fp.z < 1 && Math.hypot(fp.x * cam.aspect, fp.y) < 0.45)

  // Verify finite transforms and valid finish attributes across simulation times
  for (const t of [0, 5, 22, 95]) {
    world.animate(t, cam, new T.Vector3(dep.x, dep.y, dep.z))
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      const fin = o.geometry?.attributes?.finish
      if (fin) {
        assert.equal(fin.count, o.geometry.attributes.position.count)
        assert.ok(fin.array.every(Number.isFinite))
      }
    })
  }
})

test('chapter 2 departures clear terrain, turn back safely, and support dynamic train airmail, stamps, and music', () => {
  const ch2 = chapters.ch2
  assert.ok(ch2.radius > radius + 500, 'chapter 2 map is significantly expanded for faster aircraft')
  for (const { name, x, y, z, yaw } of ch2.departures) {
    assert.equal(ch2.region(x, z), name)
    assert.ok(y >= ch2.surfaceHeight(x, z) + 7, name)
    const f = new Flight(ch2.clearance, ch2.scenicWaypoints, 'monoplane', ch2.radius)
    f.pos.set(x, y, z)
    f.yaw = yaw
    let turned = false
    for (let i = 0; i < 60 * 110; i++) {
      f.step(1 / 60, 0, 0, 1)
      if (f.turnBack) turned = true
      assert.ok(Math.hypot(f.pos.x, f.pos.z) < ch2.extent && f.pos.y >= ch2.surfaceHeight(f.pos.x, f.pos.z) + 6.999)
    }
    assert.ok(turned, name)
  }

  // Dynamic moving Sea Train airmail drop
  const scene = new T.Scene()
  const world = ch2.buildWorld(scene)
  world.animate(8, new T.PerspectiveCamera())
  const trainPt = world.dynamicMailTargets.get('ch2_mirror_train')
  assert.ok(trainPt)
  const mailSys = createAirMailSystem(scene, ch2.surfaceHeight)
  const delivered = new Map()
  const dropPos = new T.Vector3(trainPt.x + 15, 72, trainPt.z + 15)
  const dropRes = mailSys.drop(dropPos, 0, 20, 'ch2_mirror_train', delivered, ch2.mails, world.dynamicMailTargets)
  assert.equal(dropRes.launched, true)
  assert.equal(dropRes.inRangeTarget?.id, 'ch2_mirror_train')
  let done = false
  for (let i = 0; i < 300; i++) {
    const step = mailSys.update(0.05, i * 0.05, dropPos, 'ch2_mirror_train', delivered, false, ch2.mails, world.dynamicMailTargets)
    if (step.completed.some((m) => m.id === 'ch2_mirror_train')) {
      done = true
      break
    }
  }
  assert.ok(done)

  // Chapter 2 stamps & bespoke music palettes
  const tracker = new Ch2StampTracker()
  const got = new Set()
  const feed = (dt, p, g, tp) => {
    for (const id of tracker.step(dt, p, g, tp)) got.add(id)
  }
  feed(0.1, new T.Vector3(0, 60, -1415), 25, trainPt)
  feed(0.1, new T.Vector3(0, 60, -1425), 25, trainPt)
  feed(0.1, new T.Vector3(1385, 22, 198), -2, trainPt)
  feed(0.1, new T.Vector3(1385, 22, 208), -2, trainPt)
  for (let i = 0; i < 32; i++) feed(0.1, new T.Vector3(trainPt.x + 12, 12, trainPt.z), -2, trainPt)
  feed(0.1, new T.Vector3(-225, 240, -215), 10, trainPt)
  for (const id of ['ch2_dune_arch', 'ch2_secret_cove', 'ch2_mirror_skim', 'ch2_train_escort', 'ch2_astral_city']) {
    assert.ok(got.has(id), 'missing ch2 stamp ' + id)
  }
  assert.equal(musicProfile('valley', 1, false, 0, 'ch2').timbre, 'chime')
  assert.equal(musicProfile('canyon', 1, false, 0, 'ch2').timbre, 'piano')
})

test('monoplane builds cleanly, paints reversibly, and outperforms biplane in top speed, acceleration, and turning', () => {
  const mono = monoplane()
  const body = mono.plane.children[0].children[0]
  const color = body.geometry.getAttribute('color')
  const before = Float32Array.from(color.array)
  const count = body.geometry.getAttribute('position').count
  mono.paint([0xc42822, 0xf6cf68])
  assert.equal(body.geometry.getAttribute('position').count, count)
  assert.notDeepEqual(Float32Array.from(color.array), before)
  mono.paint()
  assert.deepEqual(Float32Array.from(color.array), before)

  // Verify cockpit view, animation & camera poses stay finite
  mono.setCockpitView(true)
  mono.animate(1.5, 12, 0.4, 0.15, 42, 0.8, 0.4)
  assert.ok(Math.abs(mono.horizonUniforms.uRoll.value - 0.4) < 1e-6)
  const cam = new T.PerspectiveCamera(54, 1.6, 0.18, 3000)
  const fMono = new Flight(undefined, undefined, 'monoplane')
  for (const view of ['third', 'cockpit', 'wing']) {
    applyCameraPose({
      cam,
      plane: mono.plane,
      flight: fMono,
      mode: 'flight',
      flightView: view,
      orbitPhoto: false,
      lookX: 0,
      lookY: 0,
      zoom: 1,
      time: 2,
      clearanceAt: surfaceHeight,
      cockpitEye: mono.cockpitEye,
      cockpitLookY: mono.cockpitLookY,
      wingCamOffset: mono.wingCamOffset,
    })
    assert.ok(cam.position.toArray().every(Number.isFinite), view)
  }

  // Verify cockpit head-look turns left/right/up/down and returns cleanly to forward view
  const fwd = new T.Vector3()
  const lookDir = (headYaw, headPitch) => {
    applyCameraPose({
      cam,
      plane: mono.plane,
      flight: fMono,
      mode: 'flight',
      flightView: 'cockpit',
      orbitPhoto: false,
      lookX: 0,
      lookY: 0,
      zoom: 1,
      time: 2,
      clearanceAt: surfaceHeight,
      cockpitEye: mono.cockpitEye,
      cockpitLookY: mono.cockpitLookY,
      headYaw,
      headPitch,
    })
    return cam.getWorldDirection(fwd.clone())
  }
  const center = lookDir(0, 0)
  const left = lookDir(1.2, 0)
  const right = lookDir(-1.2, 0)
  const up = lookDir(0, 0.5)
  const down = lookDir(0, -0.35)
  assert.ok(left.x < -0.7 && right.x > 0.7, 'cockpit head turns left and right')
  assert.ok(up.y > center.y + 0.3 && down.y < center.y - 0.25, 'cockpit head tilts up and down')
  assert.ok(lookDir(0, 0).distanceTo(center) < 1e-6, 'cockpit head returns to straight ahead')

  // Compare acceleration (from idle to full throttle), top speed, and turning rate vs biplane
  const biAcc = new Flight(undefined, undefined, 'biplane')
  const monoAcc = new Flight(undefined, undefined, 'monoplane')
  biAcc.setThrottle(0)
  monoAcc.setThrottle(0)
  for (let i = 0; i < 60 * 5; i++) {
    biAcc.step(1 / 60, 0, 0, 0)
    monoAcc.step(1 / 60, 0, 0, 0)
  }
  const biStart = biAcc.speed
  const monoStart = monoAcc.speed
  biAcc.setThrottle(1)
  monoAcc.setThrottle(1)
  for (let i = 0; i < 90; i++) {
    biAcc.step(1 / 60, 0, 0, 0)
    monoAcc.step(1 / 60, 0, 0, 0)
  }
  assert.ok(monoAcc.speed - monoStart > biAcc.speed - biStart, 'monoplane accelerates faster')

  for (let i = 0; i < 60 * 8; i++) {
    biAcc.step(1 / 60, 0, 0, 0)
    monoAcc.step(1 / 60, 0, 0, 0)
  }
  assert.ok(monoAcc.speed > biAcc.speed + 6, 'monoplane reaches higher top speed')

  const biTurn = new Flight(undefined, undefined, 'biplane')
  const monoTurn = new Flight(undefined, undefined, 'monoplane')
  biTurn.setThrottle(1)
  monoTurn.setThrottle(1)
  for (let i = 0; i < 60 * 5; i++) {
    biTurn.step(1 / 60, 0, 0, 0)
    monoTurn.step(1 / 60, 0, 0, 0)
  }
  const biYaw0 = biTurn.yaw
  const monoYaw0 = monoTurn.yaw
  for (let i = 0; i < 120; i++) {
    biTurn.step(1 / 60, 1, 0, 0)
    monoTurn.step(1 / 60, 1, 0, 0)
  }
  const biTurnRadius = (biTurn.speed * 2) / Math.abs(biTurn.yaw - biYaw0)
  const monoTurnRadius = (monoTurn.speed * 2) / Math.abs(monoTurn.yaw - monoYaw0)
  assert.ok(monoTurnRadius > biTurnRadius * 1.35, 'faster monoplane carves a wider turning radius')
})

test('monoplane unlocks strictly upon completing all of Chapter 1, and Chapter 2 achievements unlock its liveries', () => {
  const photos = new Map()
  const stamps = new Map()
  const deliveries = new Map()
  const dummyCard = { src: 'data:image/jpeg;base64,abc', date: '2026/12/25', stars: 2 }

  assert.equal(chapter1Progress(photos, stamps, deliveries).unlocked, false)
  for (const id of ch1SubjectIds) photos.set(id, dummyCard)
  for (const id of ch1StampIds) stamps.set(id, '2026/12/25')
  // Still missing 1 Chapter 1 mail delivery -> must remain locked
  for (const id of ch1MailIds.slice(0, -1)) deliveries.set(id, '2026/12/25')
  assert.equal(chapter1Progress(photos, stamps, deliveries).unlocked, false)

  // Complete final Chapter 1 mail -> unlocked!
  deliveries.set(ch1MailIds[ch1MailIds.length - 1], '2026/12/25')
  assert.equal(chapter1Progress(photos, stamps, deliveries).unlocked, true)

  // Chapter 2 achievement liveries for the monoplane
  const routeLiv = monoplaneLiveries.find((l) => l.kind === 'route')
  const stampLiv = monoplaneLiveries.find((l) => l.kind === 'ch2_stamps')
  const mailLiv = monoplaneLiveries.find((l) => l.kind === 'ch2_mails')
  assert.ok(routeLiv && stampLiv && mailLiv)
  assert.equal(isMonoplaneLiveryUnlocked(routeLiv, photos, stamps, deliveries), false)
  assert.equal(isMonoplaneLiveryUnlocked(stampLiv, photos, stamps, deliveries), false)
  assert.equal(isMonoplaneLiveryUnlocked(mailLiv, photos, stamps, deliveries), false)

  for (const id of chapters.ch2.routes[0].ids) photos.set(id, dummyCard)
  for (const id of ch2StampIds) stamps.set(id, '2026/12/25')
  for (const id of ch2MailIds) deliveries.set(id, '2026/12/25')
  assert.equal(isMonoplaneLiveryUnlocked(routeLiv, photos, stamps, deliveries), true)
  assert.equal(isMonoplaneLiveryUnlocked(stampLiv, photos, stamps, deliveries), true)
  assert.equal(isMonoplaneLiveryUnlocked(mailLiv, photos, stamps, deliveries), true)

  // Backup export & import preserves unlocked monoplane and its Chapter 2 livery
  const storeA = new SkywardStore()
  for (const [k, v] of photos) storeA.photos.set(k, v)
  for (const [k, v] of stamps) storeA.stamps.set(k, v)
  for (const [k, v] of deliveries) storeA.deliveries.set(k, v)
  storeA.saveAircraft('monoplane')
  assert.equal(storeA.aircraft, 'monoplane')
  storeA.saveMonoPaint(stampLiv.name)
  const backup = storeA.exportBackup()

  const storeB = new SkywardStore()
  const res = storeB.importBackup(backup, allSubjectIds, [])
  assert.equal(res.ok, true)
  assert.equal(storeB.aircraft, 'monoplane')
  assert.equal(storeB.monoPaint, stampLiv.name)
})

test('tail surfaces, differential ailerons, and speed-scheduled flaps deflect in aerodynamically accurate directions', () => {
  for (const craft of [biplane(), monoplane(), seaplane()]) {
    // 1. Banking & turning LEFT (steerCmd = -1, roll > 0):
    //    Left aileron UP (rot.x < 0), Right aileron DOWN (rot.x > 0), with differential travel (|up| > |down|),
    //    and Rudder LEFT (rot.y < 0).
    craft.animate(0, 0, 0.5, 0, 24, 0, 0.5, { steerCmd: -1, liftCmd: 0, flap: 0 })
    const leftTurn = { ...craft.controlReadout }
    assert.ok(leftTurn.leftAileron < -0.25, `${craft.id}: left aileron deflects UP on left bank`)
    assert.ok(leftTurn.rightAileron > 0.15, `${craft.id}: right aileron deflects DOWN on left bank`)
    assert.ok(
      Math.abs(leftTurn.leftAileron) > Math.abs(leftTurn.rightAileron),
      `${craft.id}: up-going aileron travels further (differential deflection)`,
    )
    assert.ok(leftTurn.rudder < -0.2, `${craft.id}: rudder deflects LEFT into left turn`)

    // 2. Pulling UP (liftCmd = +1, pitch > 0): Elevator trailing edge UP (rot.x < 0)
    craft.animate(0, 0, 0, 0.4, 24, 0, 0, { steerCmd: 0, liftCmd: 1, flap: 0 })
    assert.ok(craft.controlReadout.elevator < -0.25, `${craft.id}: elevator deflects UP to climb`)

    // 3. Pushing DOWN (liftCmd = -1, pitch < 0): Elevator trailing edge DOWN (rot.x > 0)
    craft.animate(0, 0, 0, -0.4, 24, 0, 0, { steerCmd: 0, liftCmd: -1, flap: 0 })
    assert.ok(craft.controlReadout.elevator > 0.2, `${craft.id}: elevator deflects DOWN to dive`)

    // 4. Monoplane deploys under-wing split flaps on slow glide & retracts flush at high speed;
    //    vintage biplane uses authentic no-flap wings (flap stays 0)
    const fSlow = new Flight(undefined, undefined, craft.id)
    fSlow.setThrottle(0)
    for (let i = 0; i < 60 * 6; i++) fSlow.step(1 / 60, 0, 0, 0)
    craft.animate(0, 0, 0, 0, fSlow.speed, 0, 0, { steerCmd: 0, liftCmd: 0, flap: fSlow.flap })
    if (craft.id === 'monoplane' || craft.id === 'seaplane') {
      assert.ok(fSlow.flap > 0.45, `${craft.id} low-speed glide schedules flaps`)
      assert.ok(craft.controlReadout.flap > 0.3, `${craft.id} flaps deflect downward`)
    } else {
      assert.equal(craft.controlReadout.flap, 0, 'classic biplane keeps authentic flapless wings')
    }

    const fFast = new Flight(undefined, undefined, craft.id)
    fFast.setThrottle(1)
    for (let i = 0; i < 60 * 6; i++) fFast.step(1 / 60, 0, 0, 0)
    craft.animate(0, 0, 0, 0, fFast.speed, 0, 0, { steerCmd: 0, liftCmd: 0, flap: fFast.flap })
    assert.ok(craft.controlReadout.flap < 0.03, `${craft.id}: flaps tuck flush at cruise/top speed`)
  }
})

test('seaplane (Volmer VJ-22) builds cleanly, paints reversibly, unlocks via Chapter 2, and supports water taxiing & takeoff', () => {
  // 1. Model geometry & reversible paint
  const sea = seaplane()
  assert.equal(sea.id, 'seaplane')
  sea.plane.traverse((o) => {
    if (o.geometry) {
      const p = o.geometry.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        assert.ok(Number.isFinite(p.getX(i)) && Number.isFinite(p.getY(i)) && Number.isFinite(p.getZ(i)))
      }
    }
  })
  sea.paint([0x1d8a84, 0xf6ebd2])
  sea.paint()

  // 2. Chapter 2 strict unlock for seaplane, Chapter 3 liveries, and backup round-trip
  const photos = new Map()
  const stamps = new Map()
  const deliveries = new Map()
  const dummyCard = { src: 'data:image/jpeg;base64,abc', date: '2026/12/26', stars: 3 }
  assert.equal(chapter2Progress(photos, stamps, deliveries).unlocked, false)
  for (const id of ch2SubjectIds) photos.set(id, dummyCard)
  for (const id of ch2StampIds) stamps.set(id, '2026/12/26')
  // Still missing 1 Chapter 2 mail delivery -> must remain locked
  for (const id of ch2MailIds.slice(0, -1)) deliveries.set(id, '2026/12/26')
  assert.equal(chapter2Progress(photos, stamps, deliveries).unlocked, false)
  deliveries.set(ch2MailIds[ch2MailIds.length - 1], '2026/12/26')
  assert.equal(chapter2Progress(photos, stamps, deliveries).unlocked, true)

  // Chapter 3 achievements unlock seaplane liveries
  const routeLiv = seaplaneLiveries.find((l) => l.kind === 'route')
  const stampLiv = seaplaneLiveries.find((l) => l.kind === 'ch3_stamps')
  const mailLiv = seaplaneLiveries.find((l) => l.kind === 'ch3_mails')
  assert.ok(routeLiv && stampLiv && mailLiv)
  assert.equal(isSeaplaneLiveryUnlocked(routeLiv, photos, stamps, deliveries), false)
  assert.equal(isSeaplaneLiveryUnlocked(stampLiv, photos, stamps, deliveries), false)
  assert.equal(isSeaplaneLiveryUnlocked(mailLiv, photos, stamps, deliveries), false)

  for (const id of chapters.ch3.routes[0].ids) photos.set(id, dummyCard)
  for (const id of ch3StampIds) stamps.set(id, '2026/12/26')
  for (const id of ch3MailIds) deliveries.set(id, '2026/12/26')
  assert.equal(isSeaplaneLiveryUnlocked(routeLiv, photos, stamps, deliveries), true)
  assert.equal(isSeaplaneLiveryUnlocked(stampLiv, photos, stamps, deliveries), true)
  assert.equal(isSeaplaneLiveryUnlocked(mailLiv, photos, stamps, deliveries), true)

  const storeA = new SkywardStore()
  for (const [k, v] of photos) storeA.photos.set(k, v)
  for (const [k, v] of stamps) storeA.stamps.set(k, v)
  for (const [k, v] of deliveries) storeA.deliveries.set(k, v)
  storeA.saveAircraft('seaplane')
  assert.equal(storeA.aircraft, 'seaplane')
  storeA.saveSeaplanePaint(stampLiv.name)
  const backup = storeA.exportBackup()

  const storeB = new SkywardStore()
  const res = storeB.importBackup(backup, allSubjectIds, [])
  assert.equal(res.ok, true)
  assert.equal(storeB.aircraft, 'seaplane')
  assert.equal(storeB.seaplanePaint, stampLiv.name)

  // 3. Water taxiing, rudder steering, takeoff, and dry-land clearance
  const waterWorld = () => -8
  const fw = new Flight(waterWorld, undefined, 'seaplane')
  fw.pos.set(0, 12, 0)
  fw.setThrottle(0.25)
  for (let i = 0; i < 60 * 6; i++) fw.step(1 / 60, 0, -0.9, 0)
  assert.equal(fw.onWater, true, 'seaplane settles onto open water surface')
  assert.ok(Math.abs(fw.pos.y - 0.72) < 0.35, `hull rests at waterline (got ${fw.pos.y})`)

  // Idle taxi slows down gently while staying on water and steering with level wings
  fw.setThrottle(0)
  const yaw0 = fw.yaw
  for (let i = 0; i < 60 * 3; i++) fw.step(1 / 60, 0.8, 0, 0)
  assert.equal(fw.onWater, true, 'stays on water while taxiing at idle')
  assert.ok(Math.abs(fw.yaw - yaw0) > 0.3, 'water rudder steers yaw on the surface')
  assert.ok(Math.abs(fw.roll) < 0.12, 'wings stay nearly level on water')
  assert.ok(fw.speed < 12, `idle water taxi slows smoothly (got ${fw.speed})`)

  // Full throttle + pull up lifts cleanly off the water
  fw.setThrottle(1)
  for (let i = 0; i < 60 * 4; i++) fw.step(1 / 60, 0, 0.85, 0)
  assert.equal(fw.onWater, false, 'seaplane lifts off water cleanly')
  assert.ok(fw.pos.y > 6, `climbs above water after takeoff (got ${fw.pos.y})`)

  // Dry land still enforces terrain clearance
  const landWorld = () => 20
  const fl = new Flight(landWorld, undefined, 'seaplane')
  fl.pos.set(0, 32, 0)
  for (let i = 0; i < 60 * 3; i++) fl.step(1 / 60, 0, -1, 0)
  assert.equal(fl.onWater, false, 'does not water-taxi on dry land')
  assert.ok(fl.pos.y >= 27, `maintains land clearance (got ${fl.pos.y})`)
})

test('realistic yet approachable turning physics: speed/tan(roll), bank-and-yank, roll inertia, aileron rollout, barrel roll & water rudder', () => {
  const flatGround = () => -10
  const openSky = () => -10

  // 1. Speed-dependent turning & superlinear tan(roll) turn rate on the same aircraft (biplane)
  const slowTurn = new Flight(openSky, undefined, 'biplane')
  const fastTurn = new Flight(openSky, undefined, 'biplane')
  slowTurn.setThrottle(0.15)
  fastTurn.setThrottle(1)
  for (let i = 0; i < 60 * 6; i++) {
    slowTurn.step(1 / 60, 0, 0, 0)
    fastTurn.step(1 / 60, 0, 0, 0)
  }
  const slowYaw0 = slowTurn.yaw
  const fastYaw0 = fastTurn.yaw
  for (let i = 0; i < 90; i++) {
    slowTurn.step(1 / 60, 1, 0, 0)
    fastTurn.step(1 / 60, 1, 0, 0)
  }
  const slowDyaw = Math.abs(slowTurn.yaw - slowYaw0)
  const fastDyaw = Math.abs(fastTurn.yaw - fastYaw0)
  assert.ok(fastDyaw < slowDyaw, `higher speed turns slower in rad/s (fast ${fastDyaw.toFixed(3)} vs slow ${slowDyaw.toFixed(3)})`)
  const slowRadius = (slowTurn.speed * 1.5) / slowDyaw
  const fastRadius = (fastTurn.speed * 1.5) / fastDyaw
  assert.ok(fastRadius > slowRadius * 1.8, `higher speed carves a much wider turning radius (${fastRadius.toFixed(1)} vs ${slowRadius.toFixed(1)})`)

  // Full bank turns superlinearly faster than half bank (tan(roll) vs linear roll)
  const halfBank = new Flight(openSky, undefined, 'biplane')
  const fullBank = new Flight(openSky, undefined, 'biplane')
  for (let i = 0; i < 60 * 4; i++) {
    halfBank.step(1 / 60, 0.5, 0, 0)
    fullBank.step(1 / 60, 1.0, 0, 0)
  }
  const hbYaw0 = halfBank.yaw
  const fbYaw0 = fullBank.yaw
  const hbRatio = Math.abs(fullBank.roll) / Math.abs(halfBank.roll)
  for (let i = 0; i < 60; i++) {
    halfBank.step(1 / 60, 0.5, 0, 0)
    fullBank.step(1 / 60, 1.0, 0, 0)
  }
  const hbDyaw = Math.abs(halfBank.yaw - hbYaw0)
  const fbDyaw = Math.abs(fullBank.yaw - fbYaw0)
  assert.ok(fbDyaw / hbDyaw > hbRatio * 1.15, `tan(roll) yields superlinear turn rate ratio (${(fbDyaw / hbDyaw).toFixed(2)} vs roll ratio ${hbRatio.toFixed(2)})`)

  // 2. Roll-pitch coupling: hands-off bank loses altitude; bank-and-yank tightens turn and projects less climb vertically
  const levelStraight = new Flight(openSky, undefined, 'biplane')
  const bankHandsOff = new Flight(openSky, undefined, 'biplane')
  const bankAndYank = new Flight(openSky, undefined, 'biplane')
  const wingsLevelClimb = new Flight(openSky, undefined, 'biplane')
  for (const f of [levelStraight, bankHandsOff, bankAndYank, wingsLevelClimb]) {
    f.pos.set(0, 120, 0)
    f.setThrottle(0.75)
    for (let i = 0; i < 60 * 4; i++) f.step(1 / 60, 0, 0, 0)
  }
  for (let i = 0; i < 120; i++) {
    levelStraight.step(1 / 60, 0, 0, 0)
    bankHandsOff.step(1 / 60, 1, 0, 0)
    bankAndYank.step(1 / 60, 1, 1, 0)
    wingsLevelClimb.step(1 / 60, 0, 1, 0)
  }
  assert.ok(bankHandsOff.pos.y < levelStraight.pos.y - 1, `hands-off bank loses altitude (${bankHandsOff.pos.y.toFixed(1)} vs ${levelStraight.pos.y.toFixed(1)})`)
  assert.ok(Math.abs(bankAndYank.yaw) > Math.abs(bankHandsOff.yaw) * 1.25, `bank-and-yank turns tighter (${Math.abs(bankAndYank.yaw).toFixed(2)} vs ${Math.abs(bankHandsOff.yaw).toFixed(2)})`)
  assert.ok(bankAndYank.pos.y < wingsLevelClimb.pos.y - 1, `banked climb gains less vertical height than wings-level climb (${bankAndYank.pos.y.toFixed(1)} vs ${wingsLevelClimb.pos.y.toFixed(1)})`)

  // 3. 2nd-order roll inertia & gentle dihedral self-leveling
  const fRoll = new Flight(openSky, undefined, 'biplane')
  for (let i = 0; i < 90; i++) fRoll.step(1 / 60, -1, 0, 0) // establish left bank (roll > 0)
  const banked = fRoll.roll
  assert.ok(banked > 0.5)
  for (let i = 0; i < 10; i++) fRoll.step(1 / 60, 0, 0, 0)
  assert.ok(fRoll.roll > banked * 0.5, `roll does not snap to 0 immediately (after 10 frames: ${fRoll.roll.toFixed(3)})`)
  assert.ok(fRoll.rollRate < 0, `rollRate opposes positive bank during self-leveling (${fRoll.rollRate.toFixed(3)})`)
  for (let i = 0; i < 150; i++) fRoll.step(1 / 60, 0, 0, 0)
  assert.ok(Math.abs(fRoll.roll) < 0.08, `dihedral self-leveling returns smoothly near level (${fRoll.roll.toFixed(3)})`)

  // 4. Aileron direction on rollout (left bank rolling right back to level)
  const craft = biplane()
  craft.animate(0, 0, 0.6, 0, 24, 0, 0.6, { steerCmd: 0, liftCmd: 0, rollRate: -1.2, flap: 0 })
  assert.ok(craft.controlReadout.leftAileron > 0.1, `left aileron deflects DOWN while rolling right to level (${craft.controlReadout.leftAileron.toFixed(3)})`)
  assert.ok(craft.controlReadout.rightAileron < -0.1, `right aileron deflects UP while rolling right to level (${craft.controlReadout.rightAileron.toFixed(3)})`)

  // 5. Barrel roll direction fix (Three.js +Z aft -> +rotation.z rolls LEFT, -rotation.z rolls RIGHT)
  const fLeft = new Flight(openSky, undefined, 'biplane')
  assert.equal(fLeft.triggerRoll(-1), true)
  fLeft.step(0.25, 0, 0, 0)
  assert.ok(fLeft.visualRoll > fLeft.roll, `left barrel roll Q increases rotation.z (${fLeft.visualRoll} vs ${fLeft.roll})`)
  assert.ok(fLeft.steerCmd < 0, `left barrel roll Q sets negative steerCmd (${fLeft.steerCmd})`)

  const fRight = new Flight(openSky, undefined, 'biplane')
  assert.equal(fRight.triggerRoll(1), true)
  fRight.step(0.25, 0, 0, 0)
  assert.ok(fRight.visualRoll < fRight.roll, `right barrel roll E decreases rotation.z (${fRight.visualRoll} vs ${fRight.roll})`)
  assert.ok(fRight.steerCmd > 0, `right barrel roll E sets positive steerCmd (${fRight.steerCmd})`)

  // 6. Water taxi speed-coupled rudder
  const idleTaxi = new Flight(flatGround, undefined, 'seaplane')
  const midTaxi = new Flight(flatGround, undefined, 'seaplane')
  for (const [f, th] of [[idleTaxi, 0], [midTaxi, 0.5]]) {
    f.pos.set(0, 0.72, 0)
    f.setThrottle(th)
    for (let i = 0; i < 60 * 6; i++) f.step(1 / 60, 0, 0, 0)
  }
  assert.equal(idleTaxi.onWater, true)
  assert.equal(midTaxi.onWater, true)
  const iYaw0 = idleTaxi.yaw
  const mYaw0 = midTaxi.yaw
  for (let i = 0; i < 60; i++) {
    idleTaxi.step(1 / 60, 1, 0, 0)
    midTaxi.step(1 / 60, 1, 0, 0)
  }
  assert.ok(
    Math.abs(idleTaxi.yaw - iYaw0) < Math.abs(midTaxi.yaw - mYaw0),
    `idle water taxi turns slower than mid-speed taxi (${Math.abs(idleTaxi.yaw - iYaw0).toFixed(3)} vs ${Math.abs(midTaxi.yaw - mYaw0).toFixed(3)})`,
  )
})
